import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import type { AuthTokenType } from "@app/database";
import type {
  AuditLogDto,
  SubscriptionStatus,
  SuperAdminSubscriptionDto,
  SuperAdminUpgradeEventDto,
  SuperAdminUserVisitDto,
  UserRole,
  WorkspaceRole,
} from "@app/types";
import { createApp } from "../../app.js";
import type {
  AuthRepository,
  AuthTokenRecord,
  SessionRecord,
  UserRecord,
  WorkspaceWithRoleRecord,
} from "../auth/auth.repository.js";
import {
  PLAN_DEFAULT_LIMITS,
  isPlanUpgrade,
  type SuperAdminRepository,
} from "./super-admin.repository.js";

function extractCookies(res: request.Response): Record<string, string> {
  const header = res.headers["set-cookie"];
  const map: Record<string, string> = {};
  if (!Array.isArray(header)) return map;
  for (const item of header) {
    const [pair] = item.split(";");
    if (!pair) continue;
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    map[pair.slice(0, idx)] = decodeURIComponent(pair.slice(idx + 1));
  }
  return map;
}

function cookieHeader(cookies: Record<string, string>): string {
  return Object.entries(cookies)
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join("; ");
}

function createSuperAdminTestPlatform() {
  const users = new Map<string, UserRecord>();
  const workspaces = new Map<
    string,
    { id: string; name: string; slug: string; createdAt: Date }
  >();
  const memberships: {
    id: string;
    workspaceId: string;
    userId: string;
    role: WorkspaceRole;
    createdAt: Date;
  }[] = [];
  const sessions = new Map<string, SessionRecord>();
  const authTokens = new Map<string, AuthTokenRecord>();
  const subscriptions = new Map<
    string,
    {
      id: string;
      workspaceId: string;
      planCode: string;
      status: SubscriptionStatus;
      monthlySearchLimit: number;
      currentPeriodStart: Date;
      currentPeriodEnd: Date;
      createdAt: Date;
      updatedAt: Date;
    }
  >();
  const visits: SuperAdminUserVisitDto[] = [];
  const auditLogs: (AuditLogDto & { metadataJson?: Record<string, unknown> })[] = [];

  const authRepository: AuthRepository = {
    async findUserByEmail(email) {
      const lower = email.toLowerCase();
      for (const u of users.values()) if (u.email === lower) return u;
      return null;
    },
    async findUserById(id) {
      return users.get(id) ?? null;
    },
    async createUserWithWorkspace(input) {
      const now = new Date();
      const user: UserRecord = {
        id: randomUUID(),
        email: input.email.toLowerCase(),
        passwordHash: input.passwordHash,
        name: input.name,
        role: "USER",
        emailVerifiedAt: null,
        createdAt: now,
      };
      users.set(user.id, user);
      const wsId = randomUUID();
      workspaces.set(wsId, {
        id: wsId,
        name: input.workspaceName,
        slug: input.workspaceSlug,
        createdAt: now,
      });
      memberships.push({
        id: randomUUID(),
        workspaceId: wsId,
        userId: user.id,
        role: "OWNER",
        createdAt: now,
      });
      return {
        user,
        workspace: {
          id: wsId,
          name: input.workspaceName,
          slug: input.workspaceSlug,
          role: "OWNER",
          createdAt: now,
        },
      };
    },
    async markEmailVerified(userId, verifiedAt) {
      const u = users.get(userId);
      if (u) u.emailVerifiedAt = verifiedAt;
    },
    async updatePasswordHash(userId, passwordHash) {
      const u = users.get(userId);
      if (u) u.passwordHash = passwordHash;
    },
    async createAuthToken(input) {
      const token: AuthTokenRecord = {
        id: randomUUID(),
        userId: input.userId,
        type: input.type as AuthTokenType,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
        consumedAt: null,
      };
      authTokens.set(token.id, token);
      return token;
    },
    async findValidAuthToken(tokenHash, type) {
      const now = new Date();
      for (const t of authTokens.values()) {
        if (t.tokenHash === tokenHash && t.type === type && !t.consumedAt && t.expiresAt > now) {
          return t;
        }
      }
      return null;
    },
    async consumeAuthToken(tokenId) {
      const t = authTokens.get(tokenId);
      if (t) t.consumedAt = new Date();
    },
    async createSession(input) {
      const now = new Date();
      const session: SessionRecord = {
        id: randomUUID(),
        userId: input.userId,
        refreshTokenHash: input.refreshTokenHash,
        userAgent: input.userAgent,
        ipAddress: input.ipAddress,
        expiresAt: input.expiresAt,
        revokedAt: null,
        createdAt: now,
      };
      sessions.set(session.id, session);
      return session;
    },
    async findSessionByRefreshHash(refreshTokenHash) {
      for (const s of sessions.values()) {
        if (s.refreshTokenHash === refreshTokenHash) return s;
      }
      return null;
    },
    async rotateSessionRefreshHash(sessionId, newHash, newExpiresAt) {
      const s = sessions.get(sessionId);
      if (s) {
        s.refreshTokenHash = newHash;
        s.expiresAt = newExpiresAt;
      }
    },
    async revokeSession(sessionId, userId) {
      const s = sessions.get(sessionId);
      if (s && s.userId === userId && !s.revokedAt) {
        s.revokedAt = new Date();
        return true;
      }
      return false;
    },
    async revokeAllUserSessions(userId) {
      for (const s of sessions.values()) {
        if (s.userId === userId && !s.revokedAt) s.revokedAt = new Date();
      }
    },
    async listActiveSessions(userId) {
      const now = new Date();
      return [...sessions.values()].filter(
        (s) => s.userId === userId && !s.revokedAt && s.expiresAt > now,
      );
    },
    async listUserWorkspaces(userId) {
      const result: WorkspaceWithRoleRecord[] = [];
      for (const m of memberships) {
        if (m.userId !== userId) continue;
        const ws = workspaces.get(m.workspaceId);
        if (ws) {
          result.push({
            id: ws.id,
            name: ws.name,
            slug: ws.slug,
            role: m.role,
            createdAt: ws.createdAt,
          });
        }
      }
      return result;
    },
    async getWorkspaceRole(workspaceId, userId) {
      const found = memberships.find((m) => m.workspaceId === workspaceId && m.userId === userId);
      return found ? found.role : null;
    },
    async writeAuditLog(entry) {
      auditLogs.push({
        id: randomUUID(),
        workspaceId: entry.workspaceId ?? null,
        actorId: entry.actorId ?? null,
        action: entry.action,
        resourceType: entry.resourceType,
        resourceId: entry.resourceId ?? null,
        createdAt: new Date().toISOString(),
      });
    },
  };

  function toSubDto(s: {
    id: string;
    workspaceId: string;
    planCode: string;
    status: SubscriptionStatus;
    monthlySearchLimit: number;
    currentPeriodStart: Date;
    currentPeriodEnd: Date;
    createdAt: Date;
    updatedAt: Date;
  }): SuperAdminSubscriptionDto {
    const ws = workspaces.get(s.workspaceId);
    const ownerMembership = memberships.find(
      (m) => m.workspaceId === s.workspaceId && m.role === "OWNER",
    );
    const owner = ownerMembership ? users.get(ownerMembership.userId) : null;
    return {
      id: s.id,
      workspaceId: s.workspaceId,
      workspaceName: ws?.name ?? "Unknown",
      ownerEmail: owner?.email ?? null,
      ownerName: owner?.name ?? null,
      planCode: s.planCode,
      status: s.status,
      monthlySearchLimit: s.monthlySearchLimit,
      currentPeriodStart: s.currentPeriodStart.toISOString(),
      currentPeriodEnd: s.currentPeriodEnd.toISOString(),
      createdAt: s.createdAt.toISOString(),
      updatedAt: s.updatedAt.toISOString(),
    };
  }

  const superAdminRepository: SuperAdminRepository = {
    async getOverview() {
      const now = new Date();
      const last24h = now.getTime() - 24 * 60 * 60 * 1000;
      const last7d = now.getTime() - 7 * 24 * 60 * 60 * 1000;
      const subscriptionsByPlan: Record<string, number> = {};
      const subscriptionsByStatus: Record<string, number> = {};
      const upgradedOwners = new Set<string>();

      for (const s of subscriptions.values()) {
        subscriptionsByPlan[s.planCode] = (subscriptionsByPlan[s.planCode] ?? 0) + 1;
        subscriptionsByStatus[s.status] = (subscriptionsByStatus[s.status] ?? 0) + 1;
        if ((s.status === "ACTIVE" || s.status === "TRIALING") && s.planCode !== "FREE") {
          for (const m of memberships) {
            if (m.workspaceId === s.workspaceId && m.role === "OWNER") {
              upgradedOwners.add(m.userId);
            }
          }
        }
      }

      const uniqueUserIds = new Set(visits.filter((v) => v.userId).map((v) => v.userId!));
      const uniqueIps = new Set(
        visits.filter((v) => !v.userId && v.ipAddress).map((v) => v.ipAddress!),
      );

      return {
        totalUsers: users.size,
        verifiedUsers: [...users.values()].filter((u) => u.emailVerifiedAt !== null).length,
        activeSessionsCount: [...sessions.values()].filter((s) => !s.revokedAt && s.expiresAt > now)
          .length,
        totalWorkspaces: workspaces.size,
        totalVisits: visits.length,
        uniqueVisitors: uniqueUserIds.size + uniqueIps.size,
        visitsLast24h: visits.filter((v) => new Date(v.visitedAt).getTime() >= last24h).length,
        visitsLast7d: visits.filter((v) => new Date(v.visitedAt).getTime() >= last7d).length,
        upgradedUsersCount: upgradedOwners.size,
        totalSubscriptionUpgrades: auditLogs.filter((l) =>
          ["SUBSCRIPTION_UPGRADED", "SUPER_ADMIN_SUBSCRIPTION_UPGRADED"].includes(l.action),
        ).length,
        subscriptionsByPlan,
        subscriptionsByStatus,
        totalRevenueCents: 0,
      };
    },
    async listUsers(query) {
      let rows = [...users.values()];
      if (query.role) rows = rows.filter((u) => u.role === query.role);
      if (query.search) {
        const s = query.search.toLowerCase();
        rows = rows.filter(
          (u) => u.email.toLowerCase().includes(s) || u.name.toLowerCase().includes(s),
        );
      }
      const start = (query.page - 1) * query.limit;
      const items = rows.slice(start, start + query.limit).map((u) => {
        const userMemberships = memberships.filter((m) => m.userId === u.id);
        const primaryWsId = userMemberships[0]?.workspaceId;
        const primarySub = primaryWsId
          ? [...subscriptions.values()].find((sub) => sub.workspaceId === primaryWsId)
          : undefined;
        const userVisits = visits.filter((v) => v.userId === u.id);
        return {
          id: u.id,
          email: u.email,
          name: u.name,
          role: u.role,
          emailVerifiedAt: u.emailVerifiedAt ? u.emailVerifiedAt.toISOString() : null,
          createdAt: u.createdAt.toISOString(),
          workspaceCount: userMemberships.length,
          activePlanCode: primarySub?.planCode ?? null,
          subscriptionStatus: primarySub?.status ?? null,
          visitCount: userVisits.length,
          lastVisitedAt: userVisits[userVisits.length - 1]?.visitedAt ?? null,
        };
      });
      return { items, total: rows.length };
    },
    async updateUserRole(userId, role, actorId) {
      const user = users.get(userId);
      if (!user) return null;
      const previousRole = user.role;
      user.role = role;
      auditLogs.push({
        id: randomUUID(),
        workspaceId: null,
        actorId,
        action: "SUPER_ADMIN_USER_ROLE_UPDATED",
        resourceType: "User",
        resourceId: userId,
        createdAt: new Date().toISOString(),
        metadataJson: { previousRole, newRole: role },
      });
      return { id: user.id, email: user.email, role: user.role };
    },
    async revokeUserSessions(userId, actorId) {
      if (!users.has(userId)) return null;
      let count = 0;
      for (const s of sessions.values()) {
        if (s.userId === userId && !s.revokedAt) {
          s.revokedAt = new Date();
          count++;
        }
      }
      auditLogs.push({
        id: randomUUID(),
        workspaceId: null,
        actorId,
        action: "SUPER_ADMIN_USER_SESSIONS_REVOKED",
        resourceType: "User",
        resourceId: userId,
        createdAt: new Date().toISOString(),
        metadataJson: { revokedCount: count },
      });
      return count;
    },
    async listSubscriptions(query) {
      let rows = [...subscriptions.values()];
      if (query.status) rows = rows.filter((s) => s.status === query.status);
      if (query.planCode) rows = rows.filter((s) => s.planCode === query.planCode);
      if (query.workspaceId) rows = rows.filter((s) => s.workspaceId === query.workspaceId);
      const start = (query.page - 1) * query.limit;
      return {
        items: rows.slice(start, start + query.limit).map(toSubDto),
        total: rows.length,
      };
    },
    async updateSubscriptionById(subscriptionId, actorId, patch) {
      const existing = subscriptions.get(subscriptionId);
      if (!existing) return null;
      const fromPlan = existing.planCode;
      const nextPlan = patch.planCode ?? existing.planCode;
      const nextLimit =
        patch.monthlySearchLimit ??
        (patch.planCode && patch.planCode !== existing.planCode
          ? (PLAN_DEFAULT_LIMITS[patch.planCode] ?? existing.monthlySearchLimit)
          : existing.monthlySearchLimit);
      let nextEnd = existing.currentPeriodEnd;
      if (patch.currentPeriodEnd) {
        nextEnd = patch.currentPeriodEnd;
      } else if (patch.extendDays) {
        nextEnd = new Date(existing.currentPeriodEnd.getTime() + patch.extendDays * 86400_000);
      }
      const upgraded = patch.planCode ? isPlanUpgrade(fromPlan, nextPlan) : false;

      existing.planCode = nextPlan;
      existing.status = patch.status ?? existing.status;
      existing.monthlySearchLimit = nextLimit;
      existing.currentPeriodEnd = nextEnd;
      existing.updatedAt = new Date();

      auditLogs.push({
        id: randomUUID(),
        workspaceId: existing.workspaceId,
        actorId,
        action: upgraded ? "SUPER_ADMIN_SUBSCRIPTION_UPGRADED" : "SUPER_ADMIN_SUBSCRIPTION_UPDATED",
        resourceType: "Subscription",
        resourceId: existing.id,
        createdAt: new Date().toISOString(),
        metadataJson: { fromPlanCode: fromPlan, toPlanCode: nextPlan },
      });

      return toSubDto(existing);
    },
    async upsertWorkspaceSubscription(workspaceId, actorId, patch) {
      if (!workspaces.has(workspaceId)) return null;
      const existing = [...subscriptions.values()].find((s) => s.workspaceId === workspaceId);
      if (existing) {
        return this.updateSubscriptionById(existing.id, actorId, patch);
      }
      const now = new Date();
      const planCode = patch.planCode ?? "FREE";
      const sub = {
        id: randomUUID(),
        workspaceId,
        planCode,
        status: patch.status ?? ("ACTIVE" as SubscriptionStatus),
        monthlySearchLimit: patch.monthlySearchLimit ?? PLAN_DEFAULT_LIMITS[planCode] ?? 25,
        currentPeriodStart: now,
        currentPeriodEnd:
          patch.currentPeriodEnd ?? new Date(now.getTime() + (patch.extendDays ?? 30) * 86400_000),
        createdAt: now,
        updatedAt: now,
      };
      subscriptions.set(sub.id, sub);
      const upgraded = isPlanUpgrade("FREE", planCode);
      auditLogs.push({
        id: randomUUID(),
        workspaceId,
        actorId,
        action: upgraded ? "SUPER_ADMIN_SUBSCRIPTION_UPGRADED" : "SUPER_ADMIN_SUBSCRIPTION_UPDATED",
        resourceType: "Subscription",
        resourceId: sub.id,
        createdAt: now.toISOString(),
        metadataJson: { fromPlanCode: "FREE", toPlanCode: planCode },
      });
      return toSubDto(sub);
    },
    async cancelSubscription(subscriptionId, actorId) {
      return this.updateSubscriptionById(subscriptionId, actorId, { status: "CANCELLED" });
    },
    async getUpgradeStats() {
      const upgradedOwners = new Set<string>();
      const upgradedWorkspaces = new Set<string>();
      const upgradesByPlan: Record<string, number> = {};
      for (const s of subscriptions.values()) {
        if ((s.status === "ACTIVE" || s.status === "TRIALING") && s.planCode !== "FREE") {
          upgradedWorkspaces.add(s.workspaceId);
          upgradesByPlan[s.planCode] = (upgradesByPlan[s.planCode] ?? 0) + 1;
          for (const m of memberships) {
            if (m.workspaceId === s.workspaceId && m.role === "OWNER") {
              upgradedOwners.add(m.userId);
            }
          }
        }
      }
      const recentUpgrades: SuperAdminUpgradeEventDto[] = auditLogs
        .filter((l) => l.action === "SUPER_ADMIN_SUBSCRIPTION_UPGRADED")
        .map((l) => ({
          id: l.id,
          workspaceId: l.workspaceId,
          workspaceName: l.workspaceId ? (workspaces.get(l.workspaceId)?.name ?? null) : null,
          actorId: l.actorId,
          actorEmail: l.actorId ? (users.get(l.actorId)?.email ?? null) : null,
          fromPlanCode: (l.metadataJson?.fromPlanCode as string) ?? null,
          toPlanCode: (l.metadataJson?.toPlanCode as string) ?? "UNKNOWN",
          upgradedAt: l.createdAt,
        }));

      return {
        upgradedUsersCount: upgradedOwners.size,
        upgradedWorkspacesCount: upgradedWorkspaces.size,
        totalUpgradesCount: recentUpgrades.length,
        upgradesByPlan,
        recentUpgrades,
      };
    },
    async recordVisit(input) {
      const user = input.userId ? users.get(input.userId) : null;
      const visit: SuperAdminUserVisitDto = {
        id: randomUUID(),
        userId: input.userId,
        userEmail: user?.email ?? null,
        userName: user?.name ?? null,
        path: input.path,
        method: input.method,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
        referrer: input.referrer,
        visitedAt: new Date().toISOString(),
      };
      visits.push(visit);
      return visit;
    },
    async listVisits(query) {
      let rows = [...visits];
      if (query.userId) rows = rows.filter((v) => v.userId === query.userId);
      if (query.path) {
        const p = query.path.toLowerCase();
        rows = rows.filter((v) => v.path.toLowerCase().includes(p));
      }
      const start = (query.page - 1) * query.limit;
      return {
        items: rows.slice(start, start + query.limit),
        total: rows.length,
      };
    },
    async listAuditLogs(query) {
      let rows = [...auditLogs];
      if (query.workspaceId) rows = rows.filter((l) => l.workspaceId === query.workspaceId);
      if (query.action) rows = rows.filter((l) => l.action === query.action);
      const start = (query.page - 1) * query.limit;
      return {
        items: rows.slice(start, start + query.limit),
        total: rows.length,
      };
    },
  };

  return {
    users,
    workspaces,
    sessions,
    app: createApp({ authRepository, superAdminRepository }),
  };
}

