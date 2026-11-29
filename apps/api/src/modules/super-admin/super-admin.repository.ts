import { prisma } from "@app/database";
import type {
  AuditLogDto,
  SubscriptionStatus,
  SuperAdminOverviewDto,
  SuperAdminSubscriptionDto,
  SuperAdminUpgradeEventDto,
  SuperAdminUpgradeStatsDto,
  SuperAdminUserSummaryDto,
  SuperAdminUserVisitDto,
  UserRole,
} from "@app/types";

export const PLAN_TIER_RANK: Record<string, number> = {
  FREE: 0,
  STARTER: 1,
  PRO: 2,
  BUSINESS: 3,
  ENTERPRISE: 4,
};

export const PLAN_DEFAULT_LIMITS: Record<string, number> = {
  FREE: 25,
  STARTER: 250,
  PRO: 2000,
  BUSINESS: 15000,
  ENTERPRISE: 25000,
};

export function isPlanUpgrade(fromPlan: string | null | undefined, toPlan: string): boolean {
  const fromRank = fromPlan ? (PLAN_TIER_RANK[fromPlan] ?? 0) : 0;
  const toRank = PLAN_TIER_RANK[toPlan] ?? 0;
  return toRank > fromRank;
}

export interface SuperAdminRepository {
  getOverview(): Promise<SuperAdminOverviewDto>;
  listUsers(query: {
    page: number;
    limit: number;
    search?: string;
    role?: UserRole;
  }): Promise<{ items: SuperAdminUserSummaryDto[]; total: number }>;
  updateUserRole(
    userId: string,
    role: UserRole,
    actorId: string,
  ): Promise<{ id: string; email: string; role: UserRole } | null>;
  revokeUserSessions(userId: string, actorId: string): Promise<number | null>;
  listSubscriptions(query: {
    page: number;
    limit: number;
    status?: SubscriptionStatus;
    planCode?: string;
    workspaceId?: string;
  }): Promise<{ items: SuperAdminSubscriptionDto[]; total: number }>;
  updateSubscriptionById(
    subscriptionId: string,
    actorId: string,
    patch: {
      planCode?: string;
      status?: SubscriptionStatus;
      monthlySearchLimit?: number;
      extendDays?: number;
      currentPeriodEnd?: Date;
    },
  ): Promise<SuperAdminSubscriptionDto | null>;
  upsertWorkspaceSubscription(
    workspaceId: string,
    actorId: string,
    patch: {
      planCode?: string;
      status?: SubscriptionStatus;
      monthlySearchLimit?: number;
      extendDays?: number;
      currentPeriodEnd?: Date;
    },
  ): Promise<SuperAdminSubscriptionDto | null>;
  cancelSubscription(subscriptionId: string, actorId: string): Promise<SuperAdminSubscriptionDto | null>;
  getUpgradeStats(): Promise<SuperAdminUpgradeStatsDto>;
  recordVisit(input: {
    userId: string | null;
    path: string;
    method: string;
    ipAddress: string | null;
    userAgent: string | null;
    referrer: string | null;
  }): Promise<SuperAdminUserVisitDto>;
  listVisits(query: {
    page: number;
    limit: number;
    userId?: string;
    path?: string;
    from?: Date;
    to?: Date;
  }): Promise<{ items: SuperAdminUserVisitDto[]; total: number }>;
  listAuditLogs(query: {
    page: number;
    limit: number;
    workspaceId?: string;
    action?: string;
  }): Promise<{ items: AuditLogDto[]; total: number }>;
}

