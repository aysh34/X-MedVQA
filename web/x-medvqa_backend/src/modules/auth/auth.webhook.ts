import { verifyWebhook } from "@clerk/express/webhooks";
import type { RequestHandler } from "express";
import { z } from "zod";
import { env } from "../../config/env.js";
import { AppError } from "../../errors/app.error.js";
import { deleteClerkProfile, syncClerkProfile } from "./auth.service.js";

const clerkUserSchema = z.object({
  id: z.string().min(1),
  first_name: z.string().nullable().optional(),
  last_name: z.string().nullable().optional(),
  primary_email_address_id: z.string().nullable().optional(),
  email_addresses: z.array(z.object({
    id: z.string(),
    email_address: z.email(),
    verification: z.object({ status: z.string() }).nullable().optional(),
  })),
});

const deletedUserSchema = z.object({ id: z.string().min(1) });

export const clerkUserWebhook: RequestHandler = async (request, response, next) => {
  if (!env.CLERK_WEBHOOK_SIGNING_SECRET) {
    next(new AppError(503, "Clerk webhook is not configured"));
    return;
  }

  let event: Awaited<ReturnType<typeof verifyWebhook>>;
  try {
    event = await verifyWebhook(request, { signingSecret: env.CLERK_WEBHOOK_SIGNING_SECRET });
  } catch {
    next(new AppError(400, "Invalid Clerk webhook signature"));
    return;
  }

  try {
    if (event.type === "user.created" || event.type === "user.updated") {
      const parsed = clerkUserSchema.safeParse(event.data);
      if (!parsed.success) throw new AppError(400, "Invalid Clerk user event");

      const clerkUser = parsed.data;
      const primaryEmail = clerkUser.email_addresses.find(
        (item) => item.id === clerkUser.primary_email_address_id && item.verification?.status === "verified",
      );

      // Clerk can send a create event before the user verifies an email.
      if (!primaryEmail) {
        response.status(204).end();
        return;
      }

      await syncClerkProfile({
        clerkUserId: clerkUser.id,
        email: primaryEmail.email_address.trim().toLowerCase(),
        firstName: clerkUser.first_name ?? null,
        lastName: clerkUser.last_name ?? null,
      });
      response.status(204).end();
      return;
    }

    if (event.type === "user.deleted") {
      const parsed = deletedUserSchema.safeParse(event.data);
      if (!parsed.success) throw new AppError(400, "Invalid Clerk deletion event");
      await deleteClerkProfile(parsed.data.id);
    }

    response.status(204).end();
  } catch (error) {
    next(error);
  }
};
