"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  Clapperboard,
  ExternalLink,
  Film,
  FolderOpen,
  Star,
  Timer,
  Users,
} from "lucide-react";
import TrailerButton from "@/components/TrailerButton";
import type { MovieWithGenres, SubcategoryVoteOption } from "@/lib/types";

interface MovieVoteDetailModalProps {
  movie: MovieWithGenres | null;
  checked: boolean;
  disabled: boolean;
  isPending?: boolean;
  onToggle: (checked: boolean) => void;
  onClose: () => void;
}

/**
 * Full-details modal opened when a voter clicks a movie tile in Icons view.
 * Surfaces all the credits, badges, trailer/IMDb links, and plot shown inline
 * in List view, plus a direct Select / Selected button for voting.
 */
export function MovieVoteDetailModal({
  movie,
  checked,
  disabled,
  isPending = false,
  onToggle,
  onClose,
}: MovieVoteDetailModalProps) {
  useEffect(() => {
    if (!movie) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [movie, onClose]);

  if (!movie) return null;

  const hasCredits = Boolean(movie.director || movie.runtime || movie.stars);
  const hasBadges = Boolean(
    movie.physical4K ||
      movie.physicalBluRay ||
      movie.physicalDvd ||
      movie.genres.length > 0
  );

  return createPortal(
    <div className="plot-modal-overlay" onClick={onClose}>
      <div
        className="vote-detail-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="vote-detail-movie-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex-row justify-between items-start w-full gap-sm">
          <div className="flex-col gap-xxs min-w-0">
            <h3
              id="vote-detail-movie-title"
              className="font-bold text-xl text-primary-var"
            >
              {movie.title}
              {movie.year ? ` (${movie.year})` : ""}
            </h3>
            {movie.imdbRating && (
              <span className="text-sm font-semibold text-warning-color">
                <Star size="1em" className="inline-icon" /> {movie.imdbRating}/10
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="plot-modal-close-btn"
            aria-label="Close movie details"
          >
            ✕
          </button>
        </div>

        <div className="vote-detail-modal-body">
          {movie.posterUrl ? (
            <img
              src={movie.posterUrl}
              alt={`${movie.title} Poster`}
              className="vote-detail-modal-poster"
            />
          ) : (
            <div className="vote-detail-modal-poster vote-detail-poster-placeholder">
              <Film size={28} />
            </div>
          )}

          <div className="flex-1 flex-col gap-sm min-w-0">
            {movie.plot ? (
              <p className="plot-modal-text">{movie.plot}</p>
            ) : (
              <p className="text-secondary italic text-sm">
                No plot summary available.
              </p>
            )}

            {hasCredits && (
              <div className="text-sm text-secondary flex-col gap-xxs">
                {(movie.director || movie.runtime) && (
                  <div className="flex-row gap-sm items-center flex-wrap">
                    {movie.director && (
                      <span>
                        <Clapperboard size="1em" className="inline-icon" />{" "}
                        <span className="text-muted">Dir:</span> {movie.director}
                      </span>
                    )}
                    {movie.director && movie.runtime && (
                      <span className="text-glass-border">•</span>
                    )}
                    {movie.runtime && (
                      <span>
                        <Timer size="1em" className="inline-icon" />{" "}
                        {movie.runtime}
                      </span>
                    )}
                  </div>
                )}
                {movie.stars && (
                  <div className="flex-row gap-xs items-baseline">
                    <span className="text-muted flex-shrink-0">
                      <Users size="1em" className="inline-icon" /> Cast:
                    </span>
                    <span className="text-secondary">{movie.stars}</span>
                  </div>
                )}
              </div>
            )}

            {hasBadges && (
              <div className="flex-row gap-xs flex-wrap">
                {movie.physical4K && (
                  <span className="badge-media badge-media-4k">4K</span>
                )}
                {movie.physicalBluRay && (
                  <span className="badge-media badge-media-bluray">Blu-ray</span>
                )}
                {movie.physicalDvd && (
                  <span className="badge-media badge-media-dvd">DVD</span>
                )}
                {movie.genres.map((g) => (
                  <span key={g.id} className="badge-genre">
                    #{g.name}
                  </span>
                ))}
              </div>
            )}

            {(movie.trailerUrl || movie.imdbUrl) && (
              <div className="flex-row gap-sm items-center flex-wrap mt-xxs">
                {movie.trailerUrl && (
                  <TrailerButton trailerUrl={movie.trailerUrl} />
                )}
                {movie.imdbUrl && (
                  <a
                    href={movie.imdbUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    IMDb <ExternalLink size="1em" className="inline-icon" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="vote-detail-modal-footer">
          <button
            type="button"
            disabled={isPending || (!checked && disabled)}
            onClick={() => onToggle(!checked)}
            className={`btn ${
              checked ? "btn-secondary vote-detail-selected-btn" : "btn-primary"
            }`}
          >
            {checked ? (
              <>
                <Check size={16} strokeWidth={2.5} /> Selected for Vote
              </>
            ) : disabled ? (
              "Vote Limit Reached"
            ) : (
              "Select for Vote"
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-secondary"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

interface SubcategoryVoteDetailModalProps {
  subcategory: SubcategoryVoteOption | null;
  checked: boolean;
  disabled: boolean;
  isPending?: boolean;
  onToggle: (checked: boolean) => void;
  onClose: () => void;
}

/**
 * Details modal opened when a voter clicks a subcategory tile in Icons view.
 * Lists the eligible movies inside the subcategory so voters can see what is
 * included before casting a vote for it.
 */
export function SubcategoryVoteDetailModal({
  subcategory,
  checked,
  disabled,
  isPending = false,
  onToggle,
  onClose,
}: SubcategoryVoteDetailModalProps) {
  useEffect(() => {
    if (!subcategory) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [subcategory, onClose]);

  if (!subcategory) return null;

  const movies = subcategory.movies ?? [];

  return createPortal(
    <div className="plot-modal-overlay" onClick={onClose}>
      <div
        className="vote-detail-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="vote-detail-subcategory-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex-row justify-between items-start w-full gap-sm">
          <div className="flex-col gap-xxs min-w-0">
            <h3
              id="vote-detail-subcategory-title"
              className="font-bold text-xl text-primary-var"
            >
              <FolderOpen size="1em" className="inline-icon" />{" "}
              {subcategory.name}
            </h3>
            <span className="text-sm-alt text-secondary">
              Subcategory — triggers an additional voting round for movies in
              this subcategory if selected.
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="plot-modal-close-btn"
            aria-label="Close subcategory details"
          >
            ✕
          </button>
        </div>

        {subcategory.movies && (
          <div className="flex-col gap-xs">
            <span className="text-sm font-semibold text-secondary">
              Movies in this subcategory ({movies.length})
            </span>
            {movies.length === 0 ? (
              <p className="text-muted italic text-sm">
                No eligible movies in this subcategory yet.
              </p>
            ) : (
              <div className="vote-subcategory-movie-list">
                {movies.map((m) => (
                  <div key={m.id} className="vote-subcategory-movie-item">
                    {m.posterUrl ? (
                      <img
                        src={m.posterUrl}
                        alt=""
                        loading="lazy"
                        className="vote-subcategory-movie-thumb"
                      />
                    ) : (
                      <div
                        className="vote-subcategory-movie-thumb vote-detail-poster-placeholder"
                        aria-hidden="true"
                      >
                        <Film size={14} />
                      </div>
                    )}
                    <span className="text-sm font-medium text-primary-var">
                      {m.title}
                      {m.year ? (
                        <span className="text-muted"> ({m.year})</span>
                      ) : null}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="vote-detail-modal-footer">
          <button
            type="button"
            disabled={isPending || (!checked && disabled)}
            onClick={() => onToggle(!checked)}
            className={`btn ${
              checked ? "btn-secondary vote-detail-selected-btn" : "btn-primary"
            }`}
          >
            {checked ? (
              <>
                <Check size={16} strokeWidth={2.5} /> Selected for Vote
              </>
            ) : disabled ? (
              "Vote Limit Reached"
            ) : (
              "Select Subcategory"
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-secondary"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
