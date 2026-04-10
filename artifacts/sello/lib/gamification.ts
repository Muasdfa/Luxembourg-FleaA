export type Level = {
  name: string;
  emoji: string;
  minXp: number;
  color: string;
};

export const LEVELS: Level[] = [
  { name: "Newbie",  emoji: "🌱", minXp: 0,    color: "#6B7280" },
  { name: "Member",  emoji: "⭐", minXp: 100,  color: "#3B82F6" },
  { name: "Trusted", emoji: "🔵", minXp: 300,  color: "#06B6D4" },
  { name: "Expert",  emoji: "🟢", minXp: 700,  color: "#10B981" },
  { name: "Legend",  emoji: "👑", minXp: 1500, color: "#F59E0B" },
];

export const XP_REWARDS = {
  LIST_ITEM:      50,
  RECEIVE_REVIEW: 20,
  OFFER_ACCEPTED: 30,
  SELL_ITEM:      100,
  DAILY_LOGIN:    5,
};

export function getLevel(xp: number): Level {
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (xp >= LEVELS[i].minXp) return LEVELS[i];
  }
  return LEVELS[0];
}

export function getNextLevel(xp: number): Level | null {
  const cur = getLevel(xp);
  const idx = LEVELS.findIndex((l) => l.name === cur.name);
  return idx < LEVELS.length - 1 ? LEVELS[idx + 1] : null;
}

export function xpProgress(xp: number): number {
  const cur = getLevel(xp);
  const next = getNextLevel(xp);
  if (!next) return 1;
  return (xp - cur.minXp) / (next.minXp - cur.minXp);
}

export type TrustBadge = {
  label: string;
  emoji: string;
  color: string;
  minScore: number;
};

export const TRUST_BADGES: TrustBadge[] = [
  { label: "Trusted Seller", emoji: "✅", color: "#10B981", minScore: 30 },
  { label: "Top Trader",     emoji: "🔥", color: "#3B82F6", minScore: 60 },
  { label: "Elite Seller",   emoji: "👑", color: "#F59E0B", minScore: 80 },
];

export type ReviewSummary = { rating: number }[];

export function calcTrustScore(opts: {
  verified: boolean;
  reviews: ReviewSummary;
  listingCount: number;
  xp: number;
}): number {
  let score = 20; // base
  if (opts.verified) score += 25;
  if (opts.reviews.length > 0) {
    const avg = opts.reviews.reduce((s, r) => s + r.rating, 0) / opts.reviews.length;
    score += Math.min(Math.round(avg * opts.reviews.length * 1.5), 35);
  }
  score += Math.min(opts.listingCount * 2, 10);
  score += Math.min(Math.floor(opts.xp / 50), 10);
  return Math.min(score, 100);
}

export function getTrustBadge(score: number): TrustBadge | null {
  for (let i = TRUST_BADGES.length - 1; i >= 0; i--) {
    if (score >= TRUST_BADGES[i].minScore) return TRUST_BADGES[i];
  }
  return null;
}
