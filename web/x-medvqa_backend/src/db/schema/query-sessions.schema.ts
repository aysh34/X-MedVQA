import { sql } from "drizzle-orm";
import { check, index, integer, pgEnum, pgTable, timestamp, uuid, boolean } from "drizzle-orm/pg-core";
import { users } from "./users.schema.js";

export const querySessionStatus = pgEnum("query_session_status", ["started", "completed", "failed"]);

export const querySessions = pgTable(
  "query_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: querySessionStatus("status").notNull().default("started"),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    inferenceDurationMs: integer("inference_duration_ms"),
    hasExportedReport: boolean("has_exported_report").notNull().default(false),
  },
  (table) => [
    index("query_sessions_user_started_idx").on(table.userId, table.startedAt),
    check(
      "query_sessions_duration_nonnegative_check",
      sql`${table.inferenceDurationMs} is null or ${table.inferenceDurationMs} >= 0`,
    ),
    check(
      "query_sessions_completion_after_start_check",
      sql`${table.completedAt} is null or ${table.completedAt} >= ${table.startedAt}`,
    ),
  ],
);
