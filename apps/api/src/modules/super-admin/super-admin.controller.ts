import type { NextFunction, Request, Response } from "express";
import type {
  AdminAuditLogsQuery,
  RecordVisitInput,
  SuperAdminListSubscriptionsQuery,
  SuperAdminListUsersQuery,
  SuperAdminListVisitsQuery,
  SuperAdminUpdateSubscriptionInput,
  SuperAdminUpdateUserRoleInput,
} from "@app/validation";
import { verifyAccessToken } from "../../lib/auth-crypto.js";
import { ACCESS_COOKIE_NAME } from "../../lib/cookies.js";
import { sendPaginated, sendSuccess } from "../../lib/http.js";
import { getAuthContext } from "../../middleware/auth.js";
import type { SuperAdminService } from "./super-admin.service.js";

function extractOptionalUserId(req: Request): string | null {
  const authHeader = req.header("authorization");
  let token: string | null = null;
  if (authHeader?.startsWith("Bearer ")) {
    const raw = authHeader.slice(7).trim();
    if (raw.length > 0) token = raw;
  }
  if (!token) {
    const cookies = (req.cookies ?? {}) as Record<string, string | undefined>;
    const cookieToken = cookies[ACCESS_COOKIE_NAME];
    if (cookieToken && cookieToken.length > 0) token = cookieToken;
  }
  if (!token) return null;
  try {
    return verifyAccessToken(token).sub;
  } catch {
    return null;
  }
}

export class SuperAdminController {
  constructor(private readonly service: SuperAdminService) {}

  getOverview = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const overview = await this.service.getOverview();
      sendSuccess(res, 200, overview);
    } catch (err) {
      next(err);
    }
  };

  listUsers = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = (res.locals.validated?.query ?? {
        page: 1,
        limit: 20,
      }) as SuperAdminListUsersQuery;
      const result = await this.service.listUsers(query);
      sendPaginated(res, result.items, {
        page: query.page,
        limit: query.limit,
        total: result.total,
      });
    } catch (err) {
      next(err);
    }
  };

  updateUserRole = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auth = getAuthContext(res);
      const body = res.locals.validated?.body as SuperAdminUpdateUserRoleInput;
      const updated = await this.service.updateUserRole(req.params.userId!, body.role, auth.userId);
      sendSuccess(res, 200, updated);
    } catch (err) {
      next(err);
    }
  };

  revokeUserSessions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auth = getAuthContext(res);
      const result = await this.service.revokeUserSessions(req.params.userId!, auth.userId);
      sendSuccess(res, 200, result);
    } catch (err) {
      next(err);
    }
  };

  listSubscriptions = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = (res.locals.validated?.query ?? {
        page: 1,
        limit: 20,
      }) as SuperAdminListSubscriptionsQuery;
      const result = await this.service.listSubscriptions(query);
      sendPaginated(res, result.items, {
        page: query.page,
        limit: query.limit,
        total: result.total,
      });
    } catch (err) {
      next(err);
    }
  };

  updateSubscription = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auth = getAuthContext(res);
      const body = res.locals.validated?.body as SuperAdminUpdateSubscriptionInput;
      const updated = await this.service.updateSubscription(
        req.params.subscriptionId!,
        auth.userId,
        body,
      );
      sendSuccess(res, 200, updated);
    } catch (err) {
      next(err);
    }
  };

  upsertWorkspaceSubscription = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const auth = getAuthContext(res);
      const body = res.locals.validated?.body as SuperAdminUpdateSubscriptionInput;
      const updated = await this.service.upsertWorkspaceSubscription(
        req.params.workspaceId!,
        auth.userId,
        body,
      );
      sendSuccess(res, 200, updated);
    } catch (err) {
      next(err);
    }
  };

  cancelSubscription = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auth = getAuthContext(res);
      const cancelled = await this.service.cancelSubscription(
        req.params.subscriptionId!,
        auth.userId,
      );
      sendSuccess(res, 200, cancelled);
    } catch (err) {
      next(err);
    }
  };

  getUpgradeStats = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const stats = await this.service.getUpgradeStats();
      sendSuccess(res, 200, stats);
    } catch (err) {
      next(err);
    }
  };

  recordVisit = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = res.locals.validated?.body as RecordVisitInput;
      const userId = extractOptionalUserId(req);
      const visit = await this.service.recordVisit({
        userId,
        input: body,
        method: req.method,
        ipAddress: req.ip ?? null,
        userAgent: req.header("user-agent") ?? null,
      });
      sendSuccess(res, 201, visit);
    } catch (err) {
      next(err);
    }
  };

  listVisits = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = (res.locals.validated?.query ?? {
        page: 1,
        limit: 20,
      }) as SuperAdminListVisitsQuery;
      const result = await this.service.listVisits(query);
      sendPaginated(res, result.items, {
        page: query.page,
        limit: query.limit,
        total: result.total,
      });
    } catch (err) {
      next(err);
    }
  };

  listAuditLogs = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = (res.locals.validated?.query ?? {
        page: 1,
        limit: 20,
      }) as AdminAuditLogsQuery;
      const result = await this.service.listAuditLogs(query);
      sendPaginated(res, result.items, {
        page: query.page,
        limit: query.limit,
        total: result.total,
      });
    } catch (err) {
      next(err);
    }
  };
}
