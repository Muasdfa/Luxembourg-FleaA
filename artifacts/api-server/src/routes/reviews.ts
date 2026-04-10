import { Router } from "express";
import { db, reviewsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router = Router();

// GET /api/reviews/:sellerId — all reviews for a seller
router.get("/reviews/:sellerId", async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(reviewsTable)
      .where(eq(reviewsTable.sellerId, req.params.sellerId))
      .orderBy(reviewsTable.createdAt);
    return res.json({ reviews: rows });
  } catch (e: any) {
    return res.status(500).json({ error: e.message });
  }
});

// POST /api/reviews — submit a review (one per reviewer per seller)
router.post("/reviews", async (req, res) => {
  const { id, sellerId, reviewerId, reviewerName, rating, comment } = req.body;
  if (!id || !sellerId || !reviewerId || !reviewerName || !rating) {
    return res.status(400).json({ error: "Missing required fields" });
  }
  if (rating < 1 || rating > 5) {
    return res.status(400).json({ error: "Rating must be 1-5" });
  }
  if (sellerId === reviewerId) {
    return res.status(400).json({ error: "Cannot review yourself" });
  }
  try {
    // Prevent duplicate reviews from same reviewer
    const existing = await db
      .select({ id: reviewsTable.id })
      .from(reviewsTable)
      .where(and(eq(reviewsTable.sellerId, sellerId), eq(reviewsTable.reviewerId, reviewerId)))
      .limit(1);
    if (existing.length > 0) {
      return res.status(409).json({ error: "Already reviewed" });
    }
    const [created] = await db.insert(reviewsTable).values({
      id,
      sellerId,
      reviewerId,
      reviewerName,
      rating,
      comment: comment ?? "",
    }).returning();
    return res.status(201).json({ review: created });
  } catch (e: any) {
    return res.status(500).json({ error: e.message });
  }
});

export default router;
