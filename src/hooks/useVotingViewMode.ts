"use client";

import { useCallback, useSyncExternalStore } from "react";

export type VotingViewMode = "list" | "icons";

const STORAGE_KEY = "movie-night-voting-view";

const listeners = new Set<() => void>();
let fallbackMode: VotingViewMode = "list";

function readStoredMode(): VotingViewMode {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return fallbackMode;
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === "icons" ? "icons" : "list";
  } catch {
    // Fall back to in-memory preference if storage is blocked.
    return fallbackMode;
  }
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      callback();
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    listeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function getServerSnapshot(): VotingViewMode {
  return "list";
}

function setStoredMode(next: VotingViewMode) {
  fallbackMode = next;
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, next);
    }
  } catch {
    // Ignore storage access errors; in-memory fallback already updated.
  }
  listeners.forEach((listener) => listener());
}

/**
 * Persists the viewer's List vs. Icons voting layout preference across rounds
 * and page reloads without causing SSR hydration mismatches.
 */
export function useVotingViewMode(): [VotingViewMode, (mode: VotingViewMode) => void] {
  const mode = useSyncExternalStore(subscribe, readStoredMode, getServerSnapshot);
  const setMode = useCallback((next: VotingViewMode) => {
    setStoredMode(next);
  }, []);
  return [mode, setMode];
}
