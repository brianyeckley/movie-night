"use client";

import {
  submitCategoryVoteAction,
  submitMovieVotesAction,
  submitSubMovieVotesAction,
  submitShortlistVotesAction,
  submitFinalVoteAction,
  submitCategoryTiebreakerVotesAction,
} from "@/app/actions";
import Toast from "@/components/Toast";
import VotingOptionsList from "@/components/VotingOptionsList";
import { useVoteSelection } from "@/hooks/useVoteSelection";
import type { MovieWithGenres, SubcategoryVoteOption } from "@/lib/types";

// ======================================================================
// Shared pieces
// ======================================================================

export interface CategoryVoteOption {
  id: string;
  name: string;
  isTheme?: boolean;
}

interface CategoryVoteRowProps {
  category: CategoryVoteOption;
  mode: "checkbox" | "radio";
  checked: boolean;
  disabled: boolean;
  name?: string;
  onToggle: (checked: boolean) => void;
}

/** One selectable category or theme, used by both the Round 1 and Round 1b forms. */
function CategoryVoteRow({
  category,
  mode,
  checked,
  disabled,
  name,
  onToggle,
}: CategoryVoteRowProps) {
  return (
    <label
      className={`voting-card items-center gap-md ${checked ? "checked" : ""} ${
        disabled ? "disabled" : "enabled"
      }`}
    >
      <input
        type={mode}
        name={name}
        value={category.id}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onToggle(e.target.checked)}
        className="vote-checkbox"
      />
      <div className="flex-col">
        <span className="font-semibold text-lg text-primary-var">
          {category.name}
        </span>
        {category.isTheme && (
          <span className="text-sm text-accent-color">
            Current Theme
          </span>
        )}
      </div>
    </label>
  );
}

// ======================================================================
// 1. Category Selection Form (Round 1)
// ======================================================================
interface CategoryVotingFormClientProps {
  weekId: string;
  categories: CategoryVoteOption[];
  initialVoteId: string | null;
}

export function CategoryVotingFormClient({
  weekId,
  categories,
  initialVoteId,
}: CategoryVotingFormClientProps) {
  const vote = useVoteSelection({
    initialVotes: initialVoteId ? [initialVoteId] : [],
    maxVotes: 1,
  });

  const required = Math.min(1, categories.length);
  const remaining = Math.max(0, required - vote.selectedIds.length);
  const baseLabel = initialVoteId ? "Update Category Vote" : "Cast Category Vote";

  return (
    <form
      onSubmit={vote.handleSubmit({
        emptyMessage: "⚠️ Please select a category before casting your vote.",
        successMessage: "Category vote cast successfully!",
        action: (ids) => submitCategoryVoteAction(weekId, ids[0]),
      })}
      className="flex-col gap-md"
    >
      {categories.map((cat) => (
        <CategoryVoteRow
          key={cat.id}
          category={cat}
          mode="radio"
          name="categoryId"
          checked={vote.isChecked(cat.id)}
          disabled={vote.isPending}
          onToggle={(checked) => vote.toggle(cat.id, checked)}
        />
      ))}

      <div className="vote-submit-bar">
        {vote.error && <div className="vote-error">{vote.error}</div>}
        <button
          type="submit"
          disabled={vote.isPending || remaining > 0}
          className="btn btn-primary"
        >
          {vote.isPending
            ? "Submitting Vote..."
            : remaining > 0
            ? `${baseLabel} (${remaining} more)`
            : baseLabel}
        </button>
      </div>
      <Toast message={vote.toastMsg} onClose={vote.clearToast} />
    </form>
  );
}

// ======================================================================
// 2. Movie & Subcategory Voting Form (Round 2)
// ======================================================================
interface MovieVotingFormClientProps {
  weekId: string;
  movies: MovieWithGenres[];
  subcategories: SubcategoryVoteOption[];
  initialVotes: string[];
}

export function MovieVotingFormClient({
  weekId,
  movies,
  subcategories,
  initialVotes,
}: MovieVotingFormClientProps) {
  const vote = useVoteSelection({ initialVotes, maxVotes: 2 });

  const required = Math.min(2, subcategories.length + movies.length);
  const remaining = Math.max(0, required - vote.selectedIds.length);
  const baseLabel = vote.hasExistingVotes ? "Update Votes" : "Cast Votes";

  return (
    <form
      onSubmit={vote.handleSubmit({
        emptyMessage:
          "⚠️ Please select at least one option before casting your votes.",
        successMessage: "Votes cast successfully!",
        action: (ids) => submitMovieVotesAction(weekId, ids),
      })}
      className="flex-col gap-md"
    >
      <VotingOptionsList
        movies={movies}
        subcategories={subcategories}
        mode="checkbox"
        requiredVotes={required}
        selectedCount={vote.selectedIds.length}
        isPending={vote.isPending}
        isChecked={vote.isChecked}
        isDisabled={vote.isDisabled}
        onToggle={vote.toggle}
      />

      <div className="vote-submit-bar">
        {vote.error && <div className="vote-error">{vote.error}</div>}
        <button
          type="submit"
          disabled={vote.isPending || remaining > 0}
          className="btn btn-primary"
        >
          {vote.isPending
            ? "Submitting Votes..."
            : remaining > 0
            ? `${baseLabel} (${remaining} more)`
            : baseLabel}
        </button>
      </div>
      <Toast message={vote.toastMsg} onClose={vote.clearToast} />
    </form>
  );
}

