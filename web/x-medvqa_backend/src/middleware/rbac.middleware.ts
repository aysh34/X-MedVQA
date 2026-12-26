import type { RequestHandler } from "express";
import { AppError } from "../errors/app.error.js";
import type { AppPrincipal } from "../modules/auth/auth.types.js";

function getPrincipal(principal: AppPrincipal | undefined): AppPrincipal {
  if (!principal) throw new AppError(401, "Authentication required");
  return principal;
}

export function requireRoles(...allowedRoles: AppPrincipal["role"][]): RequestHandler {
  return (request, _response, next) => {
    try {
      if (!allowedRoles.includes(getPrincipal(request.appUser).role)) {
        throw new AppError(403, "Insufficient role");
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function requirePermission(permission: string): RequestHandler {
  return (request, _response, next) => {
    try {
      if (!getPrincipal(request.appUser).permissions.has(permission)) {
        throw new AppError(403, "Missing required permission");
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}
