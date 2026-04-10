import { pgTable, text, timestamp, integer, varchar } from "drizzle-orm/pg-core";

export const conversationsTable = pgTable("sello_conversations", {
  id: varchar("id", { length: 64 }).primaryKey(),
  listingId: text("listing_id").notNull(),
  listingTitle: text("listing_title").notNull(),
  listingPrice: integer("listing_price").notNull().default(0),
  buyerId: text("buyer_id").notNull(),
  buyerName: text("buyer_name").notNull(),
  sellerId: text("seller_id").notNull(),
  sellerName: text("seller_name").notNull(),
  lastMessageAt: timestamp("last_message_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const messagesTable = pgTable("sello_messages", {
  id: varchar("id", { length: 64 }).primaryKey(),
  conversationId: text("conversation_id").notNull(),
  senderId: text("sender_id").notNull(),
  senderName: text("sender_name").notNull(),
  text: text("text").notNull(),
  type: text("type").notNull().default("text"),
  offerAmount: integer("offer_amount"),
  offerStatus: text("offer_status"),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type DbConversation = typeof conversationsTable.$inferSelect;
export type DbMessage = typeof messagesTable.$inferSelect;