// ======================================================================
// 3. Subcategory Movie Voting Form (Round 2b / 2c)
// ======================================================================
interface SubcategoryVotingFormClientProps {
  weekId: string;
  movies: MovieWithGenres[];
  subcategories?: SubcategoryVoteOption[];
  initialVotes: string[];
  isTie?: boolean;
  maxVotes?: number;
  roundCode?: string;
}

export function SubcategoryVotingFormClient({
  weekId,
  movies,
  subcategories = [],
  initialVotes,
  isTie = false,
  maxVotes = 3,
  roundCode = "ROUND_2_SUB_MOVIE",
}: SubcategoryVotingFormClientProps) {
  const vote = useVoteSelection({ initialVotes, maxVotes });

  const required = Math.min(maxVotes, subcategories.length + movies.length);
  const remaining = Math.max(0, required - vote.selectedIds.length);
  const baseLabel = `${vote.hasExistingVotes ? "Update" : "Cast"} ${
    isTie ? "Tiebreaker" : "Subcategory"
  } Votes`;
  const buttonLabel = vote.isPending
    ? "Submitting Votes..."
    : remaining > 0
    ? `${baseLabel} (${remaining} more)`
    : baseLabel;

  return (
    <form
      onSubmit={vote.handleSubmit({
        emptyMessage:
          "⚠️ Please select at least one option before casting your votes.",
        successMessage: isTie
          ? "Tiebreaker votes cast successfully!"
          : "Subcategory votes cast successfully!",
        action: (ids) => submitSubMovieVotesAction(weekId, ids, roundCode),
      })}
      className="flex-col gap-md"
    >
      <VotingOptionsList
        movies={movies}
        subcategories={subcategories}
        mode={vote.isSingle ? "radio" : "checkbox"}
        name={vote.isSingle ? "subMovieId" : undefined}
        requiredVotes={required}
        selectedCount={vote.selectedIds.length}
        isPending={vote.isPending}
        isChecked={vote.isChecked}
        isDisabled={vote.isDisabled}
        onToggle={vote.toggle}
      />

      <div className="vote-submit-bar">
        {vote.error && <div className="vote-error">{vote.error}</div>}
        <button
          type="submit"
          disabled={vote.isPending || remaining > 0}
          className="btn btn-primary"
        >
          {buttonLabel}
        </button>
      </div>
      <Toast message={vote.toastMsg} onClose={vote.clearToast} />
    </form>
  );
}

// ======================================================================
// 4. Shortlist Movie Voting Form (Round 3)
// ======================================================================
interface ShortlistVotingFormClientProps {
  weekId: string;
  movies: MovieWithGenres[];
  initialVotes: string[];
  maxVotes?: number;
}

export function ShortlistVotingFormClient({
  weekId,
  movies,
  initialVotes,
  maxVotes = 3,
}: ShortlistVotingFormClientProps) {
  const vote = useVoteSelection({ initialVotes, maxVotes });

  const required = Math.min(maxVotes, movies.length);
  const remaining = Math.max(0, required - vote.selectedIds.length);
  const baseLabel = vote.hasExistingVotes ? "Update Shortlist Votes" : "Cast Shortlist Votes";

  return (
    <form
      onSubmit={vote.handleSubmit({
        emptyMessage:
          "⚠️ Please select at least one movie before casting your votes.",
        successMessage: "Shortlist votes cast successfully!",
        action: (ids) => submitShortlistVotesAction(weekId, ids),
      })}
      className="flex-col gap-md"
    >
      <VotingOptionsList
        movies={movies}
        mode={vote.isSingle ? "radio" : "checkbox"}
        name={vote.isSingle ? "shortlistMovieId" : undefined}
        requiredVotes={required}
        selectedCount={vote.selectedIds.length}
        isPending={vote.isPending}
        isChecked={vote.isChecked}
        isDisabled={vote.isDisabled}
        onToggle={vote.toggle}
      />

      <div className="vote-submit-bar">
        {vote.error && <div className="vote-error">{vote.error}</div>}
        <button
          type="submit"
          disabled={vote.isPending || remaining > 0}
          className="btn btn-primary"
        >
          {vote.isPending
            ? "Submitting Votes..."
            : remaining > 0
            ? `${baseLabel} (${remaining} more)`
            : baseLabel}
        </button>
      </div>
      <Toast message={vote.toastMsg} onClose={vote.clearToast} />
    </form>
  );
}

