import "dotenv/config";

const checks = [
  ["Clerk", async () => {
    const { checkClerkConnection } = await import("../src/integrations/clerk/connection.js");
    await checkClerkConnection();
  }],
  ["Neon", async () => {
    const { checkNeonConnection } = await import("../src/db/index.js");
    await checkNeonConnection();
  }],
] as const;

for (const [service, check] of checks) {
  try {
    await check();
    console.log(`${service}: connection successful`);
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown error";
    console.error(`${service}: ${message}`);
    process.exitCode = 1;
  }
}
