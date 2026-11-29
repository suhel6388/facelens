import { Router } from "express";
import { z } from "zod";
import {
  adminAuditLogsQuerySchema,
  recordVisitSchema,
  superAdminListSubscriptionsQuerySchema,
  superAdminListUsersQuerySchema,
  superAdminListVisitsQuerySchema,
  superAdminUpdateSubscriptionSchema,
  superAdminUpdateUserRoleSchema,
} from "@app/validation";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import type { SuperAdminController } from "./super-admin.controller.js";

const userIdParam = z.object({ userId: z.string().uuid() });
const subscriptionIdParam = z.object({ subscriptionId: z.string().uuid() });
const workspaceIdParam = z.object({ workspaceId: z.string().uuid() });

/**
 * Creates the Super Admin router mounted at /api/v1/super-admin.
 * Strictly requires SUPER_ADMIN platform role.
 */
export function createSuperAdminRouter(controller: SuperAdminController): Router {
  const router = Router();

  router.use(requireAuth, requireRole(["SUPER_ADMIN"]));

  // Platform overview & upgrade metrics
  router.get("/overview", controller.getOverview);
  router.get("/analytics/upgrades", controller.getUpgradeStats);

  // User management & session control
  router.get(
    "/users",
    validate({ query: superAdminListUsersQuerySchema }),
    controller.listUsers,
  );
  router.patch(
    "/users/:userId/role",
    validate({ params: userIdParam, body: superAdminUpdateUserRoleSchema }),
    controller.updateUserRole,
  );
  router.post(
    "/users/:userId/revoke-sessions",
    validate({ params: userIdParam }),
    controller.revokeUserSessions,
  );

  // Subscription control
  router.get(
    "/subscriptions",
    validate({ query: superAdminListSubscriptionsQuerySchema }),
    controller.listSubscriptions,
  );
  router.patch(
    "/subscriptions/:subscriptionId",
    validate({ params: subscriptionIdParam, body: superAdminUpdateSubscriptionSchema }),
    controller.updateSubscription,
  );
  router.post(
    "/subscriptions/:subscriptionId/cancel",
    validate({ params: subscriptionIdParam }),
    controller.cancelSubscription,
  );
  router.put(
    "/workspaces/:workspaceId/subscription",
    validate({ params: workspaceIdParam, body: superAdminUpdateSubscriptionSchema }),
    controller.upsertWorkspaceSubscription,
  );

  // User visits & audit logs
  router.get(
    "/visits",
    validate({ query: superAdminListVisitsQuerySchema }),
    controller.listVisits,
  );
  router.get(
    "/audit-logs",
    validate({ query: adminAuditLogsQuerySchema }),
    controller.listAuditLogs,
  );

  return router;
}

/**
 * Creates the visit-tracking router mounted at /api/v1/visits.
 * Accepts both authenticated and anonymous page/route visits.
 */
export function createVisitTrackingRouter(controller: SuperAdminController): Router {
  const router = Router();
  router.post("/", validate({ body: recordVisitSchema }), controller.recordVisit);
  return router;
}
