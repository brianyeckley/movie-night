// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  CategoryVotingFormClient,
  MovieVotingFormClient,
  FinalVotingFormClient,
} from "@/components/VotingFormClient";
import { submitMovieVotesAction } from "@/app/actions";
import type { MovieWithGenres, SubcategoryVoteOption } from "@/lib/types";

vi.mock("@/app/actions", () => ({
  submitCategoryVoteAction: vi.fn().mockResolvedValue(undefined),
  submitMovieVotesAction: vi.fn().mockResolvedValue(undefined),
  submitSubMovieVotesAction: vi.fn().mockResolvedValue(undefined),
  submitShortlistVotesAction: vi.fn().mockResolvedValue(undefined),
  submitFinalVoteAction: vi.fn().mockResolvedValue(undefined),
  submitCategoryTiebreakerVotesAction: vi.fn().mockResolvedValue(undefined),
}));

function makeMovie(
  id: string,
  title: string,
  overrides: Partial<MovieWithGenres> = {}
): MovieWithGenres {
  return {
    id,
    title,
    imdbUrl: "https://www.imdb.com/title/tt0078748/",
    trailerUrl: null,
    year: 1979,
    director: "Ridley Scott",
    stars: "Sigourney Weaver, Tom Skerritt",
    runtime: "117 min",
    plot: "A deep-space crew encounters a deadly organism.",
    posterUrl: "https://example.com/alien.jpg",
    imdbRating: "8.5",
    watched: false,
    physical4K: true,
    physicalBluRay: false,
    physicalDvd: false,
    categoryId: "cat-1",
    deletedAt: null,
    createdAt: new Date(),
    genres: [{ id: "g1", name: "Sci-Fi", createdAt: new Date() }],
    themes: [],
    ...overrides,
  } as MovieWithGenres;
}

function makeSubcategory(
  id: string,
  name: string,
  movies?: SubcategoryVoteOption["movies"]
): SubcategoryVoteOption {
  return {
    id,
    name,
    parentId: "cat-other",
    deletedAt: null,
    createdAt: new Date(),
    movies,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
});

