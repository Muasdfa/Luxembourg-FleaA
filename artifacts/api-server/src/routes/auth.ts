import { Router } from "express";
import { db, usersTable, listingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

// POST /api/auth/register
router.post("/auth/register", async (req, res) => {
  try {
    const { id, name, email, password, phone, city, avatar } = req.body;
    if (!id || !name || !email || !password) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    const existing = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase())).limit(1);
    if (existing.length > 0) {
      return res.status(409).json({ error: "Email already registered" });
    }
    const [user] = await db.insert(usersTable).values({
      id,
      name,
      email: email.toLowerCase(),
      password,
      phone: phone ?? "",
      city: city ?? "Luxembourg City",
      avatar: avatar ?? null,
      verificationStatus: "none",
      isAdmin: false,
    }).returning();
    const { password: _pw, ...safeUser } = user;
    return res.status(201).json({ user: safeUser });
  } catch (err) {
    console.error("register error", err);
    return res.status(500).json({ error: "Server error" });
  }
});

// POST /api/auth/login
router.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Missing credentials" });
    }
    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase())).limit(1);
    if (!user || user.password !== password) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const { password: _pw, ...safeUser } = user;
    return res.json({ user: safeUser });
  } catch (err) {
    console.error("login error", err);
    return res.status(500).json({ error: "Server error" });
  }
});

// PATCH /api/auth/profile
router.patch("/auth/profile", async (req, res) => {
  try {
    const { userId, ...updates } = req.body;
    if (!userId) return res.status(400).json({ error: "userId required" });
    // Strip fields that must never be overwritten via a generic profile update
    const {
      password: _pw,
      id: _id,
      email: _email,
      createdAt: _ca,
      verificationStatus: _vs,
      verificationIdImage: _vi,
      verificationSelfieImage: _vsi,
      isAdmin: _ia,
      ...safeUpdates
    } = updates;
    const [updated] = await db.update(usersTable).set(safeUpdates).where(eq(usersTable.id, userId)).returning();
    if (!updated) return res.status(404).json({ error: "User not found" });

    // If avatar changed, sync it to all the user's existing listings
    if ("avatar" in safeUpdates) {
      await db.update(listingsTable)
        .set({ sellerAvatar: safeUpdates.avatar ?? null })
        .where(eq(listingsTable.sellerId, userId));
    }

    const { password: __pw, ...safeUser } = updated;
    return res.json({ user: safeUser });
  } catch (err) {
    console.error("profile update error", err);
    return res.status(500).json({ error: "Server error" });
  }
});

// GET /api/auth/profile/:userId — fetch latest profile (used to sync admin decisions)
router.get("/auth/profile/:userId", async (req, res) => {
  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.params.userId)).limit(1);
    if (!user) return res.status(404).json({ error: "User not found" });
    const { password: _pw, ...safeUser } = user;
    return res.json({ user: safeUser });
  } catch (err) {
    return res.status(500).json({ error: "Server error" });
  }
});

// POST /api/auth/verification — submit verification images
router.post("/auth/verification", async (req, res) => {
  try {
    const { userId, verificationIdImage, verificationSelfieImage } = req.body;
    if (!userId) return res.status(400).json({ error: "userId required" });
    const [updated] = await db.update(usersTable).set({
      verificationStatus: "pending",
      verificationIdImage: verificationIdImage ?? null,
      verificationSelfieImage: verificationSelfieImage ?? null,
    }).where(eq(usersTable.id, userId)).returning();
    if (!updated) return res.status(404).json({ error: "User not found" });
    const { password: _pw, ...safeUser } = updated;
    return res.json({ user: safeUser });
  } catch (err) {
    console.error("verification error", err);
    return res.status(500).json({ error: "Server error" });
  }
});

export default router;
