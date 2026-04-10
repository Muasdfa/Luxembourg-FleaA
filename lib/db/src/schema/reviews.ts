import { pgTable, text, integer, timestamp, varchar } from "drizzle-orm/pg-core";

export const reviewsTable = pgTable("sello_reviews", {
  id: varchar("id", { length: 64 }).primaryKey(),
  sellerId: varchar("seller_id", { length: 64 }).notNull(),
  reviewerId: varchar("reviewer_id", { length: 64 }).notNull(),
  reviewerName: text("reviewer_name").notNull(),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type DbReview = typeof reviewsTable.$inferSelect;
export type InsertDbReview = typeof reviewsTable.$inferInsert;
