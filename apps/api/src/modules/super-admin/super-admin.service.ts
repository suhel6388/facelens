import type {
  AuditLogDto,
  SubscriptionStatus,
  SuperAdminOverviewDto,
  SuperAdminSubscriptionDto,
  SuperAdminUpgradeStatsDto,
  SuperAdminUserSummaryDto,
  SuperAdminUserVisitDto,
  UserRole,
} from "@app/types";
import type {
  RecordVisitInput,
  SuperAdminListSubscriptionsQuery,
  SuperAdminListUsersQuery,
  SuperAdminListVisitsQuery,
  SuperAdminUpdateSubscriptionInput,
} from "@app/validation";
import { AppError } from "../../middleware/error-handler.js";
import type { SuperAdminRepository } from "./super-admin.repository.js";

export class SuperAdminService {
  constructor(private readonly repo: SuperAdminRepository) {}

  async getOverview(): Promise<SuperAdminOverviewDto> {
    return this.repo.getOverview();
  }

  async listUsers(
    query: SuperAdminListUsersQuery,
  ): Promise<{ items: SuperAdminUserSummaryDto[]; total: number }> {
    return this.repo.listUsers(query);
  }

  async updateUserRole(
    userId: string,
    role: UserRole,
    actorId: string,
  ): Promise<{ id: string; email: string; role: UserRole }> {
    if (userId === actorId && role !== "SUPER_ADMIN") {
      throw new AppError(
        400,
        "CANNOT_DEMOTE_SELF",
        "Super admins cannot demote their own role.",
      );
    }
    const updated = await this.repo.updateUserRole(userId, role, actorId);
    if (!updated) {
      throw new AppError(404, "USER_NOT_FOUND", "Target user was not found.");
    }
    return updated;
  }

  async revokeUserSessions(userId: string, actorId: string): Promise<{ revokedCount: number }> {
    const count = await this.repo.revokeUserSessions(userId, actorId);
    if (count === null) {
      throw new AppError(404, "USER_NOT_FOUND", "Target user was not found.");
    }
    return { revokedCount: count };
  }

  async listSubscriptions(
    query: SuperAdminListSubscriptionsQuery,
  ): Promise<{ items: SuperAdminSubscriptionDto[]; total: number }> {
    return this.repo.listSubscriptions(query);
  }

  async updateSubscription(
    subscriptionId: string,
    actorId: string,
    input: SuperAdminUpdateSubscriptionInput,
  ): Promise<SuperAdminSubscriptionDto> {
    const updated = await this.repo.updateSubscriptionById(subscriptionId, actorId, {
      planCode: input.planCode,
      status: input.status as SubscriptionStatus | undefined,
      monthlySearchLimit: input.monthlySearchLimit,
      extendDays: input.extendDays,
      currentPeriodEnd: input.currentPeriodEnd ? new Date(input.currentPeriodEnd) : undefined,
    });
    if (!updated) {
      throw new AppError(404, "SUBSCRIPTION_NOT_FOUND", "Subscription was not found.");
    }
    return updated;
  }

  async upsertWorkspaceSubscription(
    workspaceId: string,
    actorId: string,
    input: SuperAdminUpdateSubscriptionInput,
  ): Promise<SuperAdminSubscriptionDto> {
    const updated = await this.repo.upsertWorkspaceSubscription(workspaceId, actorId, {
      planCode: input.planCode,
      status: input.status as SubscriptionStatus | undefined,
      monthlySearchLimit: input.monthlySearchLimit,
      extendDays: input.extendDays,
      currentPeriodEnd: input.currentPeriodEnd ? new Date(input.currentPeriodEnd) : undefined,
    });
    if (!updated) {
      throw new AppError(404, "WORKSPACE_NOT_FOUND", "Workspace was not found.");
    }
    return updated;
  }

  async cancelSubscription(
    subscriptionId: string,
    actorId: string,
  ): Promise<SuperAdminSubscriptionDto> {
    const cancelled = await this.repo.cancelSubscription(subscriptionId, actorId);
    if (!cancelled) {
      throw new AppError(404, "SUBSCRIPTION_NOT_FOUND", "Subscription was not found.");
    }
    return cancelled;
  }

  async getUpgradeStats(): Promise<SuperAdminUpgradeStatsDto> {
    return this.repo.getUpgradeStats();
  }

  async recordVisit(params: {
    userId: string | null;
    input: RecordVisitInput;
    method: string;
    ipAddress: string | null;
    userAgent: string | null;
  }): Promise<SuperAdminUserVisitDto> {
    return this.repo.recordVisit({
      userId: params.userId,
      path: params.input.path,
      method: params.method,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      referrer: params.input.referrer ?? null,
    });
  }

  async listVisits(
    query: SuperAdminListVisitsQuery,
  ): Promise<{ items: SuperAdminUserVisitDto[]; total: number }> {
    return this.repo.listVisits({
      page: query.page,
      limit: query.limit,
      userId: query.userId,
      path: query.path,
      from: query.from ? new Date(query.from) : undefined,
      to: query.to ? new Date(query.to) : undefined,
    });
  }

  async listAuditLogs(query: {
    page: number;
    limit: number;
    workspaceId?: string;
    action?: string;
  }): Promise<{ items: AuditLogDto[]; total: number }> {
    return this.repo.listAuditLogs(query);
  }
}
