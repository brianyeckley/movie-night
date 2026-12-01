import { vi, describe, it, expect, beforeEach } from "vitest";
import { 
  submitCategoryVoteAction, 
  submitMovieVotesAction, 
  submitSubMovieVotesAction, 
  submitShortlistVotesAction, 
  submitFinalVoteAction,
  submitCategoryTiebreakerVotesAction
} from "@/app/actions/voting";
import { db } from "@/lib/db";
import { getActiveUser } from "@/app/actions/user";
import { revalidatePath } from "next/cache";

vi.mock("@/lib/db", () => ({
  db: {
    movieNightWeek: {
      findUnique: vi.fn().mockResolvedValue(null),
    },
    weekVote: {
      deleteMany: vi.fn(),
      createMany: vi.fn(),
      findMany: vi.fn().mockResolvedValue([]),
    },
    user: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    // The actions batch the delete and the inserts; running the array is
    // enough for these tests to observe both calls.
    $transaction: vi.fn((ops) => Promise.all(ops)),
  },
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/app/actions/user", () => ({
  getActiveUser: vi.fn(),
}));

describe("Voting Server Actions", () => {
  const mockUser = { id: "user-1", username: "brian", name: "Brian", passwordHash: "", role: "USER", isApproved: true };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("submitCategoryVoteAction", () => {
    it("throws an error if no user is active", async () => {
      vi.mocked(getActiveUser).mockResolvedValueOnce(null);
      await expect(submitCategoryVoteAction("week-1", "cat-1")).rejects.toThrow("You must pick a user first.");
    });

    it("deletes previous votes and creates a new vote", async () => {
      vi.mocked(getActiveUser).mockResolvedValueOnce(mockUser);

      await submitCategoryVoteAction("week-1", "cat-1");

      expect(db.weekVote.deleteMany).toHaveBeenCalledWith({
        where: {
          weekId: "week-1",
          userId: "user-1",
          round: "ROUND_1_CATEGORY",
        },
      });

      expect(db.weekVote.createMany).toHaveBeenCalledWith({
        data: [
          {
            weekId: "week-1",
            userId: "user-1",
            round: "ROUND_1_CATEGORY",
            targetId: "cat-1",
          },
        ],
      });

      expect(revalidatePath).toHaveBeenCalledWith("/");
    });
  });

  describe("submitCategoryTiebreakerVotesAction", () => {
    it("throws an error if no user is active", async () => {
      vi.mocked(getActiveUser).mockResolvedValueOnce(null);
      await expect(submitCategoryTiebreakerVotesAction("week-1", ["cat-1"])).rejects.toThrow("You must pick a user first.");
    });

    it("throws an error if selecting more than 2 categories", async () => {
      vi.mocked(getActiveUser).mockResolvedValueOnce(mockUser);
      await expect(submitCategoryTiebreakerVotesAction("week-1", ["cat-1", "cat-2", "cat-3"])).rejects.toThrow(
        "You can select a maximum of 2 categories."
      );
    });

    it("submits category tiebreaker votes correctly", async () => {
      vi.mocked(getActiveUser).mockResolvedValueOnce(mockUser);

      await submitCategoryTiebreakerVotesAction("week-1", ["cat-1", "cat-2"]);

      expect(db.weekVote.deleteMany).toHaveBeenCalledWith({
        where: {
          weekId: "week-1",
          userId: "user-1",
          round: "ROUND_1_CATEGORY_TIEBREAKER",
        },
      });

      expect(db.weekVote.createMany).toHaveBeenCalledTimes(1);
      expect(db.weekVote.createMany).toHaveBeenCalledWith({
        data: [
          {
            weekId: "week-1",
            userId: "user-1",
            round: "ROUND_1_CATEGORY_TIEBREAKER",
            targetId: "cat-1",
          },
          {
            weekId: "week-1",
            userId: "user-1",
            round: "ROUND_1_CATEGORY_TIEBREAKER",
            targetId: "cat-2",
          },
        ],
      });

      // Both writes must go through one transaction.
      expect(db.$transaction).toHaveBeenCalledTimes(1);

      expect(revalidatePath).toHaveBeenCalledWith("/");
    });
  });

  describe("submitMovieVotesAction", () => {
    it("throws an error if selecting more than 2 movies", async () => {
      vi.mocked(getActiveUser).mockResolvedValueOnce(mockUser);
      await expect(submitMovieVotesAction("week-1", ["movie-1", "movie-2", "movie-3"])).rejects.toThrow(
        "You can select a maximum of 2 options."
      );
    });

    it("submits movie votes correctly", async () => {
      vi.mocked(getActiveUser).mockResolvedValueOnce(mockUser);

      await submitMovieVotesAction("week-1", ["movie-1"]);

      expect(db.weekVote.deleteMany).toHaveBeenCalledWith({
        where: {
          weekId: "week-1",
          userId: "user-1",
          round: "ROUND_2_MOVIE",
        },
      });

      expect(db.weekVote.createMany).toHaveBeenCalledWith({
        data: [
          {
            weekId: "week-1",
            userId: "user-1",
            round: "ROUND_2_MOVIE",
            targetId: "movie-1",
          },
        ],
      });
    });
  });

  describe("submitSubMovieVotesAction", () => {
    it("throws an error if selecting more than 3 movies", async () => {
      vi.mocked(getActiveUser).mockResolvedValueOnce(mockUser);
      await expect(submitSubMovieVotesAction("week-1", ["movie-1", "movie-2", "movie-3", "movie-4"])).rejects.toThrow(
        "You can select a maximum of 3 movies."
      );
    });
  });

  describe("submitShortlistVotesAction", () => {
    it("throws an error if selecting more than 3 movies for standard category", async () => {
      vi.mocked(getActiveUser).mockResolvedValueOnce(mockUser);
      vi.mocked(db.movieNightWeek.findUnique).mockResolvedValueOnce({ selectedSubcategoryId: null } as any);
      await expect(submitShortlistVotesAction("week-1", ["movie-1", "movie-2", "movie-3", "movie-4"])).rejects.toThrow(
        "You can select a maximum of 3 movies."
      );
    });

    it("throws an error if selecting more than 1 movie for subcategory shortlist", async () => {
      vi.mocked(getActiveUser).mockResolvedValueOnce(mockUser);
      vi.mocked(db.movieNightWeek.findUnique).mockResolvedValueOnce({ selectedSubcategoryId: "subcat-1" } as any);
      await expect(submitShortlistVotesAction("week-1", ["movie-1", "movie-2"])).rejects.toThrow(
        "You can select a maximum of 1 movie."
      );
    });
  });

  describe("submitFinalVoteAction", () => {
    it("submits a final tiebreaker vote", async () => {
      vi.mocked(getActiveUser).mockResolvedValueOnce(mockUser);

      await submitFinalVoteAction("week-1", "movie-1");

      expect(db.weekVote.deleteMany).toHaveBeenCalledWith({
        where: {
          weekId: "week-1",
          userId: "user-1",
          round: "ROUND_4_TIEBREAKER",
        },
      });

      expect(db.weekVote.createMany).toHaveBeenCalledWith({
        data: [
          {
            weekId: "week-1",
            userId: "user-1",
            round: "ROUND_4_TIEBREAKER",
            targetId: "movie-1",
          },
        ],
      });
    });

    it("rejects 2 votes when the final round is a standard 1-vote tiebreaker", async () => {
      vi.mocked(getActiveUser).mockResolvedValueOnce(mockUser);

      await expect(
        submitFinalVoteAction("week-1", ["movie-1", "movie-2"])
      ).rejects.toThrow("You can select a maximum of 1 movie.");
    });

    it("allows 2 votes (and rejects 3) when each finalist was nominated by a different person", async () => {
      const onePerPersonVotes = [
        { round: "ROUND_2_MOVIE", userId: "brian", targetId: "m1", user: { id: "brian", isApproved: true } },
        { round: "ROUND_2_MOVIE", userId: "brian", targetId: "m4", user: { id: "brian", isApproved: true } },
        { round: "ROUND_2_MOVIE", userId: "stew", targetId: "m2", user: { id: "stew", isApproved: true } },
        { round: "ROUND_2_MOVIE", userId: "stew", targetId: "m5", user: { id: "stew", isApproved: true } },
        { round: "ROUND_2_MOVIE", userId: "nick", targetId: "m3", user: { id: "nick", isApproved: true } },
        { round: "ROUND_2_MOVIE", userId: "nick", targetId: "m6", user: { id: "nick", isApproved: true } },
        { round: "ROUND_3_SHORTLIST", userId: "brian", targetId: "m1", user: { id: "brian", isApproved: true } },
        { round: "ROUND_3_SHORTLIST", userId: "stew", targetId: "m2", user: { id: "stew", isApproved: true } },
        { round: "ROUND_3_SHORTLIST", userId: "nick", targetId: "m3", user: { id: "nick", isApproved: true } },
      ] as any;

      vi.mocked(getActiveUser).mockResolvedValueOnce(mockUser);
      vi.mocked(db.weekVote.findMany).mockResolvedValueOnce(onePerPersonVotes);

      await submitFinalVoteAction("week-1", ["m1", "m2"]);

      expect(db.weekVote.createMany).toHaveBeenCalledWith({
        data: [
          { weekId: "week-1", userId: "user-1", round: "ROUND_4_TIEBREAKER", targetId: "m1" },
          { weekId: "week-1", userId: "user-1", round: "ROUND_4_TIEBREAKER", targetId: "m2" },
        ],
      });

      vi.mocked(getActiveUser).mockResolvedValueOnce(mockUser);
      vi.mocked(db.weekVote.findMany).mockResolvedValueOnce(onePerPersonVotes);

      await expect(
        submitFinalVoteAction("week-1", ["m1", "m2", "m3"])
      ).rejects.toThrow("You can select a maximum of 2 movies.");
    });
  });
});
