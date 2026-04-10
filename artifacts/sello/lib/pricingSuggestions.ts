import { Listing, Category } from "@/context/ListingsContext";

export type PriceSuggestion = {
  label: string;
  sublabel: string;
  price: number;
  emoji: string;
  color: string;
};

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

export function getPriceSuggestions(
  category: Category,
  listings: Listing[],
  currentPrice?: number
): PriceSuggestion[] | null {
  const prices = listings
    .filter((l) => l.category === category && l.active && l.price > 0)
    .map((l) => l.price)
    .sort((a, b) => a - b);

  if (prices.length < 3) return null;

  const fast    = Math.round(percentile(prices, 20));
  const balanced = Math.round(percentile(prices, 50));
  const max      = Math.round(percentile(prices, 80));

  return [
    {
      label: "Sell Fast",
      sublabel: `${prices.length} similar listings — undercut the market`,
      price: fast,
      emoji: "⚡",
      color: "#EF4444",
    },
    {
      label: "Balanced",
      sublabel: "Fair market price — most buyers pay this",
      price: balanced,
      emoji: "⚖️",
      color: "#5BC984",
    },
    {
      label: "Max Profit",
      sublabel: "Top 20% of sellers — takes longer to sell",
      price: max,
      emoji: "💰",
      color: "#F59E0B",
    },
  ];
}

export type DealScore = {
  label: string;
  color: string;
  emoji: string;
  bg: string;
};

export function getDealScore(price: number, category: Category, listings: Listing[]): DealScore | null {
  const prices = listings
    .filter((l) => l.category === category && l.active && l.price > 0)
    .map((l) => l.price)
    .sort((a, b) => a - b);
  if (prices.length < 4) return null;
  const p35 = percentile(prices, 35);
  const p65 = percentile(prices, 65);
  if (price <= p35) return { label: "Great Deal", color: "#10B981", bg: "#10B98120", emoji: "🟢" };
  if (price <= p65) return { label: "Fair Price", color: "#F59E0B", bg: "#F59E0B20", emoji: "🟡" };
  return { label: "Overpriced", color: "#EF4444", bg: "#EF444420", emoji: "🔴" };
}

export function isSuspiciousPrice(price: number, category: Category, listings: Listing[]): boolean {
  const prices = listings
    .filter((l) => l.category === category && l.active && l.price > 0)
    .map((l) => l.price);
  if (prices.length < 4) return false;
  const avg = prices.reduce((a, b) => a + b, 0) / prices.length;
  return price > 0 && price < avg * 0.25;
}
