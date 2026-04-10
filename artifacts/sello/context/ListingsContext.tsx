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
  boosted?: boolean;
};

type ListingsContextType = {
  listings: Listing[];
  myListings: (userId: string) => Listing[];
  addListing: (listing: Omit<Listing, "id" | "createdAt" | "updatedAt">) => Promise<Listing>;
  updateListing: (id: string, data: Partial<Listing>) => Promise<void>;
  deleteListing: (id: string) => Promise<void>;
  getListing: (id: string) => Listing | undefined;
  searchListings: (query: string, category?: Category, city?: string) => Listing[];
  refreshListings: () => Promise<void>;
};

const ListingsContext = createContext<ListingsContextType | undefined>(undefined);

const SEED_LISTINGS: Listing[] = [
  {
    id: "seed_1",
    sellerId: "user_seed_1",
    sellerName: "Marie D.",
    sellerVerified: true,
    title: "iPhone 14 Pro – Excellent Condition",
    description:
      "Selling my iPhone 14 Pro 256GB in space black. Barely used, comes with original box and charger. No scratches, screen protector from day one.",
    price: 750,
    category: "electronics",
    condition: "like_new",
    images: [
      "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=600&q=80",
      "https://images.unsplash.com/photo-1565849904461-04a58ad377e0?w=600&q=80",
    ],
    location: "Luxembourg City",
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 3600000).toISOString(),
    active: true,
    boosted: true,
  },
  {
    id: "seed_2",
    sellerId: "user_seed_2",
    sellerName: "Thomas K.",
    sellerVerified: false,
    title: "Vintage Brown Leather Jacket",
    description:
      "Beautiful vintage brown leather jacket, size M. Great condition, worn a handful of times. Perfect for autumn and winter. Real leather.",
    price: 80,
    category: "clothing",
    condition: "good",
    images: [
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600&q=80",
      "https://images.unsplash.com/photo-1559551409-dadc959f76b8?w=600&q=80",
    ],
    location: "Esch-sur-Alzette",
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    updatedAt: new Date(Date.now() - 7200000).toISOString(),
    active: true,
  },
  {
    id: "seed_3",
    sellerId: "user_seed_3",
    sellerName: "Sophie M.",
    sellerVerified: true,
    title: "IKEA KALLAX 4×4 Shelf – White",
    description:
      "KALLAX shelf unit in white, 4x4 configuration. In great condition, disassembled and ready for pickup. All screws and fixtures included.",
    price: 60,
    category: "furniture",
    condition: "good",
    images: [
      "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&q=80",
      "https://images.unsplash.com/photo-1567538096621-38d2284b23ff?w=600&q=80",
    ],
    location: "Differdange",
    createdAt: new Date(Date.now() - 10800000).toISOString(),
    updatedAt: new Date(Date.now() - 10800000).toISOString(),
    active: true,
  },
  {
    id: "seed_4",
    sellerId: "user_seed_4",
    sellerName: "Luca B.",
    sellerVerified: false,
    title: "Trek Domane Road Bike – 54cm",
    description:
      "Trek Domane AL 2 road bike, 54cm frame. Excellent condition, serviced 3 months ago. Perfect for Luxembourg roads. Includes helmet.",
    price: 650,
    category: "sports",
    condition: "like_new",
    images: [
      "https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=600&q=80",
      "https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=600&q=80",
    ],
    location: "Diekirch",
    createdAt: new Date(Date.now() - 14400000).toISOString(),
    updatedAt: new Date(Date.now() - 14400000).toISOString(),
    active: true,
  },
  {
    id: "seed_5",
    sellerId: "user_seed_5",
    sellerName: "Emma W.",
    sellerVerified: true,
    title: "PlayStation 5 + 3 Games",
    description:
      "PS5 disc edition with DualSense controller. Comes with FIFA 24, Spider-Man 2, and God of War Ragnarök. Like new, rarely used.",
    price: 420,
    category: "electronics",
    condition: "good",
    images: [
      "https://images.unsplash.com/photo-1607853202273-797f1c22a38e?w=600&q=80",
      "https://images.unsplash.com/photo-1605901309584-818e25960a8f?w=600&q=80",
    ],
    location: "Bertrange",
    createdAt: new Date(Date.now() - 18000000).toISOString(),
    updatedAt: new Date(Date.now() - 18000000).toISOString(),
    active: true,
    boosted: true,
  },
  {
    id: "seed_6",
    sellerId: "user_seed_6",
    sellerName: "Jan P.",
    sellerVerified: true,
    title: "Harry Potter Complete Box Set",
    description:
      "All 7 Harry Potter books in hardcover. Excellent condition, no writing inside. Stored carefully. A great gift or collection piece.",
    price: 45,
    category: "books",
    condition: "good",
    images: [
      "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600&q=80",
      "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=600&q=80",
    ],
    location: "Strassen",
    createdAt: new Date(Date.now() - 21600000).toISOString(),
    updatedAt: new Date(Date.now() - 21600000).toISOString(),
    active: true,
  },
  {
    id: "seed_7",
    sellerId: "user_seed_7",
    sellerName: "Chloé F.",
    sellerVerified: false,
    title: "Casio G-Shock Watch – Black",
    description:
      "Casio G-Shock DW-5600 in black. Water-resistant, shock-resistant. Barely worn, comes with original box and extra links.",
    price: 95,
    category: "jewelry",
    condition: "like_new",
    images: [
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80",
      "https://images.unsplash.com/photo-1434056886845-dac89ffe9b56?w=600&q=80",
    ],
    location: "Mamer",
    createdAt: new Date(Date.now() - 25200000).toISOString(),
    updatedAt: new Date(Date.now() - 25200000).toISOString(),
    active: true,
  },
  {
    id: "seed_8",
    sellerId: "user_seed_8",
    sellerName: "Alex G.",
    sellerVerified: true,
    title: "Fender Stratocaster Electric Guitar",
    description:
      "Fender Standard Stratocaster in sunburst. Includes gig bag, cable, and strap. Set up by a pro tech, plays beautifully.",
    price: 380,
    category: "music",
    condition: "good",
    images: [
      "https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=600&q=80",
      "https://images.unsplash.com/photo-1525201548942-d8732f6617a0?w=600&q=80",
    ],
    location: "Hesperange",
    createdAt: new Date(Date.now() - 28800000).toISOString(),
    updatedAt: new Date(Date.now() - 28800000).toISOString(),
    active: true,
  },
  {
    id: "seed_9",
    sellerId: "user_seed_9",
    sellerName: "Nina R.",
    sellerVerified: false,
    title: "Nike Air Max 270 – Size 42",
    description:
      "Nike Air Max 270 in black/white, size 42 EU. Only worn twice, in perfect condition. Comes with original box.",
    price: 65,
    category: "clothing",
    condition: "like_new",
    images: [
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80",
      "https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=600&q=80",
    ],
    location: "Walferdange",
    createdAt: new Date(Date.now() - 32400000).toISOString(),
    updatedAt: new Date(Date.now() - 32400000).toISOString(),
    active: true,
  },
  {
    id: "seed_10",
    sellerId: "user_seed_10",
    sellerName: "Peter H.",
    sellerVerified: true,
    title: "MacBook Pro 14\" M1 Pro – 16GB",
    description:
      "MacBook Pro 14-inch with M1 Pro chip, 16GB RAM, 512GB SSD. Space grey. Minimal use, AppleCare until 2025. Original box included.",
    price: 1450,
    category: "electronics",
    condition: "like_new",
    images: [
      "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600&q=80",
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&q=80",
    ],
    location: "Luxembourg City",
    createdAt: new Date(Date.now() - 36000000).toISOString(),
    updatedAt: new Date(Date.now() - 36000000).toISOString(),
    active: true,
    boosted: true,
  },
  {
    id: "seed_11",
    sellerId: "user_seed_11",
    sellerName: "Laura S.",
    sellerVerified: false,
    title: "Baby Stroller – Bugaboo Fox 3",
    description:
      "Bugaboo Fox 3 stroller in forest green. Excellent condition, used for 8 months. Includes rain cover and sun canopy.",
    price: 550,
    category: "baby_kids",
    condition: "good",
    images: [
      "https://images.unsplash.com/photo-1519689373023-dd07c7988603?w=600&q=80",
      "https://images.unsplash.com/photo-1591454377390-9d29da3b5e28?w=600&q=80",
    ],
    location: "Bettembourg",
    createdAt: new Date(Date.now() - 43200000).toISOString(),
    updatedAt: new Date(Date.now() - 43200000).toISOString(),
    active: true,
  },
  {
    id: "seed_12",
    sellerId: "user_seed_12",
    sellerName: "Marco V.",
    sellerVerified: true,
    title: "Wooden Dining Table – 6 Persons",
    description:
      "Solid oak dining table for 6. 180×90cm. Minimal wear, very sturdy. Pickup only from Dudelange. Table only, chairs not included.",
    price: 280,
    category: "furniture",
    condition: "good",
    images: [
      "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&q=80",
      "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&q=80",
    ],
    location: "Dudelange",
    createdAt: new Date(Date.now() - 50400000).toISOString(),
    updatedAt: new Date(Date.now() - 50400000).toISOString(),
    active: true,
  },
  {
    id: "seed_13",
    sellerId: "user_seed_13",
    sellerName: "Isabelle T.",
    sellerVerified: false,
    title: "Oil Painting – Luxembourg Cityscape",
    description:
      "Original oil painting of Luxembourg City by local artist. 60×80cm, framed. A beautiful piece for any living room.",
    price: 195,
    category: "art",
    condition: "new",
    images: [
      "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=600&q=80",
      "https://images.unsplash.com/photo-1578926375605-eaf7559b1458?w=600&q=80",
    ],
    location: "Echternach",
    createdAt: new Date(Date.now() - 57600000).toISOString(),
    updatedAt: new Date(Date.now() - 57600000).toISOString(),
    active: true,
  },
  {
    id: "seed_14",
    sellerId: "user_seed_14",
    sellerName: "Kevin M.",
    sellerVerified: false,
    title: "Garden Set – Table + 4 Chairs",
    description:
      "Rattan garden furniture set. Table 100×60cm with 4 chairs. Some minor weathering but structurally solid. Ready for summer.",
    price: 120,
    category: "garden",
    condition: "fair",
    images: [
      "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=600&q=80",
      "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80",
    ],
    location: "Kayl",
    createdAt: new Date(Date.now() - 64800000).toISOString(),
    updatedAt: new Date(Date.now() - 64800000).toISOString(),
    active: true,
  },
  {
    id: "seed_15",
    sellerId: "user_seed_15",
    sellerName: "Diane N.",
    sellerVerified: true,
    title: "Canon EOS R6 Camera Body",
    description:
      "Canon EOS R6 mirrorless camera body only. ~12,000 shutter actuations. Includes original box, battery, and charger. Perfect for photography enthusiasts.",
    price: 1100,
    category: "electronics",
    condition: "like_new",
    images: [
      "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=600&q=80",
      "https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=600&q=80",
    ],
    location: "Ettelbruck",
    createdAt: new Date(Date.now() - 72000000).toISOString(),
    updatedAt: new Date(Date.now() - 72000000).toISOString(),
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
      value={{ listings, myListings, addListing, updateListing, deleteListing, getListing, searchListings, refreshListings }}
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