describe("Super Admin Router", () => {
  it("enforces SUPER_ADMIN RBAC and rejects unauthenticated, USER, and ADMIN accounts", async () => {
    const platform = createSuperAdminTestPlatform();

    const unauth = await request(platform.app).get("/api/v1/super-admin/overview");
    expect(unauth.status).toBe(401);

    // Register normal user
    const regUser = await request(platform.app).post("/api/v1/auth/register").send({
      email: "regular@example.com",
      password: "Password123456!",
      name: "Regular User",
      acceptedTerms: true,
    });
    expect(regUser.status).toBe(201);
    const userCookies = extractCookies(regUser);

    const asUser = await request(platform.app)
      .get("/api/v1/super-admin/overview")
      .set("Cookie", cookieHeader(userCookies));
    expect(asUser.status).toBe(403);

    // Register ADMIN user (still should be blocked from SUPER_ADMIN routes)
    const regAdmin = await request(platform.app).post("/api/v1/auth/register").send({
      email: "admin@example.com",
      password: "Password123456!",
      name: "Admin User",
      acceptedTerms: true,
    });
    const adminUser = [...platform.users.values()].find((u) => u.email === "admin@example.com");
    if (adminUser) adminUser.role = "ADMIN" as UserRole;

    const loginAdmin = await request(platform.app).post("/api/v1/auth/login").send({
      email: "admin@example.com",
      password: "Password123456!",
    });
    const adminCookies = extractCookies(loginAdmin);

    const asAdmin = await request(platform.app)
      .get("/api/v1/super-admin/overview")
      .set("Cookie", cookieHeader(adminCookies));
    expect(asAdmin.status).toBe(403);
  });

  it("controls user subscriptions, tracks visits, counts subscription upgrades, and manages roles", async () => {
    const platform = createSuperAdminTestPlatform();

    // Create Super Admin user
    await request(platform.app).post("/api/v1/auth/register").send({
      email: "super@example.com",
      password: "Password123456!",
      name: "Super Admin",
      acceptedTerms: true,
    });
    const superUser = [...platform.users.values()].find((u) => u.email === "super@example.com")!;
    superUser.role = "SUPER_ADMIN";
    superUser.emailVerifiedAt = new Date();

    const loginSuper = await request(platform.app).post("/api/v1/auth/login").send({
      email: "super@example.com",
      password: "Password123456!",
    });
    expect(loginSuper.status).toBe(200);
    const superCookies = extractCookies(loginSuper);

    // Create two regular users
    const regAlice = await request(platform.app).post("/api/v1/auth/register").send({
      email: "alice@example.com",
      password: "Password123456!",
      name: "Alice",
      acceptedTerms: true,
    });
    const aliceId = regAlice.body.data.user.id as string;
    const aliceWorkspaceId = regAlice.body.data.workspaces[0].id as string;
    const aliceCookies = extractCookies(regAlice);

    const regBob = await request(platform.app).post("/api/v1/auth/register").send({
      email: "bob@example.com",
      password: "Password123456!",
      name: "Bob",
      acceptedTerms: true,
    });
    const bobId = regBob.body.data.user.id as string;
    const bobWorkspaceId = regBob.body.data.workspaces[0].id as string;

    // Record anonymous & authenticated visits
    const anonVisit = await request(platform.app)
      .post("/api/v1/visits")
      .send({ path: "/pricing", referrer: "https://google.com" });
    expect(anonVisit.status).toBe(201);

    const aliceVisit = await request(platform.app)
      .post("/api/v1/visits")
      .set("Cookie", cookieHeader(aliceCookies))
      .set("x-csrf-token", aliceCookies.facelens_csrf!)
      .send({ path: "/dashboard" });
    expect(aliceVisit.status).toBe(201);
    expect(aliceVisit.body.data.userId).toBe(aliceId);

    // Super admin upgrades Alice's workspace to PRO
    const upgradeAlice = await request(platform.app)
      .put(`/api/v1/super-admin/workspaces/${aliceWorkspaceId}/subscription`)
      .set("Cookie", cookieHeader(superCookies))
      .set("x-csrf-token", superCookies.facelens_csrf!)
      .send({ planCode: "PRO", status: "ACTIVE" });
    expect(upgradeAlice.status).toBe(200);
    expect(upgradeAlice.body.data.planCode).toBe("PRO");
    expect(upgradeAlice.body.data.monthlySearchLimit).toBe(2000);
    const aliceSubId = upgradeAlice.body.data.id as string;

    // Super admin upgrades Alice further to ENTERPRISE with custom search limit & extendDays
    const upgradeAliceAgain = await request(platform.app)
      .patch(`/api/v1/super-admin/subscriptions/${aliceSubId}`)
      .set("Cookie", cookieHeader(superCookies))
      .set("x-csrf-token", superCookies.facelens_csrf!)
      .send({ planCode: "ENTERPRISE", monthlySearchLimit: 50000, extendDays: 30 });
    expect(upgradeAliceAgain.status).toBe(200);
    expect(upgradeAliceAgain.body.data.planCode).toBe("ENTERPRISE");
    expect(upgradeAliceAgain.body.data.monthlySearchLimit).toBe(50000);

    // Super admin sets Bob to STARTER then cancels it
    const upgradeBob = await request(platform.app)
      .put(`/api/v1/super-admin/workspaces/${bobWorkspaceId}/subscription`)
      .set("Cookie", cookieHeader(superCookies))
      .set("x-csrf-token", superCookies.facelens_csrf!)
      .send({ planCode: "STARTER" });
    expect(upgradeBob.status).toBe(200);

    const cancelBob = await request(platform.app)
      .post(`/api/v1/super-admin/subscriptions/${upgradeBob.body.data.id}/cancel`)
      .set("Cookie", cookieHeader(superCookies))
      .set("x-csrf-token", superCookies.facelens_csrf!);
    expect(cancelBob.status).toBe(200);
    expect(cancelBob.body.data.status).toBe("CANCELLED");

    // Check upgrade stats (only Alice has active paid subscription, 3 upgrade events total)
    const upgradeStats = await request(platform.app)
      .get("/api/v1/super-admin/analytics/upgrades")
      .set("Cookie", cookieHeader(superCookies));
    expect(upgradeStats.status).toBe(200);
    expect(upgradeStats.body.data.upgradedUsersCount).toBe(1);
    expect(upgradeStats.body.data.totalUpgradesCount).toBe(3);
    expect(upgradeStats.body.data.upgradesByPlan.ENTERPRISE).toBe(1);

    // Check overview
    const overview = await request(platform.app)
      .get("/api/v1/super-admin/overview")
      .set("Cookie", cookieHeader(superCookies));
    expect(overview.status).toBe(200);
    expect(overview.body.data.totalUsers).toBe(3);
    expect(overview.body.data.totalVisits).toBe(2);
    expect(overview.body.data.upgradedUsersCount).toBe(1);

    // Check visits filtering
    const visitsRes = await request(platform.app)
      .get(`/api/v1/super-admin/visits?userId=${aliceId}`)
      .set("Cookie", cookieHeader(superCookies));
    expect(visitsRes.status).toBe(200);
    expect(visitsRes.body.data).toHaveLength(1);
    expect(visitsRes.body.data[0].userEmail).toBe("alice@example.com");

    // Check user list with search
    const usersRes = await request(platform.app)
      .get("/api/v1/super-admin/users?search=alice")
      .set("Cookie", cookieHeader(superCookies));
    expect(usersRes.status).toBe(200);
    expect(usersRes.body.data).toHaveLength(1);
    expect(usersRes.body.data[0].activePlanCode).toBe("ENTERPRISE");
    expect(usersRes.body.data[0].visitCount).toBe(1);

    // Role management & self-demotion guard
    const selfDemote = await request(platform.app)
      .patch(`/api/v1/super-admin/users/${superUser.id}/role`)
      .set("Cookie", cookieHeader(superCookies))
      .set("x-csrf-token", superCookies.facelens_csrf!)
      .send({ role: "USER" });
    expect(selfDemote.status).toBe(400);

    const promoteBob = await request(platform.app)
      .patch(`/api/v1/super-admin/users/${bobId}/role`)
      .set("Cookie", cookieHeader(superCookies))
      .set("x-csrf-token", superCookies.facelens_csrf!)
      .send({ role: "ADMIN" });
    expect(promoteBob.status).toBe(200);
    expect(promoteBob.body.data.role).toBe("ADMIN");

    // Revoke Bob's sessions
    const revokeBob = await request(platform.app)
      .post(`/api/v1/super-admin/users/${bobId}/revoke-sessions`)
      .set("Cookie", cookieHeader(superCookies))
      .set("x-csrf-token", superCookies.facelens_csrf!);
    expect(revokeBob.status).toBe(200);
    expect(revokeBob.body.data.revokedCount).toBe(1);
  });
});
