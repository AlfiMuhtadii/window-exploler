import { bigint, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";

export const foldersTable = pgTable("folders", {
  id: bigint("id", { mode: "number" }).primaryKey(),
  parentId: bigint("parent_id", { mode: "number" }),
  name: varchar("name", { length: 255 }).notNull(),
  path: text("path"),
  depth: bigint("depth", { mode: "number" }),
  createdAt: timestamp("created_at", { mode: "string", withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { mode: "string", withTimezone: true }).notNull()
});

export const filesTable = pgTable("files", {
  id: bigint("id", { mode: "number" }).primaryKey(),
  folderId: bigint("folder_id", { mode: "number" }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  extension: varchar("extension", { length: 32 }),
  mimeType: varchar("mime_type", { length: 255 }),
  sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
  createdAt: timestamp("created_at", { mode: "string", withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { mode: "string", withTimezone: true }).notNull()
});
