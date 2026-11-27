import type { ErrorRequestHandler } from "express";
import { AppError } from "../errors/app.error.js";

export const errorMiddleware: ErrorRequestHandler = (
  error: unknown,
  _request,
  response,
  next,
) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (error instanceof AppError) {
    response.status(error.statusCode).json({
      error: { message: error.message },
    });
    return;
  }

  response.status(500).json({
    error: { message: "Internal server error" },
  });
};
