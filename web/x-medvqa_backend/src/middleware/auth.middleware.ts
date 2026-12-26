import { getAuth } from "@clerk/express";
import type { RequestHandler } from "express";
import { getAppPrincipal } from "../modules/auth/auth.service.js";
import { AppError } from "../errors/app.error.js";

export const requireAppUser: RequestHandler = async (request, _response, next) => {
  try {
    const { isAuthenticated, userId } = getAuth(request);
    if (!isAuthenticated || !userId) throw new AppError(401, "Authentication required");
    request.appUser = await getAppPrincipal(userId);
    next();
  } catch (error) {
    next(error);
  }
};
