import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("STRIPE_SECRET_KEY is required");
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-06-30.basil" as any,
});

export const BOOST_PRICES = {
  basic: { amount: 299, days: 7, label: "Basic Boost – 7 days" },
  standard: { amount: 499, days: 14, label: "Standard Boost – 14 days" },
  premium: { amount: 799, days: 30, label: "Premium Boost – 30 days" },
} as const;

export type BoostKey = keyof typeof BOOST_PRICES;
