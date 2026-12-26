import { db } from "../src/db/index.js";
import { permissions } from "../src/db/schema/permissions.schema.js";
import { rolePermissions } from "../src/db/schema/role-permissions.schema.js";
import { roles } from "../src/db/schema/roles.schema.js";

const commonPermissions = [
  ["vqa:predict", "Submit a single-turn VQA request"],
  ["profile:read:own", "Read the current user's profile"],
  ["profile:update:own", "Update the current user's editable profile fields"],
  ["sessions:read:own", "Read the current user's session metadata"],
  ["reports:export:own", "Export the current user's report locally"],
] as const;

const adminPermissions = [
  ["users:manage", "Manage application user accounts"],
  ["roles:manage", "Manage application role assignments"],
  ["admin:health", "Read administrative service health"],
] as const;

const roleCatalog = [
  { name: "Student", description: "Default educational user role", permissionKeys: commonPermissions.map(([key]) => key) },
  { name: "Radiologist", description: "Radiologist application role", permissionKeys: commonPermissions.map(([key]) => key) },
  { name: "Admin", description: "Application administrator", permissionKeys: [...commonPermissions, ...adminPermissions].map(([key]) => key) },
] as const;

async function seedAuthorization(): Promise<void> {
  const permissionCatalog = [...commonPermissions, ...adminPermissions];
  const permissionIds = new Map<string, number>();

  for (const [key, description] of permissionCatalog) {
    const [permission] = await db
      .insert(permissions)
      .values({ key, description })
      .onConflictDoUpdate({ target: permissions.key, set: { description } })
      .returning({ id: permissions.id });
    if (!permission) throw new Error("Permission seed did not return an ID");
    permissionIds.set(key, permission.id);
  }

  for (const role of roleCatalog) {
    const [seededRole] = await db
      .insert(roles)
      .values({ name: role.name, description: role.description })
      .onConflictDoUpdate({ target: roles.name, set: { description: role.description } })
      .returning({ id: roles.id });
    if (!seededRole) throw new Error("Role seed did not return an ID");

    for (const permissionKey of role.permissionKeys) {
      const permissionId = permissionIds.get(permissionKey);
      if (permissionId === undefined) throw new Error("Role references an unknown permission");
      await db
        .insert(rolePermissions)
        .values({ roleId: seededRole.id, permissionId })
        .onConflictDoNothing();
    }
  }
}

try {
  await seedAuthorization();
  console.log("Authorization roles and permissions seeded");
} catch {
  console.error("Authorization seed failed");
  process.exitCode = 1;
}