describe("Voting List / Icons view toggle", () => {
  it("does not show the List/Icons toggle on category voting (Round 1)", () => {
    render(
      <CategoryVotingFormClient
        weekId="week-1"
        categories={[
          { id: "c1", name: "Comedy" },
          { id: "c2", name: "Other" },
        ]}
        initialVoteId={null}
      />
    );

    expect(screen.queryByRole("button", { name: /Icons/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /List/ })).toBeNull();
  });

  it("toggles between List and Icons view and persists the preference", async () => {
    const movies = [
      makeMovie("m1", "Alien"),
      makeMovie("m2", "Brazil", { posterUrl: null, year: 1985 }),
    ];

    const { unmount } = render(
      <MovieVotingFormClient
        weekId="week-1"
        movies={movies}
        subcategories={[]}
        initialVotes={[]}
      />
    );

    const listBtn = screen.getByRole("button", { name: /List/ });
    const iconsBtn = screen.getByRole("button", { name: /Icons/ });

    // Defaults to List view, where credits are shown inline.
    expect(listBtn.getAttribute("aria-pressed")).toBe("true");
    expect(iconsBtn.getAttribute("aria-pressed")).toBe("false");
    expect(screen.getAllByText(/Ridley Scott/).length).toBeGreaterThan(0);

    await userEvent.click(iconsBtn);

    expect(iconsBtn.getAttribute("aria-pressed")).toBe("true");
    expect(listBtn.getAttribute("aria-pressed")).toBe("false");
    // Credits are hidden behind the details modal in Icons view.
    expect(screen.queryByText(/Ridley Scott/)).toBeNull();
    expect(screen.getByAltText("Alien poster")).toBeDefined();

    // Unmounting and remounting another movie round restores Icons view.
    unmount();
    render(
      <FinalVotingFormClient
        weekId="week-1"
        movies={movies}
        initialVoteId={null}
      />
    );
    expect(
      screen.getByRole("button", { name: /Icons/ }).getAttribute("aria-pressed")
    ).toBe("true");
  });

  it("opens full movie details on poster click and lets you select from the modal or corner control", async () => {
    const movies = [
      makeMovie("m1", "Alien"),
      makeMovie("m2", "The Thing", {
        year: 1982,
        director: "John Carpenter",
        plot: "Antarctic researchers face a shape-shifting alien.",
        posterUrl: "https://example.com/thing.jpg",
      }),
      makeMovie("m3", "Cube", { year: 1997, posterUrl: null }),
    ];

    render(
      <MovieVotingFormClient
        weekId="week-1"
        movies={movies}
        subcategories={[]}
        initialVotes={[]}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: /Icons/ }));

    // Click poster tile to inspect details.
    await userEvent.click(
      screen.getByRole("button", { name: /View details for Alien \(1979\)/ })
    );

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/Ridley Scott/)).toBeDefined();
    expect(within(dialog).getByText(/117 min/)).toBeDefined();
    expect(within(dialog).getByText(/Sigourney Weaver/)).toBeDefined();
    expect(within(dialog).getByText(/deadly organism/)).toBeDefined();
    expect(within(dialog).getByText("4K")).toBeDefined();
    expect(within(dialog).getByText("#Sci-Fi")).toBeDefined();

    // Select the movie directly inside the details modal.
    await userEvent.click(
      within(dialog).getByRole("button", { name: /Select for Vote/ })
    );
    expect(
      within(dialog).getByRole("button", { name: /Selected for Vote/ })
    ).toBeDefined();

    await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();

    // Pick a second movie directly from its corner checkbox in the grid.
    await userEvent.click(screen.getByRole("checkbox", { name: /The Thing/ }));

    // Third movie is now locked out by the 2-vote limit.
    expect(
      (screen.getByRole("checkbox", { name: /Cube/ }) as HTMLInputElement)
        .disabled
    ).toBe(true);

    // Clicking a disabled tile still opens details, with the select button disabled.
    await userEvent.click(
      screen.getByRole("button", { name: /View details for Cube \(1997\)/ })
    );
    const cubeDialog = screen.getByRole("dialog");
    expect(
      (
        within(cubeDialog).getByRole("button", {
          name: /Vote Limit Reached/,
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
    await userEvent.click(
      within(cubeDialog).getByRole("button", { name: "Close" })
    );

    // Submit the 2 votes picked via modal + corner checkbox.
    await userEvent.click(screen.getByRole("button", { name: /^Cast Votes$/ }));
    await waitFor(() =>
      expect(submitMovieVotesAction).toHaveBeenCalledWith("week-1", ["m1", "m2"])
    );
  });

  it("renders a poster collage for subcategories and shows included movies on click", async () => {
    const subWithPosters = makeSubcategory("sub-jcvd", "Jean-Claude Van Damme", [
      {
        id: "s1",
        title: "Bloodsport",
        year: 1988,
        posterUrl: "https://example.com/bloodsport.jpg",
      },
      {
        id: "s2",
        title: "Kickboxer",
        year: 1989,
        posterUrl: "https://example.com/kickboxer.jpg",
      },
      {
        id: "s3",
        title: "Hard Target",
        year: 1993,
        posterUrl: "https://example.com/hard-target.jpg",
      },
    ]);
    const subWithoutPosters = makeSubcategory("sub-empty", "Mystery Vault", []);

    const { container } = render(
      <MovieVotingFormClient
        weekId="week-1"
        movies={[makeMovie("m1", "Alien")]}
        subcategories={[subWithPosters, subWithoutPosters]}
        initialVotes={[]}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: /Icons/ }));

    // Subcategory with posters renders a poster collage.
    expect(container.querySelectorAll(".vote-subcategory-collage-img")).toHaveLength(
      3
    );
    // Subcategory without posters renders the stylized folder cover.
    expect(container.querySelector(".vote-subcategory-cover")).not.toBeNull();

    // Clicking the subcategory opens its modal showing the included movies.
    await userEvent.click(
      screen.getByRole("button", {
        name: /View details for Jean-Claude Van Damme \(Subcategory\)/,
      })
    );

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/Movies in this subcategory \(3\)/)).toBeDefined();
    expect(within(dialog).getByText(/Bloodsport/)).toBeDefined();
    expect(within(dialog).getByText(/Kickboxer/)).toBeDefined();
    expect(within(dialog).getByText(/Hard Target/)).toBeDefined();

    // Selecting the subcategory from the modal checks it in the form.
    await userEvent.click(
      within(dialog).getByRole("button", { name: /Select Subcategory/ })
    );
    await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));

    expect(
      (
        screen.getByRole("checkbox", {
          name: /Jean-Claude Van Damme \(Subcategory\)/,
        }) as HTMLInputElement
      ).checked
    ).toBe(true);
  });
});
