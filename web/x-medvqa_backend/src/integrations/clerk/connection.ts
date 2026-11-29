export async function checkClerkConnection(): Promise<void> {
  const secretKey = process.env.CLERK_SECRET_KEY;

  if (!secretKey) {
    throw new Error("CLERK_SECRET_KEY is required for the Clerk connection check");
  }

  try {
    const response = await fetch("https://api.clerk.com/v1/users?limit=1", {
      headers: { Authorization: `Bearer ${secretKey}` },
      signal: AbortSignal.timeout(15_000),
    });

    await response.body?.cancel();

    if (!response.ok) {
      throw new Error(`Clerk API returned HTTP ${response.status}`);
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Clerk API returned")) {
      throw error;
    }

    const errorName = error instanceof Error ? error.name : "unknown error";
    throw new Error(`Clerk connection check failed (${errorName})`);
  }
}