// ======================================================================
// 5. Final Tiebreaker Selection Form (Round 4)
// ======================================================================
interface FinalVotingFormClientProps {
  weekId: string;
  movies: MovieWithGenres[];
  initialVotes?: string[];
  initialVoteId?: string | null;
  maxVotes?: 1 | 2;
}

export function FinalVotingFormClient({
  weekId,
  movies,
  initialVotes,
  initialVoteId = null,
  maxVotes = 1,
}: FinalVotingFormClientProps) {
  const seededVotes = initialVotes ?? (initialVoteId ? [initialVoteId] : []);
  const vote = useVoteSelection({
    initialVotes: seededVotes,
    maxVotes,
  });

  const required = Math.min(maxVotes, movies.length);
  const remaining = Math.max(0, required - vote.selectedIds.length);
  const baseLabel = vote.hasExistingVotes
    ? vote.isSingle
      ? "Update Final Vote"
      : "Update Final Votes"
    : vote.isSingle
    ? "Cast Final Vote"
    : "Cast Final Votes";

  return (
    <form
      onSubmit={vote.handleSubmit({
        emptyMessage: vote.isSingle
          ? "⚠️ Please select a movie before casting your vote."
          : "⚠️ Please select at least one movie before casting your votes.",
        successMessage: vote.isSingle
          ? "Final tiebreaker vote cast successfully!"
          : "Final tiebreaker votes cast successfully!",
        action: (ids) =>
          submitFinalVoteAction(weekId, vote.isSingle ? ids[0] : ids),
      })}
      className="flex-col gap-md"
    >
      <VotingOptionsList
        movies={movies}
        mode={vote.isSingle ? "radio" : "checkbox"}
        name={vote.isSingle ? "movieId" : undefined}
        requiredVotes={required}
        selectedCount={vote.selectedIds.length}
        isPending={vote.isPending}
        isChecked={vote.isChecked}
        isDisabled={vote.isDisabled}
        onToggle={vote.toggle}
      />

      <div className="vote-submit-bar">
        {vote.error && <div className="vote-error">{vote.error}</div>}
        <button
          type="submit"
          disabled={vote.isPending || remaining > 0}
          className="btn btn-primary"
        >
          {vote.isPending
            ? vote.isSingle
              ? "Submitting Vote..."
              : "Submitting Votes..."
            : remaining > 0
            ? `${baseLabel} (${remaining} more)`
            : baseLabel}
        </button>
      </div>
      <Toast message={vote.toastMsg} onClose={vote.clearToast} />
    </form>
  );
}

// ======================================================================
// 6. Category Tiebreaker Selection Form (Round 1b)
// ======================================================================
interface CategoryTiebreakerVotingFormClientProps {
  weekId: string;
  categories: CategoryVoteOption[];
  initialVotes: string[];
}

export function CategoryTiebreakerVotingFormClient({
  weekId,
  categories,
  initialVotes,
}: CategoryTiebreakerVotingFormClientProps) {
  const vote = useVoteSelection({ initialVotes, maxVotes: 2 });

  const required = Math.min(2, categories.length);
  const remaining = Math.max(0, required - vote.selectedIds.length);
  const baseLabel = vote.hasExistingVotes ? "Update Tiebreaker Votes" : "Cast Tiebreaker Votes";

  return (
    <form
      onSubmit={vote.handleSubmit({
        emptyMessage:
          "⚠️ Please select at least one option before casting your votes.",
        successMessage: "Tiebreaker votes cast successfully!",
        action: (ids) => submitCategoryTiebreakerVotesAction(weekId, ids),
      })}
      className="flex-col gap-md"
    >
      {categories.map((cat) => (
        <CategoryVoteRow
          key={cat.id}
          category={cat}
          mode="checkbox"
          checked={vote.isChecked(cat.id)}
          disabled={vote.isDisabled(cat.id) || vote.isPending}
          onToggle={(checked) => vote.toggle(cat.id, checked)}
        />
      ))}

      <div className="vote-submit-bar">
        {vote.error && <div className="vote-error">{vote.error}</div>}
        <button
          type="submit"
          disabled={vote.isPending || remaining > 0}
          className="btn btn-primary"
        >
          {vote.isPending
            ? "Submitting Votes..."
            : remaining > 0
            ? `${baseLabel} (${remaining} more)`
            : baseLabel}
        </button>
      </div>
      <Toast message={vote.toastMsg} onClose={vote.clearToast} />
    </form>
  );
}
