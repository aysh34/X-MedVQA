import { clerkClient } from "@clerk/express";
import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { permissions } from "../../db/schema/permissions.schema.js";
import { rolePermissions } from "../../db/schema/role-permissions.schema.js";
import { roles } from "../../db/schema/roles.schema.js";
import { users } from "../../db/schema/users.schema.js";
import { AppError } from "../../errors/app.error.js";
import type { AppPrincipal } from "./auth.types.js";

type ClerkProfile = {
  clerkUserId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
};

function getVerifiedPrimaryEmail(user: Awaited<ReturnType<typeof clerkClient.users.getUser>>): string | null {
  const primary = user.emailAddresses.find((address) => address.id === user.primaryEmailAddressId);
  if (!primary || primary.verification?.status !== "verified") return null;
  return primary.emailAddress.trim().toLowerCase();
}

export async function fetchClerkProfile(clerkUserId: string): Promise<ClerkProfile> {
  const user = await clerkClient.users.getUser(clerkUserId);
  const email = getVerifiedPrimaryEmail(user);
  if (!email) throw new AppError(403, "A verified primary email address is required");

  return {
    clerkUserId: user.id,
    email,
    firstName: user.firstName,
    lastName: user.lastName,
  };
}

export async function syncClerkProfile(profile: ClerkProfile): Promise<void> {
  const [studentRole] = await db.select({ id: roles.id }).from(roles).where(eq(roles.name, "Student")).limit(1);
  if (!studentRole) throw new AppError(503, "Authorization roles are not initialized");

  await db
    .insert(users)
    .values({
      clerkUserId: profile.clerkUserId,
      email: profile.email,
      firstName: profile.firstName,
      lastName: profile.lastName,
      roleId: studentRole.id,
    })
    .onConflictDoUpdate({
      target: users.clerkUserId,
      set: {
        email: profile.email,
        firstName: profile.firstName,
        lastName: profile.lastName,
        updatedAt: new Date(),
      },
    });
}

export async function getAppPrincipal(clerkUserId: string): Promise<AppPrincipal> {
  let rows = await loadPrincipalRows(clerkUserId);

  // Webhook delivery is asynchronous; provision on first authenticated use as a reliable fallback.
  if (rows.length === 0) {
    await syncClerkProfile(await fetchClerkProfile(clerkUserId));
    rows = await loadPrincipalRows(clerkUserId);
  }

  const first = rows[0];
  if (!first) throw new AppError(403, "Application account is unavailable");
  if (first.status !== "active") throw new AppError(403, "Application account is not active");
  if (first.role !== "Student" && first.role !== "Radiologist" && first.role !== "Admin") {
    throw new AppError(403, "Application role is invalid");
  }

  return {
    id: first.id,
    clerkUserId: first.clerkUserId,
    email: first.email,
    firstName: first.firstName,
    lastName: first.lastName,
    role: first.role,
    permissions: new Set(rows.flatMap((row) => (row.permission ? [row.permission] : []))),
  };
}

async function loadPrincipalRows(clerkUserId: string) {
  return db
    .select({
      id: users.id,
      clerkUserId: users.clerkUserId,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      status: users.status,
      role: roles.name,
      permission: permissions.key,
    })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .leftJoin(rolePermissions, eq(rolePermissions.roleId, roles.id))
    .leftJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(eq(users.clerkUserId, clerkUserId));
}

export async function deleteClerkProfile(clerkUserId: string): Promise<void> {
  await db.delete(users).where(eq(users.clerkUserId, clerkUserId));
}
