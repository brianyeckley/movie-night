"use client";

import { useState } from "react";
import { Check, Film, FolderOpen, Info, Layers } from "lucide-react";
import type { MovieWithGenres, SubcategoryVoteOption } from "@/lib/types";

interface MovieVoteTileProps {
  movie: MovieWithGenres;
  mode: "checkbox" | "radio";
  checked: boolean;
  disabled: boolean;
  name?: string;
  onToggle: (checked: boolean) => void;
  onShowDetails: (movie: MovieWithGenres) => void;
}

/**
 * Compact poster-first card for the Icons voting view. Clicking the poster or
 * title opens the full details modal; clicking the corner badge toggles the
 * vote directly.
 */
export function MovieVoteTile({
  movie,
  mode,
  checked,
  disabled,
  name,
  onToggle,
  onShowDetails,
}: MovieVoteTileProps) {
  const [posterFailed, setPosterFailed] = useState(false);
  const showPoster = Boolean(movie.posterUrl) && !posterFailed;
  const fullLabel = `${movie.title}${movie.year ? ` (${movie.year})` : ""}`;

  return (
    <div
      className={`vote-icon-tile ${checked ? "checked" : ""} ${
        disabled ? "disabled" : ""
      }`}
    >
      <div className="vote-icon-poster-wrap">
        <button
          type="button"
          className="vote-icon-poster-btn"
          onClick={() => onShowDetails(movie)}
          aria-label={`View details for ${fullLabel}`}
        >
          {showPoster ? (
            <img
              src={movie.posterUrl!}
              alt={`${movie.title} poster`}
              loading="lazy"
              className="vote-icon-poster-img"
              onError={() => setPosterFailed(true)}
            />
          ) : (
            <div className="vote-icon-poster-fallback">
              <Film size={28} className="vote-icon-fallback-icon" />
              <span className="vote-icon-fallback-title">{movie.title}</span>
              {movie.year && (
                <span className="vote-icon-fallback-year">{movie.year}</span>
              )}
            </div>
          )}
          <span className="vote-icon-details-hint" aria-hidden="true">
            <Info size={13} /> Details
          </span>
        </button>

        <label
          className={`vote-icon-select-control ${
            mode === "radio" ? "is-radio" : "is-checkbox"
          } ${checked ? "checked" : ""} ${disabled ? "disabled" : ""}`}
          title={
            checked
              ? `Deselect ${movie.title}`
              : disabled
              ? "Vote limit reached"
              : `Select ${movie.title}`
          }
        >
          <input
            type={mode}
            name={name}
            value={movie.id}
            checked={checked}
            disabled={disabled}
            onChange={(e) => onToggle(e.target.checked)}
            aria-label={fullLabel}
            className="vote-icon-select-input"
          />
          <span className="vote-icon-select-indicator" aria-hidden="true">
            {checked && <Check size={14} strokeWidth={3} />}
          </span>
        </label>
      </div>

      <button
        type="button"
        className="vote-icon-caption-btn"
        onClick={() => onShowDetails(movie)}
      >
        <span className="vote-icon-title">{movie.title}</span>
        {movie.year && <span className="vote-icon-year">{movie.year}</span>}
      </button>
    </div>
  );
}

interface SubcategoryVoteTileProps {
  subcategory: SubcategoryVoteOption;
  mode: "checkbox" | "radio";
  checked: boolean;
  disabled: boolean;
  name?: string;
  onToggle: (checked: boolean) => void;
  onShowDetails: (subcategory: SubcategoryVoteOption) => void;
}

/**
 * Distinct folder/collage tile for a subcategory in the Icons voting view.
 * Renders a poster mosaic of up to 4 movies inside the subcategory when
 * available, or a stylized cinema-folder cover otherwise.
 */
