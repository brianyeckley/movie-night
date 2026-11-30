/**
 * Shared shapes for the data the UI actually renders.
 *
 * These are derived from the Prisma schema rather than hand-written, so a
 * column rename or a changed `include` shows up as a type error in the
 * components instead of as `undefined` at runtime.
 */

import type { Prisma } from "@/generated/prisma/client";

export type Category = Prisma.CategoryModel;
export type Genre = Prisma.GenreModel;
export type Theme = Prisma.ThemeModel;
export type User = Prisma.UserModel;

/** Minimal movie info shown on a subcategory's poster-collage tile and detail modal. */
export interface SubcategoryMoviePreview {
  id: string;
  title: string;
  year: number | null;
  posterUrl: string | null;
}

/** A subcategory offered alongside individual movies in a voting round. */
export type SubcategoryVoteOption = Category & {
  movies?: SubcategoryMoviePreview[];
};

/** A movie as rendered in a voting row. */
export type MovieWithGenres = Prisma.MovieGetPayload<{
  include: { genres: true; themes: true };
}>;

/** A movie plus its category, as rendered on the winner and catalog views. */
export type MovieWithGenresAndCategory = Prisma.MovieGetPayload<{
  include: { genres: true; category: true; themes: true };
}>;

/** A movie plus its background images, as edited in the catalog view. */
export type MovieWithGenresAndBackgrounds = Prisma.MovieGetPayload<{
  include: { genres: true; themes: true; backgroundImages: true };
}>;

/**
 * A top-level category as loaded by the catalog page: its direct movies plus
 * each subcategory and the movies inside it.
 */
export type CatalogCategory = Prisma.CategoryGetPayload<{
  include: {
    subcategories: { include: { movies: { include: { genres: true; themes: true; backgroundImages: true } } } };
    movies: { include: { genres: true; themes: true; backgroundImages: true } };
  };
}>;

/** The active week as loaded by the dashboard, with its theme and every vote. */
export type ActiveWeek = Prisma.MovieNightWeekGetPayload<{
  include: {
    theme: true;
    votes: { include: { user: true } };
  };
}>;

/** One option within a round's results. */
export interface RoundTarget {
  targetId: string;
  name: string;
  count: number;
  voters: string[];
}

/** A completed or past round's results. */
export interface RoundResult {
  roundCode: string;
  title: string;
  targets: RoundTarget[];
  isTie: boolean;
  /** Set when a random draw resolved this round's tie. */
  chosenTargetId: string | null;
}

/** A closed week plus its resolved winning movie and voting history, as rendered in "Past Movie Nights". */
export type PastWeek = Prisma.MovieNightWeekGetPayload<{
  include: { theme: true };
}> & {
  winner: MovieWithGenresAndCategory | null;
  votingHistory?: RoundResult[];
};

/**
 * Props shared by every per-round container component in `DashboardForms`.
 *
 * They all take exactly the active week and the viewer's id; anything else a
 * round needs, it fetches itself.
 */
export interface RoundFormProps {
  week: ActiveWeek;
  currentUserId: string;
}
