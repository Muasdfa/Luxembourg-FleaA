import { pgTable, text, boolean, timestamp, integer, varchar, jsonb } from "drizzle-orm/pg-core";

export const listingsTable = pgTable("sello_listings", {
  id: varchar("id", { length: 64 }).primaryKey(),
  sellerId: text("seller_id").notNull(),
  sellerName: text("seller_name").notNull(),
  sellerVerified: boolean("seller_verified").notNull().default(false),
  sellerAvatar: text("seller_avatar"),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  price: integer("price").notNull(),
  category: text("category").notNull(),
  condition: text("condition").notNull(),
  images: jsonb("images").notNull().default([]),
  location: text("location").notNull().default("Luxembourg City"),
  status: text("status").notNull().default("active"),
  active: boolean("active").notNull().default(true),
  boosted: boolean("boosted").notNull().default(false),
  boostedUntil: timestamp("boosted_until"),
  likes: integer("likes").notNull().default(0),
  views: integer("views").notNull().default(0),
  chatsCount: integer("chats_count").notNull().default(0),
  autoRepost: boolean("auto_repost").notNull().default(false),
  autoRepostDays: integer("auto_repost_days").notNull().default(7),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  details: jsonb("details").default({}),
  scamFlag: boolean("scam_flag").notNull().default(false),
  scamReason: text("scam_reason"),
});

export type DbListing = typeof listingsTable.$inferSelect;
export type InsertDbListing = typeof listingsTable.$inferInsert;
