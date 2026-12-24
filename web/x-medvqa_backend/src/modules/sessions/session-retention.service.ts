import { lt } from "drizzle-orm";
import { db } from "../../db/index.js";
import { querySessions } from "../../db/schema/query-sessions.schema.js";

const SESSION_METADATA_RETENTION_DAYS = 15;
const DAY_MS = 24 * 60 * 60 * 1000;
const CLEANUP_INTERVAL_MS = 60 * 60 * 1000;

export async function purgeExpiredSessionMetadata(): Promise<number> {
  const cutoff = new Date(Date.now() - SESSION_METADATA_RETENTION_DAYS * DAY_MS);
  const expired = await db
    .delete(querySessions)
    .where(lt(querySessions.startedAt, cutoff))
    .returning({ id: querySessions.id });
  return expired.length;
}

export function startSessionMetadataRetention(): () => void {
  let running = false;

  const cleanup = async () => {
    if (running) return;
    running = true;
    try {
      const deletedCount = await purgeExpiredSessionMetadata();
      if (deletedCount > 0) console.info(`Expired session metadata removed: ${deletedCount}`);
    } catch {
      console.error("Session metadata cleanup failed");
    } finally {
      running = false;
    }
  };

  void cleanup();
  const timer = setInterval(() => void cleanup(), CLEANUP_INTERVAL_MS);
  timer.unref();
  return () => clearInterval(timer);
}
