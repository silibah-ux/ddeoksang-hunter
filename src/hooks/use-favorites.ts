"use client";

import { useCallback, useEffect, useState } from "react";
import type { Video } from "@/types";

const STORAGE_KEY = "outlierscope:favorites:v1";

interface StoredFavorite {
  video: Video;
  savedAt: string; // ISO
}

function readStorage(): StoredFavorite[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStorage(list: StoredFavorite[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Quota exceeded or disabled — silently ignore
  }
}

export function useFavorites() {
  const [favorites, setFavorites] = useState<StoredFavorite[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    setFavorites(readStorage());
    setHydrated(true);
  }, []);

  // Cross-tab sync via storage event
  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setFavorites(readStorage());
      }
    };
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);

  const isFavorite = useCallback(
    (videoId: string): boolean => favorites.some((f) => f.video.id === videoId),
    [favorites]
  );

  const addFavorite = useCallback((video: Video) => {
    setFavorites((prev) => {
      if (prev.some((f) => f.video.id === video.id)) return prev;
      const next = [{ video, savedAt: new Date().toISOString() }, ...prev];
      writeStorage(next);
      return next;
    });
  }, []);

  const removeFavorite = useCallback((videoId: string) => {
    setFavorites((prev) => {
      const next = prev.filter((f) => f.video.id !== videoId);
      writeStorage(next);
      return next;
    });
  }, []);

  const toggleFavorite = useCallback((video: Video) => {
    setFavorites((prev) => {
      const exists = prev.some((f) => f.video.id === video.id);
      const next = exists
        ? prev.filter((f) => f.video.id !== video.id)
        : [{ video, savedAt: new Date().toISOString() }, ...prev];
      writeStorage(next);
      return next;
    });
  }, []);

  const clearAll = useCallback(() => {
    setFavorites([]);
    writeStorage([]);
  }, []);

  return {
    favorites,
    hydrated,
    isFavorite,
    addFavorite,
    removeFavorite,
    toggleFavorite,
    clearAll,
    count: favorites.length,
  };
}
