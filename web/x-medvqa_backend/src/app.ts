import "dotenv/config";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { clerkMiddleware } from "@clerk/express";
import { env } from "./config/env.js";
import { AppError } from "./errors/app.error.js";
import { errorMiddleware } from "./middleware/error.middleware.js";
import { clerkUserWebhook } from "./modules/auth/auth.webhook.js";
import { startSessionMetadataRetention } from "./modules/sessions/session-retention.service.js";
import { router } from "./routes/index.js";

export const app = express();

app.use(clerkMiddleware());
app.use(helmet());
app.use(cors());

app.post(
  "/api/webhooks/clerk",
  express.raw({ type: "application/json", limit: "256kb" }),
  clerkUserWebhook,
);

app.use(express.json({ limit: "14mb" }));
app.use(router);
app.use((_request, _response, next) => {
  next(new AppError(404, "Not found"));
});
app.use(errorMiddleware);

const server = app.listen(env.PORT, () => {
  console.log(`Server listening on port ${env.PORT}`);
});

const stopSessionRetention = startSessionMetadataRetention();

const shutdown = () => {
  stopSessionRetention();
  server.close();
};

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
