"use client";

import { useState } from "react";
import { FolderOpen, LayoutGrid, List } from "lucide-react";
import MovieVoteRow from "@/components/MovieVoteRow";
import { MovieVoteTile, SubcategoryVoteTile } from "@/components/MovieVoteTile";
import { PlotModal } from "@/components/PlotModal";
import {
  MovieVoteDetailModal,
  SubcategoryVoteDetailModal,
} from "@/components/VoteDetailModal";
import { useVotingViewMode } from "@/hooks/useVotingViewMode";
import type { MovieWithGenres, SubcategoryVoteOption } from "@/lib/types";

interface SubcategoryVoteRowProps {
  subcategory: SubcategoryVoteOption;
  /** Matches the movie rows beside it, so one round never mixes both. */
  mode: "checkbox" | "radio";
  checked: boolean;
  disabled: boolean;
  name?: string;
  onToggle: (checked: boolean) => void;
}

/** A subcategory offered as a single option alongside individual movies in List view. */
function SubcategoryVoteRow({
  subcategory,
  mode,
  checked,
  disabled,
  name,
  onToggle,
}: SubcategoryVoteRowProps) {
  const movieCount = subcategory.movies?.length;

  return (
    <label
      className={`voting-card items-center gap-md ${checked ? "checked" : ""} ${
        disabled ? "disabled" : "enabled"
      }`}
    >
      <input
        type={mode}
        name={name}
        value={subcategory.id}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onToggle(e.target.checked)}
        className="vote-checkbox"
      />
      <div className="flex-col">
        <span className="font-bold text-lg">
          <FolderOpen size="1em" className="inline-icon" /> {subcategory.name}{" "}
          (Subcategory)
          {typeof movieCount === "number" && (
            <span className="text-sm font-medium text-muted">
              {" "}
              · {movieCount} {movieCount === 1 ? "movie" : "movies"}
            </span>
          )}
        </span>
        <span className="text-sm-alt text-secondary">
          Triggers an additional voting round for movies in this subcategory if
          selected
        </span>
      </div>
    </label>
  );
}

interface VotingOptionsListProps {
  movies: MovieWithGenres[];
  subcategories?: SubcategoryVoteOption[];
  mode: "checkbox" | "radio";
  name?: string;
  requiredVotes: number;
  selectedCount: number;
  isPending: boolean;
  isChecked: (id: string) => boolean;
  isDisabled: (id: string) => boolean;
  onToggle: (id: string, checked: boolean) => void;
}

/**
 * Renders the movie and subcategory options for any movie-voting round with a
 * List / Icons toggle, option counts, and the matching detail/plot modals.
 */
export default function VotingOptionsList({
  movies,
  subcategories = [],
  mode,
  name,
  requiredVotes,
  selectedCount,
  isPending,
  isChecked,
  isDisabled,
  onToggle,
}: VotingOptionsListProps) {
  const [viewMode, setViewMode] = useVotingViewMode();
  const [plotMovie, setPlotMovie] = useState<MovieWithGenres | null>(null);
  const [detailMovie, setDetailMovie] = useState<MovieWithGenres | null>(null);
  const [detailSubcategory, setDetailSubcategory] =
    useState<SubcategoryVoteOption | null>(null);

  const countParts: string[] = [];
  if (subcategories.length > 0) {
    countParts.push(
      `${subcategories.length} ${
        subcategories.length === 1 ? "subcategory" : "subcategories"
      }`
    );
  }
  if (movies.length > 0) {
    countParts.push(
      `${movies.length} ${movies.length === 1 ? "movie" : "movies"}`
    );
  }

  return (
    <div className="flex-col gap-md">
      <div className="vote-view-toolbar">
        <div className="vote-view-summary">
          {countParts.length > 0 && (
            <span className="text-sm text-secondary">
              {countParts.join(" · ")}
            </span>
          )}
          <span
            className={`vote-selection-pill ${
              selectedCount >= requiredVotes && requiredVotes > 0
                ? "complete"
                : selectedCount > 0
                ? "has-selection"
                : ""
            }`}
          >
            {selectedCount} / {requiredVotes} selected
          </span>
        </div>

        <div className="vote-view-toggle" role="group" aria-label="View mode">
          <button
            type="button"
            onClick={() => setViewMode("list")}
            aria-pressed={viewMode === "list"}
            className={`vote-view-toggle-btn ${
              viewMode === "list" ? "active" : ""
            }`}
          >
            <List size={15} /> List
          </button>
          <button
            type="button"
            onClick={() => setViewMode("icons")}
            aria-pressed={viewMode === "icons"}
            className={`vote-view-toggle-btn ${
              viewMode === "icons" ? "active" : ""
            }`}
          >
            <LayoutGrid size={15} /> Icons
          </button>
        </div>
      </div>

      {viewMode === "list" ? (
        <div className="flex-col gap-md">
          {subcategories.map((sub) => (
            <SubcategoryVoteRow
              key={sub.id}
              subcategory={sub}
              mode={mode}
              name={name}
              checked={isChecked(sub.id)}
              disabled={isDisabled(sub.id) || isPending}
              onToggle={(checked) => onToggle(sub.id, checked)}
            />
          ))}

          {movies.map((movie) => (
            <MovieVoteRow
              key={movie.id}
              movie={movie}
              mode={mode}
              name={name}
              checked={isChecked(movie.id)}
              disabled={isDisabled(movie.id) || isPending}
              onToggle={(checked) => onToggle(movie.id, checked)}
              onShowPlot={setPlotMovie}
            />
          ))}
        </div>
      ) : (
        <div className="vote-icons-grid">
          {subcategories.map((sub) => (
            <SubcategoryVoteTile
              key={sub.id}
              subcategory={sub}
              mode={mode}
              name={name}
              checked={isChecked(sub.id)}
              disabled={isDisabled(sub.id) || isPending}
              onToggle={(checked) => onToggle(sub.id, checked)}
              onShowDetails={setDetailSubcategory}
            />
          ))}

          {movies.map((movie) => (
            <MovieVoteTile
              key={movie.id}
              movie={movie}
              mode={mode}
              name={name}
              checked={isChecked(movie.id)}
              disabled={isDisabled(movie.id) || isPending}
              onToggle={(checked) => onToggle(movie.id, checked)}
              onShowDetails={setDetailMovie}
            />
          ))}
        </div>
      )}

      <PlotModal movie={plotMovie} onClose={() => setPlotMovie(null)} />
      <MovieVoteDetailModal
        movie={detailMovie}
        checked={detailMovie ? isChecked(detailMovie.id) : false}
        disabled={detailMovie ? isDisabled(detailMovie.id) : false}
        isPending={isPending}
        onToggle={(checked) => {
          if (detailMovie) onToggle(detailMovie.id, checked);
        }}
        onClose={() => setDetailMovie(null)}
      />
      <SubcategoryVoteDetailModal
        subcategory={detailSubcategory}
        checked={detailSubcategory ? isChecked(detailSubcategory.id) : false}
        disabled={detailSubcategory ? isDisabled(detailSubcategory.id) : false}
        isPending={isPending}
        onToggle={(checked) => {
          if (detailSubcategory) onToggle(detailSubcategory.id, checked);
        }}
        onClose={() => setDetailSubcategory(null)}
      />
    </div>
  );
}
