import { Router } from "express";
import { db, usersTable, listingsTable } from "@workspace/db";
import { eq, ne, and } from "drizzle-orm";

const router = Router();

// ── Verification routes ──────────────────────────────────────────────────────

router.get("/admin/verifications", async (req, res) => {
  try {
    const users = await db.select({
      id: usersTable.id,
      name: usersTable.name,
      email: usersTable.email,
      phone: usersTable.phone,
      city: usersTable.city,
      verificationStatus: usersTable.verificationStatus,
      verificationIdImage: usersTable.verificationIdImage,
      verificationSelfieImage: usersTable.verificationSelfieImage,
      createdAt: usersTable.createdAt,
    }).from(usersTable).where(ne(usersTable.verificationStatus, "none"));
    return res.json({ users });
  } catch (err) {
    console.error("admin verifications error", err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.patch("/admin/verifications/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const { status } = req.body;
    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ error: "status must be approved or rejected" });
    }
    const [updated] = await db.update(usersTable).set({ verificationStatus: status }).where(eq(usersTable.id, userId)).returning({
      id: usersTable.id,
      verificationStatus: usersTable.verificationStatus,
    });
    if (!updated) return res.status(404).json({ error: "User not found" });
    return res.json({ user: updated });
  } catch (err) {
    console.error("admin decision error", err);
    return res.status(500).json({ error: "Server error" });
  }
});

router.delete("/admin/verifications/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const [updated] = await db
      .update(usersTable)
      .set({
        verificationStatus: "none",
        verificationIdImage: null,
        verificationSelfieImage: null,
      })
      .where(eq(usersTable.id, userId))
      .returning({ id: usersTable.id });
    if (!updated) return res.status(404).json({ error: "User not found" });
    return res.json({ ok: true });
  } catch (err) {
    console.error("admin delete verification error", err);
    return res.status(500).json({ error: "Server error" });
  }
});

// ── Scam flag routes ─────────────────────────────────────────────────────────

// GET /api/admin/scam-flags — all flagged listings with seller info
router.get("/admin/scam-flags", async (req, res) => {
  try {
    const listings = await db.select().from(listingsTable)
      .where(eq(listingsTable.scamFlag, true));

    // Fetch seller info for each unique seller
    const sellerIds = [...new Set(listings.map((l) => l.sellerId))];
    const sellers = sellerIds.length > 0
      ? await db.select({
          id: usersTable.id,
          name: usersTable.name,
          email: usersTable.email,
          phone: usersTable.phone,
          city: usersTable.city,
          banned: usersTable.banned,
          createdAt: usersTable.createdAt,
        }).from(usersTable).where(
          sellerIds.length === 1
            ? eq(usersTable.id, sellerIds[0])
            : eq(usersTable.id, sellerIds[0]) // fallback — loop below handles rest
        )
      : [];

    // Build seller map (simple approach for any count)
    const sellerMap: Record<string, any> = {};
    for (const sid of sellerIds) {
      const [s] = await db.select({
        id: usersTable.id,
        name: usersTable.name,
        email: usersTable.email,
        phone: usersTable.phone,
        city: usersTable.city,
        banned: usersTable.banned,
        createdAt: usersTable.createdAt,
      }).from(usersTable).where(eq(usersTable.id, sid));
      if (s) sellerMap[sid] = s;
    }

    const result = listings.map((l) => ({
      id: l.id,
      title: l.title,
      description: l.description,
      price: l.price,
      images: Array.isArray(l.images) ? l.images : [],
      scamReason: l.scamReason,
      createdAt: l.createdAt instanceof Date ? l.createdAt.toISOString() : l.createdAt,
      seller: sellerMap[l.sellerId] ?? null,
    }));

    return res.json({ flags: result });
  } catch (err) {
    console.error("scam flags error", err);
    return res.status(500).json({ error: "Server error" });
  }
});

// PATCH /api/admin/scam-flags/:listingId/dismiss — clear the flag
router.patch("/admin/scam-flags/:listingId/dismiss", async (req, res) => {
  try {
    await db.update(listingsTable)
      .set({ scamFlag: false, scamReason: null })
      .where(eq(listingsTable.id, req.params.listingId));
    return res.json({ ok: true });
  } catch (err) {
    console.error("dismiss flag error", err);
    return res.status(500).json({ error: "Server error" });
  }
});

// POST /api/admin/ban-user/:userId — ban user + deactivate all their listings
router.post("/admin/ban-user/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    await db.update(usersTable).set({ banned: true }).where(eq(usersTable.id, userId));
    await db.update(listingsTable)
      .set({ active: false, status: "sold" })
      .where(eq(listingsTable.sellerId, userId));
    return res.json({ ok: true });
  } catch (err) {
    console.error("ban user error", err);
    return res.status(500).json({ error: "Server error" });
  }
});

// POST /api/admin/unban-user/:userId
router.post("/admin/unban-user/:userId", async (req, res) => {
  try {
    await db.update(usersTable).set({ banned: false }).where(eq(usersTable.id, req.params.userId));
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: "Server error" });
  }
});

export default router;
