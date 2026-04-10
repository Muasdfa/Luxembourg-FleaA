import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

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

export type Listing = {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerVerified: boolean;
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
};

type ListingsContextType = {
  listings: Listing[];
  myListings: (userId: string) => Listing[];
  addListing: (listing: Omit<Listing, "id" | "createdAt" | "updatedAt">) => Promise<Listing>;
  updateListing: (id: string, data: Partial<Listing>) => Promise<void>;
  deleteListing: (id: string) => Promise<void>;
  getListing: (id: string) => Listing | undefined;
  searchListings: (query: string, category?: Category) => Listing[];
  refreshListings: () => Promise<void>;
};

const ListingsContext = createContext<ListingsContextType | undefined>(undefined);

const SEED_LISTINGS: Listing[] = [
  {
    id: "seed_1",
    sellerId: "user_seed_1",
    sellerName: "Marie D.",
    sellerVerified: true,
    title: "iPhone 14 Pro - Excellent Condition",
    description: "Selling my iPhone 14 Pro 256GB in space black. Barely used, comes with original box and charger. No scratches.",
    price: 750,
    category: "electronics",
    condition: "like_new",
    images: [],
    location: "Luxembourg City",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
    active: true,
  },
  {
    id: "seed_2",
    sellerId: "user_seed_2",
    sellerName: "Thomas K.",
    sellerVerified: false,
    title: "Vintage Leather Jacket",
    description: "Beautiful vintage brown leather jacket, size M. Great condition, only worn a few times. Perfect for autumn.",
    price: 80,
    category: "clothing",
    condition: "good",
    images: [],
    location: "Esch-sur-Alzette",
    createdAt: new Date(Date.now() - 172800000).toISOString(),
    updatedAt: new Date(Date.now() - 172800000).toISOString(),
    active: true,
  },
  {
    id: "seed_3",
    sellerId: "user_seed_3",
    sellerName: "Sophie M.",
    sellerVerified: true,
    title: "IKEA KALLAX Shelf",
    description: "4x4 KALLAX shelf unit in white. Disassembled and ready for pickup. All screws included.",
    price: 60,
    category: "furniture",
    condition: "good",
    images: [],
    location: "Differdange",
    createdAt: new Date(Date.now() - 259200000).toISOString(),
    updatedAt: new Date(Date.now() - 259200000).toISOString(),
    active: true,
  },
  {
    id: "seed_4",
    sellerId: "user_seed_4",
    sellerName: "Luca B.",
    sellerVerified: false,
    title: "Road Bike - Trek Domane",
    description: "Trek Domane AL 2 road bike, 54cm frame. Excellent condition, serviced 3 months ago. Perfect for Luxembourg roads.",
    price: 650,
    category: "sports",
    condition: "like_new",
    images: [],
    location: "Diekirch",
    createdAt: new Date(Date.now() - 345600000).toISOString(),
    updatedAt: new Date(Date.now() - 345600000).toISOString(),
    active: true,
  },
  {
    id: "seed_5",
    sellerId: "user_seed_5",
    sellerName: "Emma W.",
    sellerVerified: true,
    title: "PlayStation 5 + 3 Games",
    description: "PS5 disc edition with DualSense controller. Comes with FIFA 24, Spider-Man 2, and God of War Ragnarök.",
    price: 420,
    category: "electronics",
    condition: "good",
    images: [],
    location: "Bertrange",
    createdAt: new Date(Date.now() - 432000000).toISOString(),
    updatedAt: new Date(Date.now() - 432000000).toISOString(),
    active: true,
  },
  {
    id: "seed_6",
    sellerId: "user_seed_6",
    sellerName: "Jan P.",
    sellerVerified: true,
    title: "Harry Potter Complete Book Set",
    description: "All 7 Harry Potter books in hardcover. Great condition, no writing inside.",
    price: 45,
    category: "books",
    condition: "good",
    images: [],
    location: "Strassen",
    createdAt: new Date(Date.now() - 518400000).toISOString(),
    updatedAt: new Date(Date.now() - 518400000).toISOString(),
    active: true,
  },
];

export function ListingsProvider({ children }: { children: React.ReactNode }) {
  const [listings, setListings] = useState<Listing[]>(SEED_LISTINGS);

  const refreshListings = useCallback(async () => {
    const stored = await AsyncStorage.getItem("sello_listings");
    if (stored) {
      const parsed: Listing[] = JSON.parse(stored);
      setListings([...SEED_LISTINGS, ...parsed]);
    }
  }, []);

  useEffect(() => {
    refreshListings();
  }, [refreshListings]);

  const saveUserListings = async (userListings: Listing[]) => {
    await AsyncStorage.setItem("sello_listings", JSON.stringify(userListings));
  };

  const getUserListings = () => {
    return listings.filter((l) => !l.id.startsWith("seed_"));
  };

  const addListing = async (listing: Omit<Listing, "id" | "createdAt" | "updatedAt">): Promise<Listing> => {
    const newListing: Listing = {
      ...listing,
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const userListings = [...getUserListings(), newListing];
    await saveUserListings(userListings);
    setListings([...SEED_LISTINGS, ...userListings]);
    return newListing;
  };

  const updateListing = async (id: string, data: Partial<Listing>) => {
    const userListings = getUserListings().map((l) =>
      l.id === id ? { ...l, ...data, updatedAt: new Date().toISOString() } : l
    );
    await saveUserListings(userListings);
    setListings([...SEED_LISTINGS, ...userListings]);
  };

  const deleteListing = async (id: string) => {
    const userListings = getUserListings().filter((l) => l.id !== id);
    await saveUserListings(userListings);
    setListings([...SEED_LISTINGS, ...userListings]);
  };

  const getListing = (id: string) => listings.find((l) => l.id === id);

  const myListings = (userId: string) => listings.filter((l) => l.sellerId === userId);

  const searchListings = (query: string, category?: Category) => {
    let results = listings.filter((l) => l.active);
    if (category) {
      results = results.filter((l) => l.category === category);
    }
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
    <ListingsContext.Provider value={{ listings, myListings, addListing, updateListing, deleteListing, getListing, searchListings, refreshListings }}>
      {children}
    </ListingsContext.Provider>
  );
}

export function useListings() {
  const ctx = useContext(ListingsContext);
  if (!ctx) throw new Error("useListings must be used within ListingsProvider");
  return ctx;
}
