import { pgTable, serial, text, uniqueIndex } from "drizzle-orm/pg-core";

export const permissions = pgTable(
  "permissions",
  {
    id: serial("id").primaryKey(),
    key: text("key").notNull(),
    description: text("description"),
  },
  (table) => [uniqueIndex("permissions_key_unique").on(table.key)],
);
