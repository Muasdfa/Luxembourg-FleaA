import { Router } from "express";
import { db, listingsTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";

const router = Router();

// ── Scam detection ───────────────────────────────────────────────────────────
const SCAM_PATTERNS: { pattern: RegExp; reason: string }[] = [
  { pattern: /\bonly\s+(per|via|by|through)\s+dhl\b/i, reason: "DHL-only shipping scam" },
  { pattern: /\bonly\s+dhl\b/i, reason: "DHL-only shipping scam" },
  { pattern: /\bsend\s+(via|by|per)\s+dhl\b/i, reason: "DHL-only shipping scam" },
  { pattern: /\bdhl\s+protected\b/i, reason: "Fake DHL protection claim" },
  { pattern: /\bonly\s+(via|per|by|through)\s+paypal\b/i, reason: "PayPal-only payment scam" },
  { pattern: /\bpaypal\s+friends\s+and\s+family\b/i, reason: "PayPal F&F scam" },
  { pattern: /\bpaypal\s+f\s*[&+]\s*f\b/i, reason: "PayPal F&F scam" },
  { pattern: /\bwestern\s+union\b/i, reason: "Western Union payment request" },
  { pattern: /\bwire\s+transfer\s+only\b/i, reason: "Wire-transfer-only scam" },
  { pattern: /\bno\s+local\s+(pickup|collection)\b/i, reason: "No local pickup — shipping-only scam" },
  { pattern: /\bshipping\s+only\b/i, reason: "Shipping-only listing" },
  { pattern: /\bcontact\s+me\s+(on|via|at)\s+whatsapp\b/i, reason: "Off-platform WhatsApp redirect" },
  { pattern: /\btext\s+me\s+on\s+whatsapp\b/i, reason: "Off-platform WhatsApp redirect" },
  { pattern: /\bebay\s+buyer\s+protection\b/i, reason: "Fake eBay buyer protection claim" },
  { pattern: /\bescrow\s+service\b/i, reason: "Escrow scam" },
  { pattern: /\bi\s+will\s+ship\s+(it\s+)?anywhere\b/i, reason: "Suspicious shipping offer" },
  { pattern: /\bcrypto(currency)?\s+only\b/i, reason: "Crypto-only payment" },
  { pattern: /\bbitcoin\s+only\b/i, reason: "Crypto-only payment" },
];

function detectScam(text: string): { flagged: boolean; reason: string | null } {
  for (const { pattern, reason } of SCAM_PATTERNS) {
    if (pattern.test(text)) return { flagged: true, reason };
  }
  return { flagged: false, reason: null };
}

// GET /api/listings — all active listings
router.get("/listings", async (req, res) => {
  try {
    const rows = await db.select().from(listingsTable)
      .where(eq(listingsTable.active, true))
      .orderBy(desc(listingsTable.boosted), desc(listingsTable.createdAt));
    return res.json({ listings: rows.map(dbToListing) });
  } catch (err) {
    console.error("get listings error", err);
    return res.status(500).json({ error: "Server error" });
  }
});

// GET /api/listings/user/:userId — listings by a specific user (all statuses)
router.get("/listings/user/:userId", async (req, res) => {
  try {
    const rows = await db.select().from(listingsTable)
      .where(eq(listingsTable.sellerId, req.params.userId))
      .orderBy(desc(listingsTable.createdAt));
    return res.json({ listings: rows.map(dbToListing) });
  } catch (err) {
    return res.status(500).json({ error: "Server error" });
  }
});

// POST /api/listings — create listing
router.post("/listings", async (req, res) => {
  try {
    const body = req.body;
    const scam = detectScam(`${body.title ?? ""} ${body.description ?? ""}`);
    const [row] = await db.insert(listingsTable).values({
      id: body.id,
      sellerId: body.sellerId,
      sellerName: body.sellerName,
      sellerVerified: body.sellerVerified ?? false,
      sellerAvatar: body.sellerAvatar ?? null,
      title: body.title,
      description: body.description ?? "",
      price: Math.round(Number(body.price)),
      category: body.category,
      condition: body.condition,
      images: body.images ?? [],
      location: body.location ?? "Luxembourg City",
      status: body.status ?? "active",
      active: body.active ?? true,
      autoRepost: body.autoRepost ?? false,
      autoRepostDays: body.autoRepostDays ?? 7,
      details: body.details ?? {},
      scamFlag: scam.flagged,
      scamReason: scam.reason,
    }).returning();
    return res.status(201).json({ listing: dbToListing(row) });
  } catch (err) {
    console.error("create listing error", err);
    return res.status(500).json({ error: "Server error" });
  }
});

// PATCH /api/listings/:id — update listing
router.patch("/listings/:id", async (req, res) => {
  try {
    const { id, createdAt, sellerId, ...updates } = req.body;
    if (updates.title !== undefined || updates.description !== undefined) {
      const existing = await db.select({ title: listingsTable.title, description: listingsTable.description })
        .from(listingsTable).where(eq(listingsTable.id, req.params.id));
      const title = updates.title ?? existing[0]?.title ?? "";
      const description = updates.description ?? existing[0]?.description ?? "";
      const scam = detectScam(`${title} ${description}`);
      if (scam.flagged) {
        updates.scamFlag = true;
        updates.scamReason = scam.reason;
      }
    }
    const [row] = await db.update(listingsTable)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(listingsTable.id, req.params.id))
      .returning();
    if (!row) return res.status(404).json({ error: "Not found" });
    return res.json({ listing: dbToListing(row) });
  } catch (err) {
    return res.status(500).json({ error: "Server error" });
  }
});

