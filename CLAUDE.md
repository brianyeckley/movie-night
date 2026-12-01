# CLAUDE.md - AI Context & Development Guide

This file provides system context, build/test commands, and architectural workflows for AI assistants working in this repository.

---

## Build & Test Commands

> **Node 22 only.** `better-sqlite3` is a native module tied to Node's ABI;
> another major fails at runtime with `NODE_MODULE_VERSION`, not at install.
> Pinned in `.node-version`, enforced by `engines` + `engine-strict`. After a
> version switch, run `npm rebuild better-sqlite3`.

*   **Run Development Server**: `npm run dev` (starts on port 4000)
*   **Run Tests Once**: `npm run test`
*   **Run Tests in Watch Mode**: `npm run test:watch`
*   **Run Test Coverage**: `npm run test:coverage`
*   **Lint Code**: `npm run lint`
*   **Typecheck**: `npm run typecheck`
*   **Database Backup**: `npm run db:backup`

### Prisma & Database Actions
*   **Generate Prisma Client**: `npx prisma generate` (runs automatically on `npm install`)
*   **Apply DB Migrations**: `npx prisma migrate dev`
*   **Seed Database**: `npx prisma db seed` (create-only: existing users are
    never modified, so this is safe to re-run. Needs `ADMIN_PASSWORD` /
    `STEW_PASSWORD` / `NICK_PASSWORD` only when creating accounts.)
*   **Open Prisma Studio**: `npx prisma studio`
*   **Backfill IMDb Metadata**: `npx tsx prisma/backfill-metadata.ts`
*   **Backfill Background Images**: `npx tsx prisma/backfill-bg-images.ts` -- moves
    `public/bg/*.webp` + `credits.json` into `MovieBackgroundImage` rows, matched
    to a catalog movie by title. Runs automatically on every container boot
    (`docker-entrypoint.sh`) after migrations, so new legacy images (or a movie
    that finally gets a catalog row) pick this up on the next deploy with no
    manual step. Safe to re-run: it skips movies that already have background
    images, and leaves movies with no catalog row on the legacy `public/bg`
    path untouched. Only delete the migrated files from `public/bg` once
    you've confirmed a deploy has actually run this against production data --
    they're the only copy until then.

### Docker & Deployment Commands
*   **Start Docker Stack**: `docker compose up -d` (starts web app from GHCR on port 4000, Watchtower auto-updater, and cloudflared tunnel)
*   **Stop Docker Stack**: `docker compose down`
*   **View Web App Logs**: `docker compose logs -f web` (includes migrations & seeding checks)
*   **View Watchtower Logs**: `docker compose logs -f watchtower`
*   **View Tunnel Logs**: `docker compose logs -f tunnel`
*   **View Cron Scheduler Logs**: `docker compose logs -f cron`

---

## Technical Stack
*   **Framework**: Next.js (App Router, React 19)
*   **Database**: SQLite (via Prisma ORM)
*   **Styling**: Vanilla CSS (global rules in `src/app/globals.css`, no Tailwind unless requested)
*   **Testing**: Vitest
*   **CI/CD & Container Registry**: GitHub Actions -> GHCR (`ghcr.io/brianyeckley/movie-night:latest`).
    `ci.yml` runs typecheck, lint and tests on pull requests; `docker-publish.yml`
    repeats that gate on pushes to main and only then builds and pushes the image.
*   **Deployment**: Docker / Docker Compose (includes pre-built image, Watchtower auto-updater with `DOCKER_API_VERSION=1.40`, and integrated `cloudflare/cloudflared` tunnel daemon)

---

## Key Directories & File Roles
*   `src/app/page.tsx`: Main dashboard and routing entry point.
*   `src/app/actions/`: Server actions containing mutation logic (e.g., `week.ts`, `voting.ts`).
    Everything exported from a `"use server"` file is a public endpoint, so each
    export must do its own authorization -- see `src/lib/auth.ts`.
*   `src/lib/rounds.ts`: **Single source of truth** for week statuses, their round
    codes, display names and vote limits. Add a status here first; the total
    `Record` types make the build fail until every consumer handles it.
*   `src/lib/round-engine.ts`: The voting state machine. Deliberately outside
    `actions/` so it is not itself a callable endpoint.