export class PrismaSuperAdminRepository implements SuperAdminRepository {
  async getOverview(): Promise<SuperAdminOverviewDto> {
    const now = new Date();
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const last7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      verifiedUsers,
      activeSessionsCount,
      totalWorkspaces,
      totalVisits,
      visitsLast24h,
      visitsLast7d,
      distinctVisitorUsers,
      distinctVisitorIps,
      subByPlanRows,
      subByStatusRows,
      paidWorkspaces,
      totalSubscriptionUpgrades,
      revenueAgg,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { emailVerifiedAt: { not: null } } }),
      prisma.session.count({ where: { revokedAt: null, expiresAt: { gt: now } } }),
      prisma.workspace.count(),
      prisma.userVisit.count(),
      prisma.userVisit.count({ where: { visitedAt: { gte: last24h } } }),
      prisma.userVisit.count({ where: { visitedAt: { gte: last7d } } }),
      prisma.userVisit.findMany({
        where: { userId: { not: null } },
        distinct: ["userId"],
        select: { userId: true },
      }),
      prisma.userVisit.findMany({
        where: { userId: null, ipAddress: { not: null } },
        distinct: ["ipAddress"],
        select: { ipAddress: true },
      }),
      prisma.subscription.groupBy({ by: ["planCode"], _count: { _all: true } }),
      prisma.subscription.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.subscription.findMany({
        where: {
          status: { in: ["ACTIVE", "TRIALING"] },
          planCode: { not: "FREE" },
        },
        select: {
          workspace: {
            select: {
              members: {
                where: { role: "OWNER" },
                select: { userId: true },
              },
            },
          },
        },
      }),
      prisma.auditLog.count({
        where: {
          action: {
            in: ["SUBSCRIPTION_UPGRADED", "SUPER_ADMIN_SUBSCRIPTION_UPGRADED", "SUBSCRIPTION_UPDATED"],
          },
        },
      }),
      prisma.payment.aggregate({
        where: { status: "SUCCEEDED" },
        _sum: { amountCents: true },
      }),
    ]);

    const subscriptionsByPlan: Record<string, number> = {};
    for (const row of subByPlanRows) {
      subscriptionsByPlan[row.planCode] = row._count._all;
    }

    const subscriptionsByStatus: Record<string, number> = {};
    for (const row of subByStatusRows) {
      subscriptionsByStatus[row.status] = row._count._all;
    }

    const upgradedOwnerIds = new Set<string>();
    for (const sub of paidWorkspaces) {
      for (const m of sub.workspace.members) {
        upgradedOwnerIds.add(m.userId);
      }
    }

    return {
      totalUsers,
      verifiedUsers,
      activeSessionsCount,
      totalWorkspaces,
      totalVisits,
      uniqueVisitors: distinctVisitorUsers.length + distinctVisitorIps.length,
      visitsLast24h,
      visitsLast7d,
      upgradedUsersCount: upgradedOwnerIds.size,
      totalSubscriptionUpgrades,
      subscriptionsByPlan,
      subscriptionsByStatus,
      totalRevenueCents: revenueAgg._sum.amountCents ?? 0,
    };
  }

  async listUsers(query: {
    page: number;
    limit: number;
    search?: string;
    role?: UserRole;
  }): Promise<{ items: SuperAdminUserSummaryDto[]; total: number }> {
    const where = {
      ...(query.role ? { role: query.role } : {}),
      ...(query.search
        ? {
            OR: [
              { email: { contains: query.search, mode: "insensitive" as const } },
              { name: { contains: query.search, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: {
          _count: { select: { memberships: true, visits: true } },
          memberships: {
            orderBy: { createdAt: "asc" },
            take: 1,
            include: {
              workspace: {
                include: {
                  subscriptions: {
                    orderBy: { createdAt: "desc" },
                    take: 1,
                  },
                },
              },
            },
          },
          visits: {
            orderBy: { visitedAt: "desc" },
            take: 1,
            select: { visitedAt: true },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return {
      items: rows.map((u) => {
        const primarySub = u.memberships[0]?.workspace.subscriptions[0] ?? null;
        return {
          id: u.id,
          email: u.email,
          name: u.name,
          role: u.role,
          emailVerifiedAt: u.emailVerifiedAt ? u.emailVerifiedAt.toISOString() : null,
          createdAt: u.createdAt.toISOString(),
          workspaceCount: u._count.memberships,
          activePlanCode: primarySub ? primarySub.planCode : null,
          subscriptionStatus: primarySub ? (primarySub.status as SubscriptionStatus) : null,
          visitCount: u._count.visits,
          lastVisitedAt: u.visits[0]?.visitedAt.toISOString() ?? null,
        };
      }),
      total,
    };
  }

  async updateUserRole(
    userId: string,
    role: UserRole,
    actorId: string,
  ): Promise<{ id: string; email: string; role: UserRole } | null> {
    const existing = await prisma.user.findUnique({ where: { id: userId } });
    if (!existing) return null;

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: userId },
        data: { role },
      });
      await tx.auditLog.create({
        data: {
          actorId,
          action: "SUPER_ADMIN_USER_ROLE_UPDATED",
          resourceType: "User",
          resourceId: userId,
          metadataJson: { previousRole: existing.role, newRole: role },
        },
      });
      return user;
    });

    return { id: updated.id, email: updated.email, role: updated.role };
  }

  async revokeUserSessions(userId: string, actorId: string): Promise<number | null> {
    const existing = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!existing) return null;

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.session.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await tx.auditLog.create({
        data: {
          actorId,
          action: "SUPER_ADMIN_USER_SESSIONS_REVOKED",
          resourceType: "User",
          resourceId: userId,
          metadataJson: { revokedCount: updated.count },
        },
      });
      return updated.count;
    });

    return result;
  }

  async listSubscriptions(query: {
    page: number;
    limit: number;
    status?: SubscriptionStatus;
    planCode?: string;
    workspaceId?: string;
  }): Promise<{ items: SuperAdminSubscriptionDto[]; total: number }> {
    const where = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.planCode ? { planCode: query.planCode } : {}),
      ...(query.workspaceId ? { workspaceId: query.workspaceId } : {}),
    };

    const [rows, total] = await Promise.all([
      prisma.subscription.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: {
          workspace: {
            select: {
              name: true,
              members: {
                where: { role: "OWNER" },
                take: 1,
                include: { user: { select: { email: true, name: true } } },
              },
            },
          },
        },
      }),
      prisma.subscription.count({ where }),
    ]);

    return {
      items: rows.map((s) => this.toSuperAdminSubscriptionDto(s)),
      total,
    };
  }

  async updateSubscriptionById(
    subscriptionId: string,
    actorId: string,
    patch: {
      planCode?: string;
      status?: SubscriptionStatus;
      monthlySearchLimit?: number;
      extendDays?: number;
      currentPeriodEnd?: Date;
    },
  ): Promise<SuperAdminSubscriptionDto | null> {
    const existing = await prisma.subscription.findUnique({ where: { id: subscriptionId } });
    if (!existing) return null;

    const nextPlanCode = patch.planCode ?? existing.planCode;
    const nextMonthlySearchLimit =
      patch.monthlySearchLimit ??
      (patch.planCode && patch.planCode !== existing.planCode
        ? (PLAN_DEFAULT_LIMITS[patch.planCode] ?? existing.monthlySearchLimit)
        : existing.monthlySearchLimit);

    let nextPeriodEnd = existing.currentPeriodEnd;
    if (patch.currentPeriodEnd) {
      nextPeriodEnd = patch.currentPeriodEnd;
    } else if (patch.extendDays) {
      const base = existing.currentPeriodEnd > new Date() ? existing.currentPeriodEnd : new Date();
      nextPeriodEnd = new Date(base.getTime() + patch.extendDays * 24 * 60 * 60 * 1000);
    }

    const upgraded = patch.planCode ? isPlanUpgrade(existing.planCode, patch.planCode) : false;

    const updated = await prisma.$transaction(async (tx) => {
      const sub = await tx.subscription.update({
        where: { id: subscriptionId },
        data: {
          planCode: nextPlanCode,
          status: patch.status ?? existing.status,
          monthlySearchLimit: nextMonthlySearchLimit,
          currentPeriodEnd: nextPeriodEnd,
        },
        include: {
          workspace: {
            select: {
              name: true,
              members: {
                where: { role: "OWNER" },
                take: 1,
                include: { user: { select: { email: true, name: true } } },
              },
            },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          workspaceId: existing.workspaceId,
          actorId,
          action: upgraded
            ? "SUPER_ADMIN_SUBSCRIPTION_UPGRADED"
            : "SUPER_ADMIN_SUBSCRIPTION_UPDATED",
          resourceType: "Subscription",
          resourceId: sub.id,
          metadataJson: {
            fromPlanCode: existing.planCode,
            toPlanCode: sub.planCode,
            previousStatus: existing.status,
            newStatus: sub.status,
            monthlySearchLimit: sub.monthlySearchLimit,
          },
        },
      });

      return sub;
    });

    return this.toSuperAdminSubscriptionDto(updated);
  }

  async upsertWorkspaceSubscription(
    workspaceId: string,
    actorId: string,
    patch: {
      planCode?: string;
      status?: SubscriptionStatus;
      monthlySearchLimit?: number;
      extendDays?: number;
      currentPeriodEnd?: Date;
    },
  ): Promise<SuperAdminSubscriptionDto | null> {
    const workspace = await prisma.workspace.findUnique({ where: { id: workspaceId } });
    if (!workspace) return null;

    const latest = await prisma.subscription.findFirst({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
    });

    if (latest) {
      return this.updateSubscriptionById(latest.id, actorId, patch);
    }

    const now = new Date();
    const planCode = patch.planCode ?? "FREE";
    const monthlySearchLimit =
      patch.monthlySearchLimit ?? PLAN_DEFAULT_LIMITS[planCode] ?? 25;
    const periodEnd =
      patch.currentPeriodEnd ??
      new Date(now.getTime() + (patch.extendDays ?? 30) * 24 * 60 * 60 * 1000);
    const upgraded = isPlanUpgrade("FREE", planCode);

    const created = await prisma.$transaction(async (tx) => {
      const sub = await tx.subscription.create({
        data: {
          workspaceId,
          planCode,
          status: patch.status ?? "ACTIVE",
          monthlySearchLimit,
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
        },
        include: {
          workspace: {
            select: {
              name: true,
              members: {
                where: { role: "OWNER" },
                take: 1,
                include: { user: { select: { email: true, name: true } } },
              },
            },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          workspaceId,
          actorId,
          action: upgraded
            ? "SUPER_ADMIN_SUBSCRIPTION_UPGRADED"
            : "SUPER_ADMIN_SUBSCRIPTION_UPDATED",
          resourceType: "Subscription",
          resourceId: sub.id,
          metadataJson: {
            fromPlanCode: "FREE",
            toPlanCode: sub.planCode,
            newStatus: sub.status,
            monthlySearchLimit: sub.monthlySearchLimit,
          },
        },
      });

      return sub;
    });

    return this.toSuperAdminSubscriptionDto(created);
  }

  async cancelSubscription(
    subscriptionId: string,
    actorId: string,
  ): Promise<SuperAdminSubscriptionDto | null> {
    return this.updateSubscriptionById(subscriptionId, actorId, { status: "CANCELLED" });
  }

  async getUpgradeStats(): Promise<SuperAdminUpgradeStatsDto> {
    const [paidSubs, upgradeLogs] = await Promise.all([
      prisma.subscription.findMany({
        where: {
          status: { in: ["ACTIVE", "TRIALING"] },
          planCode: { not: "FREE" },
        },
        select: {
          workspaceId: true,
          planCode: true,
          workspace: {
            select: {
              members: {
                where: { role: "OWNER" },
                select: { userId: true },
              },
            },
          },
        },
      }),
      prisma.auditLog.findMany({
        where: {
          action: {
            in: [
              "SUBSCRIPTION_UPGRADED",
              "SUPER_ADMIN_SUBSCRIPTION_UPGRADED",
              "SUBSCRIPTION_UPDATED",
            ],
          },
        },
        orderBy: { createdAt: "desc" },
        take: 50,
        include: {
          workspace: { select: { name: true } },
          actor: { select: { email: true } },
        },
      }),
    ]);

    const upgradedUsers = new Set<string>();
    const upgradedWorkspaces = new Set<string>();
    const upgradesByPlan: Record<string, number> = {};

    for (const sub of paidSubs) {
      upgradedWorkspaces.add(sub.workspaceId);
      upgradesByPlan[sub.planCode] = (upgradesByPlan[sub.planCode] ?? 0) + 1;
      for (const m of sub.workspace.members) {
        upgradedUsers.add(m.userId);
      }
    }

    const recentUpgrades: SuperAdminUpgradeEventDto[] = [];
    for (const log of upgradeLogs) {
      const meta = (log.metadataJson ?? {}) as Record<string, unknown>;
      const toPlanCode =
        typeof meta.toPlanCode === "string"
          ? meta.toPlanCode
          : typeof meta.planCode === "string"
            ? meta.planCode
            : null;
      const fromPlanCode = typeof meta.fromPlanCode === "string" ? meta.fromPlanCode : null;
      if (!toPlanCode) continue;
      if (log.action === "SUBSCRIPTION_UPDATED" && !isPlanUpgrade(fromPlanCode, toPlanCode)) {
        continue;
      }
      recentUpgrades.push({
        id: log.id,
        workspaceId: log.workspaceId,
        workspaceName: log.workspace?.name ?? null,
        actorId: log.actorId,
        actorEmail: log.actor?.email ?? null,
        fromPlanCode,
        toPlanCode,
        upgradedAt: log.createdAt.toISOString(),
      });
    }

    return {
      upgradedUsersCount: upgradedUsers.size,
      upgradedWorkspacesCount: upgradedWorkspaces.size,
      totalUpgradesCount: recentUpgrades.length,
      upgradesByPlan,
      recentUpgrades,
    };
  }

  async recordVisit(input: {
    userId: string | null;
    path: string;
    method: string;
    ipAddress: string | null;
    userAgent: string | null;
    referrer: string | null;
  }): Promise<SuperAdminUserVisitDto> {
    const row = await prisma.userVisit.create({
      data: {
        userId: input.userId,
        path: input.path,
        method: input.method,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
        referrer: input.referrer,
      },
      include: {
        user: { select: { email: true, name: true } },
      },
    });

    return {
      id: row.id,
      userId: row.userId,
      userEmail: row.user?.email ?? null,
      userName: row.user?.name ?? null,
      path: row.path,
      method: row.method,
      ipAddress: row.ipAddress,
      userAgent: row.userAgent,
      referrer: row.referrer,
      visitedAt: row.visitedAt.toISOString(),
    };
  }

  async listVisits(query: {
    page: number;
    limit: number;
    userId?: string;
    path?: string;
    from?: Date;
    to?: Date;
  }): Promise<{ items: SuperAdminUserVisitDto[]; total: number }> {
    const where = {
      ...(query.userId ? { userId: query.userId } : {}),
      ...(query.path ? { path: { contains: query.path, mode: "insensitive" as const } } : {}),
      ...(query.from || query.to
        ? {
            visitedAt: {
              ...(query.from ? { gte: query.from } : {}),
              ...(query.to ? { lte: query.to } : {}),
            },
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      prisma.userVisit.findMany({
        where,
        orderBy: { visitedAt: "desc" },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: {
          user: { select: { email: true, name: true } },
        },
      }),
      prisma.userVisit.count({ where }),
    ]);

    return {
      items: rows.map((r) => ({
        id: r.id,
        userId: r.userId,
        userEmail: r.user?.email ?? null,
        userName: r.user?.name ?? null,
        path: r.path,
        method: r.method,
        ipAddress: r.ipAddress,
        userAgent: r.userAgent,
        referrer: r.referrer,
        visitedAt: r.visitedAt.toISOString(),
      })),
      total,
    };
  }

  async listAuditLogs(query: {
    page: number;
    limit: number;
    workspaceId?: string;
    action?: string;
  }): Promise<{ items: AuditLogDto[]; total: number }> {
    const where = {
      ...(query.workspaceId ? { workspaceId: query.workspaceId } : {}),
      ...(query.action ? { action: query.action } : {}),
    };

    const [rows, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.auditLog.count({ where }),
    ]);

    return {
      items: rows.map((r) => ({
        id: r.id,
        workspaceId: r.workspaceId,
        actorId: r.actorId,
        action: r.action,
        resourceType: r.resourceType,
        resourceId: r.resourceId,
        createdAt: r.createdAt.toISOString(),
      })),
      total,
    };
  }

  private toSuperAdminSubscriptionDto(row: {
    id: string;
    workspaceId: string;
    planCode: string;
    status: SubscriptionStatus;
    monthlySearchLimit: number;
    currentPeriodStart: Date;
    currentPeriodEnd: Date;
    createdAt: Date;
    updatedAt: Date;
    workspace: {
      name: string;
      members: { user: { email: string; name: string } }[];
    };
  }): SuperAdminSubscriptionDto {
    const owner = row.workspace.members[0]?.user ?? null;
    return {
      id: row.id,
      workspaceId: row.workspaceId,
      workspaceName: row.workspace.name,
      ownerEmail: owner?.email ?? null,
      ownerName: owner?.name ?? null,
      planCode: row.planCode,
      status: row.status,
      monthlySearchLimit: row.monthlySearchLimit,
      currentPeriodStart: row.currentPeriodStart.toISOString(),
      currentPeriodEnd: row.currentPeriodEnd.toISOString(),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
