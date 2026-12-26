import { eq } from "drizzle-orm";
import { db } from "../src/db/index.js";
import { roles } from "../src/db/schema/roles.schema.js";
import { users } from "../src/db/schema/users.schema.js";

const clerkUserId = process.env.BOOTSTRAP_ADMIN_CLERK_USER_ID?.trim();

if (!clerkUserId) {
  console.error("Set BOOTSTRAP_ADMIN_CLERK_USER_ID to the existing Clerk user's ID");
  process.exitCode = 1;
} else {
  try {
    const [adminRole] = await db.select({ id: roles.id }).from(roles).where(eq(roles.name, "Admin")).limit(1);
    if (!adminRole) throw new Error("Admin role is not seeded");

    const existingAdmin = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.roleId, adminRole.id))
      .limit(1);
    if (existingAdmin.length > 0) throw new Error("An administrator is already provisioned");

    const [targetUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.clerkUserId, clerkUserId))
      .limit(1);
    if (!targetUser) throw new Error("Target Clerk user must sign in once before bootstrap");

    await db.update(users).set({ roleId: adminRole.id, updatedAt: new Date() }).where(eq(users.id, targetUser.id));
    console.log("Initial administrator provisioned");
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Initial administrator provisioning failed");
    process.exitCode = 1;
  }
}