*   `src/components/DashboardForms.tsx`: Houses container server components that fetch data for each voting round.
*   `src/components/VotingFormClient.tsx`: Houses interactive client forms for checkbox checking and submitting.
*   `src/components/MovieVoteRow.tsx`: The one movie row every voting round renders.
*   `src/hooks/useVoteSelection.ts`: Selection/submit state shared by those forms.
*   `src/lib/voting-helpers.ts`: Compiles shortlist and tiebreaker movie selections from raw database votes.
*   `src/lib/types.ts`: Prisma-derived shapes for the data the UI renders.
*   `src/lib/week-files.ts`: The one movie file a week's winner can have (`WeekFile`).
    Uploaded in chunks through `src/app/api/weeks/[weekId]/file/` (Cloudflare
    rejects request bodies over 100 MB), stored under `MOVIE_FILES_DIR`, and deleted
    when the week is closed or deleted. `/api` is outside the proxy's sign-in check,
    so those routes check the session themselves.

    `CHUNK_SIZE` (8 MB) is what the browser is told to send; `MAX_CHUNK_BYTES`
    (32 MB) is the largest body a chunk may carry. They differ on purpose, so a
    tab that loaded before `CHUNK_SIZE` last changed does not fail mid-upload --
    keep the cap at or above every size ever advertised.

    A movie that is subtly wrong is worse than one that failed outright, so a
    byte count is never trusted unless it was read back off the disk:
    *   Every chunk carries an `X-Chunk-SHA256` of its bytes and is verified
        before it counts; a mismatch is truncated off and answered with 422 so
        the client resends that chunk. Hashing uses `crypto.subtle`, so uploads
        need a secure context -- HTTPS, or localhost in development.
    *   `withFileLock` serialises writes to one file. Appending is atomic per
        write, not per request, so two overlapping requests used to interleave
        their bytes -- which is what an interrupted upload's retry did while the
        abandoned write was still running.
    *   Accepted bytes are `fsync`'d before the client is told they arrived,
        since Watchtower restarts the container on its own schedule.
    *   Completion and every reported offset come from `statSync`, not from a
        running total, and `GET` refuses to serve a file whose length disagrees
        with `WeekFile.size` rather than handing over a truncated movie.
    *   `contentHash` is the finished file's SHA-256, recorded just after the
        last chunk (hashing a whole movie outlives a request, so it runs after
        the response) and shown in the UI for checking a download. It doubles
        as the download's strong `ETag`.
    *   A week's slot can hold a different file tomorrow, and a resumed
        download asks for a byte offset rather than for a particular file.
        Download links carry `?v=<WeekFile.id>` and `GET` refuses (410) when it
        names a file that has since been replaced -- that is what covers
        clients resuming with a bare `Range`, such as `curl -C -`. `If-Range`
        is honoured for clients that send it, with the strong comparison RFC
        9110 requires, so a weak tag or a stale one restarts the download
        instead of splicing two movies together.
    *   Staleness is measured by `lastProgressAt` -- the later of `updatedAt`
        and the file's mtime -- because `updatedAt` only moves when a chunk
        *finishes*, and a slow connection can spend longer than
        `STALE_UPLOAD_MS` inside one.
    *   A finished upload announces itself on Discord (`notifyFileUploaded`),
        fired from the chunk route the moment the last chunk verifies. Like
        every other notifier it is called fire-and-forget with a `.catch`, so
        a webhook that is down can neither delay nor fail an upload.

---

## Voting Rounds Flow

A standard voting week progresses through the following statuses in `MovieNightWeek.status`:

```mermaid
graph TD
    CATEGORY_VOTING[1. Category Voting] -->|Tie| CATEGORY_TIEBREAKER_VOTING[1b. Category Tiebreaker]
    CATEGORY_VOTING -->|Outright Win| MOVIE_VOTING[2. Movie Selection]
    CATEGORY_TIEBREAKER_VOTING -->|Winner| MOVIE_VOTING
    
    MOVIE_VOTING -->|Subcategory Win| SUBCATEGORY_VOTING[2b. Subcategory Movie Selection]
    MOVIE_VOTING -->|Subcategory Tie| SUBCATEGORY_VOTING
    MOVIE_VOTING -->|Movie Tie| SHORTLIST_VOTING[3. Shortlist Voting]
    MOVIE_VOTING -->|Movie Win| COMPLETED[Completed]
    
    SUBCATEGORY_VOTING --> SHORTLIST_VOTING
    
    SHORTLIST_VOTING -->|Tie| FINAL_VOTING[4. Final Tiebreaker]
    SHORTLIST_VOTING -->|Win| COMPLETED
    
    FINAL_VOTING --> COMPLETED
```

### Active Round & Vote Limits
*   **Round 1**: `CATEGORY_VOTING` (Target: Category, Limit: 1 vote)
*   **Round 1b**: `CATEGORY_TIEBREAKER_VOTING` (Target: Category, Limit: Max 2 votes)
*   **Round 2**: `MOVIE_VOTING` (Target: Movie / Subcategory, Limit: Max 2 votes)
*   **Round 2b**: `SUBCATEGORY_VOTING` (Target: Subcategory Movie / Subcategory folder, Limit: Max 3 votes)
    *   *Note: In the event of a tie in Round 2 involving a subcategory and movies, the subcategory folder is shown as a selectable option alongside the individual tied movies.*
*   **Round 3**: `SHORTLIST_VOTING` (Target: Shortlist Movie, Limit: Max 3 votes)
*   **Round 4**: `FINAL_VOTING` (Target: Shortlist Movie, Limit: 1 vote, or 2 votes if each finalist was originally nominated by a different person with 1 per voter; random draw tiebreak if still tied)

### In-Person Week Statuses (`MovieNightWeek.isInPerson === true`)
Vote limits live in `IN_PERSON_ROUNDS` in `src/lib/rounds.ts`, which is what the
server action enforces and the forms render -- update that table, not this list.

*   `IN_PERSON_VOTING` (Round 1: Select up to 3 votes)
*   `IN_PERSON_TIEBREAKER` (Round 1b: Tiebreaker, select up to 4 votes)
*   `IN_PERSON_ROUND_2` (Round 2: Tiebreaker, select exactly 1 vote)
*   `IN_PERSON_ROUND_3` (Round 3: Final tiebreaker, select up to 2 votes)
*   `COMPLETED`
