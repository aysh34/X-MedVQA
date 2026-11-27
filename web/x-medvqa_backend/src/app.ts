import cors from "cors";
import express from "express";
import helmet from "helmet";
import { AppError } from "./errors/app.error.js";
import { errorMiddleware } from "./middleware/error.middleware.js";
import { router } from "./routes/index.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(router);
  app.use((_request, _response, next) => {
    next(new AppError(404, "Not found"));
  });
  app.use(errorMiddleware);

  return app;
}
