import { pgTable, text, boolean, timestamp, varchar, integer } from "drizzle-orm/pg-core";

export const usersTable = pgTable("sello_users", {
  id: varchar("id", { length: 64 }).primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  phone: text("phone").notNull().default(""),
  city: text("city").notNull().default("Luxembourg City"),
  avatar: text("avatar"),
  verificationStatus: text("verification_status").notNull().default("none"),
  verificationIdImage: text("verification_id_image"),
  verificationSelfieImage: text("verification_selfie_image"),
  isAdmin: boolean("is_admin").notNull().default(false),
  notifPush: boolean("notif_push").notNull().default(true),
  notifEmail: boolean("notif_email").notNull().default(true),
  notifMessages: boolean("notif_messages").notNull().default(true),
  notifOffers: boolean("notif_offers").notNull().default(true),
  notifNewListings: boolean("notif_new_listings").notNull().default(false),
  xp: integer("xp").notNull().default(0),
  totalSales: integer("total_sales").notNull().default(0),
  banned: boolean("banned").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type DbUser = typeof usersTable.$inferSelect;
export type InsertDbUser = typeof usersTable.$inferInsert;
