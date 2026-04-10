import { Router } from "express";
import { db, listingsTable, usersTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";

const router = Router();

// GET /api/listings — all active listings (seed + user-created)
router.get("/listings", async (req, res) => {
  try {
    const rows = await db.select().from(listingsTable)
      .where(eq(listingsTable.active, true))
      .orderBy(desc(listingsTable.boosted), desc(listingsTable.createdAt));
    const listings = rows.map(dbToListing);
    return res.json({ listings });
  } catch (err) {
    console.error("get listings error", err);
    return res.status(500).json({ error: "Server error" });
  }
});

// GET /api/listings/user/:userId — listings by a specific user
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
      active: body.active ?? true,
      details: body.details ?? {},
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

// DELETE /api/listings/:id — delete listing
router.delete("/listings/:id", async (req, res) => {
  try {
    await db.delete(listingsTable).where(eq(listingsTable.id, req.params.id));
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: "Server error" });
  }
});

// PATCH /api/listings/:id/boost — mark listing as boosted (called after successful Stripe payment)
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
    active: row.active,
    boosted: row.boosted,
    likes: row.likes,
    views: row.views,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : row.updatedAt,
    details: row.details && typeof row.details === "object" && !Array.isArray(row.details) ? row.details : undefined,
  };
}

export default router;
