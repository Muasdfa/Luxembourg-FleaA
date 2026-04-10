import { Router } from "express";
import { getUncachableStripeClient, getStripePublishableKey, BOOST_PRICES, type BoostKey } from "../stripeClient";
import { db, listingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

const BASE_URL = `https://${process.env.REPLIT_DEV_DOMAIN ?? process.env.EXPO_PUBLIC_DOMAIN ?? "localhost"}`;

// GET /api/stripe/config — return publishable key
router.get("/stripe/config", async (_req, res) => {
  try {
    const publishableKey = await getStripePublishableKey();
    return res.json({ publishableKey });
  } catch (err) {
    return res.status(500).json({ error: "Stripe not configured" });
  }
});

// POST /api/stripe/boost-checkout — create a Stripe Checkout session
router.post("/stripe/boost-checkout", async (req, res) => {
  const { listingId, priceKey, userId } = req.body as {
    listingId: string;
    priceKey: BoostKey;
    userId: string;
  };

  if (!listingId || !priceKey || !userId) {
    return res.status(400).json({ error: "Missing listingId, priceKey, or userId" });
  }

  const plan = BOOST_PRICES[priceKey];
  if (!plan) {
    return res.status(400).json({ error: "Invalid priceKey" });
  }

  try {
    const stripe = await getUncachableStripeClient();
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "eur",
            product_data: {
              name: plan.label,
              description: `Boost your listing for ${plan.days} days on SELLO Luxembourg`,
              images: ["https://images.unsplash.com/photo-1611532736597-de2d4265fba3?w=400&q=80"],
            },
            unit_amount: plan.amount,
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${BASE_URL}/sello/boost-success?listingId=${listingId}&priceKey=${priceKey}&userId=${userId}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${BASE_URL}/sello/listing/${listingId}`,
      metadata: { listingId, priceKey, userId, days: String(plan.days) },
    });

    return res.json({ url: session.url });
  } catch (err: any) {
    console.error("Stripe checkout error", err);
    return res.status(500).json({ error: err.message ?? "Stripe error" });
  }
});

// POST /api/stripe/webhook — handle Stripe webhooks
router.post("/stripe/webhook", async (req, res) => {
  // req.body is raw buffer here (registered before express.json)
  try {
    const stripe = await getUncachableStripeClient();
    const sig = req.headers["stripe-signature"];
    let event: any;

    if (process.env.STRIPE_WEBHOOK_SECRET && sig) {
      try {
        event = stripe.webhooks.constructEvent(req.body, sig as string, process.env.STRIPE_WEBHOOK_SECRET);
      } catch {
        return res.status(400).send("Webhook signature verification failed");
      }
    } else {
      event = req.body;
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as any;
      const { listingId, days } = session.metadata ?? {};
      if (listingId && days) {
        const boostedUntil = new Date(Date.now() + Number(days) * 24 * 60 * 60 * 1000);
        await db
          .update(listingsTable)
          .set({ boosted: true, boostedUntil, updatedAt: new Date() })
          .where(eq(listingsTable.id, listingId));
      }
    }

    return res.json({ received: true });
  } catch (err) {
    console.error("Webhook error", err);
    return res.status(500).json({ error: "Webhook failed" });
  }
});

export default router;