export function SubcategoryVoteTile({
  subcategory,
  mode,
  checked,
  disabled,
  name,
  onToggle,
  onShowDetails,
}: SubcategoryVoteTileProps) {
  const [failedUrls, setFailedUrls] = useState<string[]>([]);

  const previewMovies = subcategory.movies ?? [];
  const validPosters = previewMovies
    .map((m) => m.posterUrl)
    .filter(
      (url): url is string =>
        typeof url === "string" && url.length > 0 && !failedUrls.includes(url)
    )
    .slice(0, 4);

  const movieCount = subcategory.movies?.length;
  const fullLabel = `${subcategory.name} (Subcategory)`;

  const handlePosterError = (url: string) => {
    setFailedUrls((prev) => (prev.includes(url) ? prev : [...prev, url]));
  };

  return (
    <div
      className={`vote-icon-tile vote-icon-tile-subcategory ${
        checked ? "checked" : ""
      } ${disabled ? "disabled" : ""}`}
    >
      <div className="vote-subcategory-tab" aria-hidden="true" />
      <div className="vote-icon-poster-wrap vote-subcategory-artwork-wrap">
        <button
          type="button"
          className="vote-icon-poster-btn"
          onClick={() => onShowDetails(subcategory)}
          aria-label={`View details for ${fullLabel}`}
        >
          {validPosters.length >= 2 ? (
            <div
              className={`vote-subcategory-collage ${
                validPosters.length === 2 ? "collage-two" : "collage-grid"
              }`}
            >
              {validPosters.map((url, idx) => (
                <img
                  key={`${url}-${idx}`}
                  src={url}
                  alt=""
                  loading="lazy"
                  className="vote-subcategory-collage-img"
                  onError={() => handlePosterError(url)}
                />
              ))}
              {validPosters.length === 3 && (
                <div className="vote-subcategory-collage-filler" aria-hidden="true">
                  <Layers size={22} />
                </div>
              )}
            </div>
          ) : validPosters.length === 1 ? (
            <div className="vote-subcategory-single-poster">
              <img
                src={validPosters[0]}
                alt=""
                loading="lazy"
                className="vote-icon-poster-img"
                onError={() => handlePosterError(validPosters[0])}
              />
            </div>
          ) : (
            <div className="vote-subcategory-cover">
              <div className="vote-subcategory-cover-emblem" aria-hidden="true">
                <FolderOpen size={34} strokeWidth={1.6} />
              </div>
              <span className="vote-subcategory-cover-name">
                {subcategory.name}
              </span>
            </div>
          )}

          <div className="vote-subcategory-scrim" aria-hidden="true">
            <span className="vote-subcategory-pill">
              <FolderOpen size={12} className="inline-icon" /> Subcategory
              {typeof movieCount === "number" ? ` · ${movieCount}` : ""}
            </span>
          </div>
        </button>

        <label
          className={`vote-icon-select-control ${
            mode === "radio" ? "is-radio" : "is-checkbox"
          } ${checked ? "checked" : ""} ${disabled ? "disabled" : ""}`}
          title={
            checked
              ? `Deselect ${subcategory.name}`
              : disabled
              ? "Vote limit reached"
              : `Select ${subcategory.name}`
          }
        >
          <input
            type={mode}
            name={name}
            value={subcategory.id}
            checked={checked}
            disabled={disabled}
            onChange={(e) => onToggle(e.target.checked)}
            aria-label={fullLabel}
            className="vote-icon-select-input"
          />
          <span className="vote-icon-select-indicator" aria-hidden="true">
            {checked && <Check size={14} strokeWidth={3} />}
          </span>
        </label>
      </div>

      <button
        type="button"
        className="vote-icon-caption-btn"
        onClick={() => onShowDetails(subcategory)}
      >
        <span className="vote-icon-title">
          <FolderOpen size="0.9em" className="inline-icon" /> {subcategory.name}
        </span>
        <span className="vote-icon-year">
          {typeof movieCount === "number"
            ? `${movieCount} ${movieCount === 1 ? "movie" : "movies"}`
            : "Subcategory"}
        </span>
      </button>
    </div>
  );
}
