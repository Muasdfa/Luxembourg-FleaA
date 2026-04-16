import { Router } from "express";
import { db, usersTable, listingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

// ── In-memory OTP store ────────────────────────────────────────────────────
// Keyed by normalised phone number. Expires after 10 minutes.
type OtpEntry = { code: string; expiresAt: number };
const otpStore = new Map<string, OtpEntry>();

function generateOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function normalisePhone(raw: string): string {
  return raw.replace(/\s+/g, "").replace(/[^+\d]/g, "");
}

async function trySendSms(to: string, code: string): Promise<{ ok: boolean; error?: string }> {
  const sid   = process.env["TWILIO_ACCOUNT_SID"];
  const token = process.env["TWILIO_AUTH_TOKEN"];
  const from  = process.env["TWILIO_PHONE_NUMBER"];
  if (!sid || !token || !from) {
    console.warn("[OTP] Twilio credentials missing – running in dev mode");
    return { ok: false, error: "credentials_missing" };
  }

  try {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`;
    const body = new URLSearchParams({
      To:   to,
      From: from,
      Body: `Your SELLO verification code is: ${code}`,
    });
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
      },
      body: body.toString(),
    });
    const data = await res.json() as any;
    if (!res.ok) {
      console.error("[OTP] Twilio error:", JSON.stringify(data));
      return { ok: false, error: data?.message ?? `HTTP ${res.status}` };
    }
    console.log("[OTP] SMS sent to", to, "– SID:", data?.sid);
    return { ok: true };
  } catch (err: any) {
    console.error("[OTP] Twilio fetch exception:", err?.message);
    return { ok: false, error: err?.message };
  }
}

// POST /api/auth/send-otp
router.post("/auth/send-otp", async (req, res) => {
  const { phone } = req.body;
  if (!phone) return res.status(400).json({ error: "phone required" });

  const normalised = normalisePhone(phone);
  const code = generateOtp();
  otpStore.set(normalised, { code, expiresAt: Date.now() + 10 * 60 * 1000 });

  const result = await trySendSms(normalised, code);

  if (!result.ok) {
    // If Twilio returned a real error (not just missing credentials), surface it
    if (result.error && result.error !== "credentials_missing") {
      return res.status(500).json({ error: `SMS failed: ${result.error}` });
    }
    // credentials_missing = dev mode: return the code in the response
    return res.json({ sent: false, devCode: code });
  }

  return res.json({ sent: true });
});

// POST /api/auth/verify-otp
router.post("/auth/verify-otp", (req, res) => {
  const { phone, code } = req.body;
  if (!phone || !code) return res.status(400).json({ error: "phone and code required" });

  const normalised = normalisePhone(phone);
  const entry = otpStore.get(normalised);

  if (!entry) return res.status(400).json({ error: "No code found for this number. Please request a new one." });
  if (Date.now() > entry.expiresAt) {
    otpStore.delete(normalised);
    return res.status(400).json({ error: "Code expired. Please request a new one." });
  }
  if (entry.code !== code.trim()) return res.status(400).json({ error: "Incorrect code. Please try again." });

  otpStore.delete(normalised);
  return res.json({ verified: true });
});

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