// DELETE /api/listings/:id
router.delete("/listings/:id", async (req, res) => {
  try {
    await db.delete(listingsTable).where(eq(listingsTable.id, req.params.id));
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: "Server error" });
  }
});

// PATCH /api/listings/:id/boost
router.patch("/listings/:id/boost", async (req, res) => {
  try {
    const { days = 7 } = req.body;
    const boostedUntil = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    const [row] = await db.update(listingsTable)
      .set({ boosted: true, boostedUntil, updatedAt: new Date() })
      .where(eq(listingsTable.id, req.params.id))
      .returning();
    if (!row) return res.status(404).json({ error: "Not found" });
    return res.json({ listing: dbToListing(row) });
  } catch (err) {
    return res.status(500).json({ error: "Server error" });
  }
});

// PATCH /api/listings/:id/status — update status (active/reserved/sold)
router.patch("/listings/:id/status", async (req, res) => {
  try {
    const { status } = req.body;
    if (!["active", "reserved", "sold"].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }
    const active = status === "active";
    const [row] = await db.update(listingsTable)
      .set({ status, active, updatedAt: new Date() })
      .where(eq(listingsTable.id, req.params.id))
      .returning();
    if (!row) return res.status(404).json({ error: "Not found" });
    return res.json({ listing: dbToListing(row) });
  } catch (err) {
    return res.status(500).json({ error: "Server error" });
  }
});

// POST /api/listings/:id/clone — duplicate a listing for same seller
router.post("/listings/:id/clone", async (req, res) => {
  try {
    const { sellerId } = req.body;
    const [original] = await db.select().from(listingsTable)
      .where(and(eq(listingsTable.id, req.params.id), eq(listingsTable.sellerId, sellerId)));
    if (!original) return res.status(404).json({ error: "Not found" });
    const newId = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const [row] = await db.insert(listingsTable).values({
      ...original,
      id: newId,
      title: `${original.title} (copy)`,
      status: "active",
      active: true,
      boosted: false,
      boostedUntil: null,
      likes: 0,
      views: 0,
      chatsCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();
    return res.status(201).json({ listing: dbToListing(row) });
  } catch (err) {
    console.error("clone listing error", err);
    return res.status(500).json({ error: "Server error" });
  }
});

// PATCH /api/listings/:id/repost — bump updatedAt to top of feed
router.patch("/listings/:id/repost", async (req, res) => {
  try {
    const [row] = await db.update(listingsTable)
      .set({ createdAt: new Date(), updatedAt: new Date(), active: true, status: "active" })
      .where(eq(listingsTable.id, req.params.id))
      .returning();
    if (!row) return res.status(404).json({ error: "Not found" });
    return res.json({ listing: dbToListing(row) });
  } catch (err) {
    return res.status(500).json({ error: "Server error" });
  }
});

// PATCH /api/listings/:id/increment-chats — called when a chat is started
router.patch("/listings/:id/increment-chats", async (req, res) => {
  try {
    await db.execute(
      `UPDATE sello_listings SET chats_count = chats_count + 1 WHERE id = '${req.params.id.replace(/'/g, "''")}'`
    );
    return res.json({ ok: true });
  } catch (err) {
    return res.json({ ok: true }); // non-critical
  }
});

function dbToListing(row: any) {
  return {
    id: row.id,
    sellerId: row.sellerId,
    sellerName: row.sellerName,
    sellerVerified: row.sellerVerified,
    sellerAvatar: row.sellerAvatar ?? null,
    title: row.title,
    description: row.description,
    price: row.price,
    category: row.category,
    condition: row.condition,
    images: Array.isArray(row.images) ? row.images : [],
    location: row.location,
    status: row.status ?? "active",
    active: row.active,
    boosted: row.boosted,
    likes: row.likes,
    views: row.views,
    chatsCount: row.chatsCount ?? 0,
    autoRepost: row.autoRepost ?? false,
    autoRepostDays: row.autoRepostDays ?? 7,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : row.updatedAt,
    details: row.details && typeof row.details === "object" && !Array.isArray(row.details) ? row.details : undefined,
    scamFlag: row.scamFlag ?? false,
    scamReason: row.scamReason ?? null,
  };
}

export default router;
