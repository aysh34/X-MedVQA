import cors from "cors";
import express from "express";
import helmet from "helmet";
import { clerkMiddleware } from "@clerk/express"
import { env } from "./config/env.js";
import { AppError } from "./errors/app.error.js";
import { errorMiddleware } from "./middleware/error.middleware.js";
import { router } from "./routes/index.js";

export const app = express();

// Application pipeline initiated
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(clerkMiddleware())
app.use(router);
app.use((_request, _response, next) => {
  next(new AppError(404, "Not found"));
});
app.use(errorMiddleware);

const server = app.listen(env.PORT, () => {
  console.log(`Server listening on port ${env.PORT}`);
});

process.once("SIGINT", () => server.close());
process.once("SIGTERM", () => server.close());
