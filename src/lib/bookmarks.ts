import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'campusconnect_saved_events';
const BOOKMARK_EVENT = 'campusconnect:bookmarks';

export function readSavedEventIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function writeSavedEventIds(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    window.dispatchEvent(new CustomEvent(BOOKMARK_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function toggleSavedEventId(eventId: string): boolean {
  const current = readSavedEventIds();
  const exists = current.includes(eventId);
  const next = exists ? current.filter((id) => id !== eventId) : [...current, eventId];
  writeSavedEventIds(next);
  return !exists;
}

export function useSavedEvents() {
  const [savedIds, setSavedIds] = useState<string[]>(() => readSavedEventIds());

  useEffect(() => {
    const sync = () => setSavedIds(readSavedEventIds());
    window.addEventListener(BOOKMARK_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(BOOKMARK_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const isSaved = useCallback((id: string) => savedIds.includes(id), [savedIds]);

  const toggleSaved = useCallback((id: string) => {
    return toggleSavedEventId(id);
  }, []);

  return { savedIds, isSaved, toggleSaved };
}
