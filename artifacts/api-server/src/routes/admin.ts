import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq, ne } from "drizzle-orm";

const router = Router();

// GET /api/admin/verifications — list all users with non-none verification status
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

// PATCH /api/admin/verifications/:userId — approve or reject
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

// DELETE /api/admin/verifications/:userId — wipe the verification request entirely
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

export default router;
