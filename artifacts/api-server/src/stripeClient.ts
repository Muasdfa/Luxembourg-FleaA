// Stripe integration via Replit connector
import Stripe from "stripe";

async function getCredentials() {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY
    ? "repl " + process.env.REPL_IDENTITY
    : process.env.WEB_REPL_RENEWAL
      ? "depl " + process.env.WEB_REPL_RENEWAL
      : null;

  if (!xReplitToken) throw new Error("X-Replit-Token not found");

  const isProduction = process.env.REPLIT_DEPLOYMENT === "1";
  const targetEnvironment = isProduction ? "production" : "development";

  const url = new URL(`https://${hostname}/api/v2/connection`);
  url.searchParams.set("include_secrets", "true");
  url.searchParams.set("connector_names", "stripe");
  url.searchParams.set("environment", targetEnvironment);

  const response = await fetch(url.toString(), {
    headers: { Accept: "application/json", "X-Replit-Token": xReplitToken },
  });
  const data = await response.json();
  const conn = data.items?.[0];
  if (!conn?.settings?.secret) {
    throw new Error(`Stripe ${targetEnvironment} connection not found`);
  }
  return { secretKey: conn.settings.secret as string, publishableKey: conn.settings.publishable as string };
}

// WARNING: Never cache this client — always call fresh
export async function getUncachableStripeClient(): Promise<Stripe> {
  const { secretKey } = await getCredentials();
  return new Stripe(secretKey, { apiVersion: "2025-08-27.basil" as any });
}

export async function getStripePublishableKey(): Promise<string> {
  const { publishableKey } = await getCredentials();
  return publishableKey;
}

export const BOOST_PRICES = {
  basic:    { amount: 299, days: 7,  label: "Basic Boost – 7 days"   },
  standard: { amount: 499, days: 14, label: "Standard Boost – 14 days" },
  premium:  { amount: 799, days: 30, label: "Premium Boost – 30 days"  },
} as const;

export type BoostKey = keyof typeof BOOST_PRICES;
