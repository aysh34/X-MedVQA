import { Router } from "express";
import { requireAppUser } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/rbac.middleware.js";

export const router = Router();

router.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});

router.get("/api/v1/users/me", requireAppUser, (request, response) => {
  const user = request.appUser;
  if (!user) {
    response.status(401).json({ error: { message: "Authentication required" } });
    return;
  }

  response.json({
    id: user.id,
    email: user.email,
    first_name: user.firstName,
    last_name: user.lastName,
    role: user.role,
  });
});

router.get("/api/v1/admin/health", requireAppUser, requirePermission("admin:health"), (_request, response) => {
  response.json({ status: "ok" });
});
