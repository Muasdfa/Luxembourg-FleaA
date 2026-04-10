// Stripe client — uses your own Stripe keys from environment secrets
import Stripe from "stripe";

function getKeys() {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY;
  if (!secretKey) throw new Error("STRIPE_SECRET_KEY is not configured");
  if (!publishableKey) throw new Error("STRIPE_PUBLISHABLE_KEY is not configured");
  return { secretKey, publishableKey };
}

// WARNING: Never cache this client — always call fresh
export async function getUncachableStripeClient(): Promise<Stripe> {
  const { secretKey } = getKeys();
  return new Stripe(secretKey, { apiVersion: "2025-08-27.basil" as any });
}

export async function getStripePublishableKey(): Promise<string> {
  return getKeys().publishableKey;
}

export const BOOST_PRICES = {
  basic:    { amount: 299, days: 7,  label: "Basic Boost – 7 days"    },
  standard: { amount: 499, days: 14, label: "Standard Boost – 14 days" },
  premium:  { amount: 799, days: 30, label: "Premium Boost – 30 days"  },
} as const;

export type BoostKey = keyof typeof BOOST_PRICES;
