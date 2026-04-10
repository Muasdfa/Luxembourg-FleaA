import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";

type Stats = Record<string, { likes: number; views: number }>;

type SavedContextType = {
  savedIds: Set<string>;
  isSaved: (id: string) => boolean;
  toggleSave: (listingId: string, baseLikes: number) => Promise<void>;
  getLikes: (id: string, base?: number) => number;
  getViews: (id: string, base?: number) => number;
  incrementViews: (id: string, baseViews: number) => Promise<void>;
};

const SavedContext = createContext<SavedContextType | undefined>(undefined);

const STATS_KEY = "sello_stats";

export function SavedProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [stats, setStats] = useState<Stats>({});
  const viewedRef = useRef<Set<string>>(new Set());

  const savedKey = user ? `sello_saved_${user.id}` : null;

  const loadAll = useCallback(async () => {
    const [rawSaved, rawStats] = await Promise.all([
      savedKey ? AsyncStorage.getItem(savedKey) : Promise.resolve(null),
      AsyncStorage.getItem(STATS_KEY),
    ]);
    setSavedIds(new Set(rawSaved ? JSON.parse(rawSaved) : []));
    setStats(rawStats ? JSON.parse(rawStats) : {});
    viewedRef.current = new Set();
  }, [savedKey]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const isSaved = (id: string) => savedIds.has(id);
  const getLikes = (id: string, base = 0) => stats[id]?.likes ?? base;
  const getViews = (id: string, base = 0) => stats[id]?.views ?? base;

  const patchStats = async (id: string, patch: Partial<{ likes: number; views: number }>) => {
    const raw = await AsyncStorage.getItem(STATS_KEY);
    const current: Stats = raw ? JSON.parse(raw) : {};
    // Only keep existing tracked fields — never initialise a field to 0
    // so that getLikes/getViews can fall back to the listing's real base value
    const existing = current[id] ?? {};
    current[id] = { ...existing, ...patch };
    await AsyncStorage.setItem(STATS_KEY, JSON.stringify(current));
    setStats(prev => ({ ...prev, [id]: current[id] }));
  };

  const toggleSave = async (listingId: string, baseLikes: number) => {
    if (!user || !savedKey) return;
    const wasSaved = savedIds.has(listingId);
    const next = new Set(savedIds);
    if (wasSaved) next.delete(listingId); else next.add(listingId);
    setSavedIds(next);
    await AsyncStorage.setItem(savedKey, JSON.stringify([...next]));
    const currentLikes = stats[listingId]?.likes ?? baseLikes;
    await patchStats(listingId, { likes: Math.max(0, currentLikes + (wasSaved ? -1 : 1)) });
  };

  const incrementViews = async (id: string, baseViews: number) => {
    if (viewedRef.current.has(id)) return;
    viewedRef.current.add(id);
    const currentViews = stats[id]?.views ?? baseViews;
    await patchStats(id, { views: currentViews + 1 });
  };

  return (
    <SavedContext.Provider value={{ savedIds, isSaved, toggleSave, getLikes, getViews, incrementViews }}>
      {children}
    </SavedContext.Provider>
  );
}

export function useSaved() {
  const ctx = useContext(SavedContext);
  if (!ctx) throw new Error("useSaved must be used within SavedProvider");
  return ctx;
}
