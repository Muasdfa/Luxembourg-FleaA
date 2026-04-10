import { Router } from "express";
import { db, conversationsTable, messagesTable } from "@workspace/db";
import { eq, or, desc } from "drizzle-orm";

const router = Router();

// GET /api/chat/conversations?userId=xxx
router.get("/chat/conversations", async (req, res) => {
  const { userId } = req.query as { userId?: string };
  if (!userId) return res.status(400).json({ error: "userId required" });
  try {
    const convs = await db
      .select()
      .from(conversationsTable)
      .where(or(eq(conversationsTable.buyerId, userId), eq(conversationsTable.sellerId, userId)))
      .orderBy(desc(conversationsTable.lastMessageAt));
    return res.json({ conversations: convs });
  } catch (e: any) {
    return res.status(500).json({ error: e.message });
  }
});

// POST /api/chat/conversations
router.post("/chat/conversations", async (req, res) => {
  const { id, listingId, listingTitle, listingPrice, buyerId, buyerName, sellerId, sellerName } = req.body;
  if (!listingId || !buyerId || !sellerId) return res.status(400).json({ error: "Missing fields" });
  try {
    // Check if already exists
    const existing = await db
      .select()
      .from(conversationsTable)
      .where(
        eq(conversationsTable.listingId, listingId)
      );
    const found = existing.find((c) => c.buyerId === buyerId && c.sellerId === sellerId);
    if (found) return res.json({ conversation: found });

    const newConv = {
      id: id ?? `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      listingId,
      listingTitle: listingTitle ?? "",
      listingPrice: listingPrice ?? 0,
      buyerId,
      buyerName: buyerName ?? "",
      sellerId,
      sellerName: sellerName ?? "",
      lastMessageAt: new Date(),
      createdAt: new Date(),
    };
    await db.insert(conversationsTable).values(newConv);
    return res.status(201).json({ conversation: newConv });
  } catch (e: any) {
    return res.status(500).json({ error: e.message });
  }
});

// GET /api/chat/conversations/:id/messages
router.get("/chat/conversations/:id/messages", async (req, res) => {
  const { id } = req.params;
  try {
    const msgs = await db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.conversationId, id))
      .orderBy(messagesTable.createdAt);
    return res.json({ messages: msgs });
  } catch (e: any) {
    return res.status(500).json({ error: e.message });
  }
});

// POST /api/chat/conversations/:id/messages
router.post("/chat/conversations/:id/messages", async (req, res) => {
  const { id } = req.params;
  const { senderId, senderName, text, type, offerAmount, imageUrl } = req.body;
  if (!senderId || (!text && !imageUrl)) return res.status(400).json({ error: "Missing fields" });
  try {
    const msg = {
      id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      conversationId: id,
      senderId,
      senderName: senderName ?? "",
      text: text ?? "",
      type: type ?? "text",
      offerAmount: offerAmount ?? null,
      offerStatus: type === "offer" ? "pending" : null,
      imageUrl: imageUrl ?? null,
      createdAt: new Date(),
    };
    await db.insert(messagesTable).values(msg);
    // Update conversation lastMessageAt
    await db
      .update(conversationsTable)
      .set({ lastMessageAt: new Date() })
      .where(eq(conversationsTable.id, id));
    return res.status(201).json({ message: msg });
  } catch (e: any) {
    return res.status(500).json({ error: e.message });
  }
});

// DELETE /api/chat/conversations/:id
router.delete("/chat/conversations/:id", async (req, res) => {
  const { id } = req.params;
  try {
    await db.delete(messagesTable).where(eq(messagesTable.conversationId, id));
    await db.delete(conversationsTable).where(eq(conversationsTable.id, id));
    return res.json({ ok: true });
  } catch (e: any) {
    return res.status(500).json({ error: e.message });
  }
});

// PATCH /api/chat/messages/:id — update offer status
router.patch("/chat/messages/:id", async (req, res) => {
  const { id } = req.params;
  const { offerStatus } = req.body;
  if (!offerStatus) return res.status(400).json({ error: "offerStatus required" });
  try {
    await db
      .update(messagesTable)
      .set({ offerStatus })
      .where(eq(messagesTable.id, id));
    return res.json({ ok: true });
  } catch (e: any) {
    return res.status(500).json({ error: e.message });
  }
});

export default router;
