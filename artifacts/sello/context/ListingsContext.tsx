import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiGetListings, apiCreateListing, apiUpdateListing, apiDeleteListing, apiUpdateListingStatus, apiCloneListing, apiRepostListing } from "@/lib/api";

export type Category =
  | "electronics"
  | "clothing"
  | "furniture"
  | "vehicles"
  | "sports"
  | "books"
  | "toys"
  | "garden"
  | "jewelry"
  | "art"
  | "music"
  | "baby_kids"
  | "health_beauty"
  | "pets"
  | "other";

export type Condition = "new" | "like_new" | "good" | "fair" | "poor";

export type ListingStatus = "active" | "reserved" | "sold";

export type Listing = {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerVerified: boolean;
  sellerAvatar?: string | null;
  title: string;
  description: string;
  price: number;
  category: Category;
  condition: Condition;
  images: string[];
  location: string;
  createdAt: string;
  updatedAt: string;
  active: boolean;
  status?: ListingStatus;
  boosted?: boolean;
  likes?: number;
  views?: number;
  chatsCount?: number;
  autoRepost?: boolean;
  autoRepostDays?: number;
  details?: Record<string, string>;
};

type ListingsContextType = {
  listings: Listing[];
  myListings: (userId: string) => Listing[];
  addListing: (listing: Omit<Listing, "id" | "createdAt" | "updatedAt">) => Promise<Listing>;
  updateListing: (id: string, data: Partial<Listing>) => Promise<void>;
  deleteListing: (id: string) => Promise<void>;
  updateStatus: (id: string, status: ListingStatus) => Promise<void>;
  cloneListing: (id: string, sellerId: string) => Promise<Listing>;
  repostListing: (id: string) => Promise<void>;
  getListing: (id: string) => Listing | undefined;
  searchListings: (query: string, category?: Category, city?: string) => Listing[];
  refreshListings: () => Promise<void>;
};

const ListingsContext = createContext<ListingsContextType | undefined>(undefined);

export function ListingsProvider({ children }: { children: React.ReactNode }) {
  const [listings, setListings] = useState<Listing[]>([]);

  const refreshListings = useCallback(async () => {
    try {
      const { listings: remote } = await apiGetListings();
      setListings(remote as Listing[]);
    } catch {
      // API unavailable — show empty state
    }
  }, []);

  useEffect(() => {
    refreshListings();
  }, [refreshListings]);

  const addListing = async (listing: Omit<Listing, "id" | "createdAt" | "updatedAt">): Promise<Listing> => {
    const id = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const payload = { ...listing, id };
    const { listing: created } = await apiCreateListing(payload);
    setListings((prev) => [created as Listing, ...prev]);
    return created as Listing;
  };

  const updateListing = async (id: string, data: Partial<Listing>) => {
    await apiUpdateListing(id, data);
    setListings((prev) =>
      prev.map((l) => l.id === id ? { ...l, ...data, updatedAt: new Date().toISOString() } : l)
    );
  };

  const deleteListing = async (id: string) => {
    await apiDeleteListing(id);
    setListings((prev) => prev.filter((l) => l.id !== id));
  };

  const updateStatus = async (id: string, status: ListingStatus) => {
    await apiUpdateListingStatus(id, status);
    setListings((prev) =>
      prev.map((l) => l.id === id ? { ...l, status, active: status === "active", updatedAt: new Date().toISOString() } : l)
    );
  };

  const cloneListing = async (id: string, sellerId: string): Promise<Listing> => {
    const { listing: cloned } = await apiCloneListing(id, sellerId);
    setListings((prev) => [cloned as Listing, ...prev]);
    return cloned as Listing;
  };

  const repostListing = async (id: string) => {
    await apiRepostListing(id);
    setListings((prev) =>
      prev.map((l) => l.id === id ? { ...l, status: "active" as ListingStatus, active: true, updatedAt: new Date().toISOString() } : l)
    );
  };

  const getListing = (id: string) => listings.find((l) => l.id === id);

  const myListings = (userId: string) => listings.filter((l) => l.sellerId === userId);

  const searchListings = (query: string, category?: Category, city?: string) => {
    let results = listings.filter((l) => l.active);
    if (category) results = results.filter((l) => l.category === category);
    if (city) results = results.filter((l) => l.location === city);
    if (query.trim()) {
      const q = query.toLowerCase();
      results = results.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.description.toLowerCase().includes(q)
      );
    }
    return results;
  };

  return (
    <ListingsContext.Provider
      value={{ listings, myListings, addListing, updateListing, deleteListing, updateStatus, cloneListing, repostListing, getListing, searchListings, refreshListings }}
    >
      {children}
    </ListingsContext.Provider>
  );
}

export function useListings() {
  const ctx = useContext(ListingsContext);
  if (!ctx) throw new Error("useListings must be used within ListingsProvider");
  return ctx;
}
