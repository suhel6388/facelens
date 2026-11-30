import type { NextFunction, Request, Response } from "express";
import type { ApiSuccessResponse } from "@app/types";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "@app/validation";
import { clearAuthCookies, REFRESH_COOKIE_NAME, setAuthCookies } from "../../lib/cookies.js";
import { env } from "../../config/env.js";
import { generateOpaqueToken } from "../../lib/auth-crypto.js";
import { getAuthContext } from "../../middleware/auth.js";
import { AppError } from "../../middleware/error-handler.js";
import type { AuthService } from "./auth.service.js";

function getRequestId(res: Response): string {
  return typeof res.locals.requestId === "string" ? res.locals.requestId : "unknown";
}

function sendSuccess<T>(res: Response, statusCode: number, data: T): void {
  const payload: ApiSuccessResponse<T> = {
    data,
    meta: { requestId: getRequestId(res) },
  };
  res.status(statusCode).json(payload);
}

function parseOrThrow<T>(
  schema: {
    safeParse: (d: unknown) => {
      success: boolean;
      data?: T;
      error?: { issues: { message: string }[] };
    };
  },
  body: unknown,
): T {
  const parsed = schema.safeParse(body);
  if (!parsed.success || !parsed.data) {
    const message = parsed.error?.issues[0]?.message ?? "Validation failed.";
    throw new AppError(400, "VALIDATION_ERROR", message);
  }
  return parsed.data;
}

export class AuthController {
  constructor(private readonly service: AuthService) {}

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = parseOrThrow(registerSchema, req.body);
      const result = await this.service.register(input, {
        userAgent: req.header("user-agent") ?? null,
        ipAddress: req.ip ?? null,
      });
      setAuthCookies(res, result.tokens);
      sendSuccess(res, 201, result.me);
    } catch (err) {
      next(err);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = parseOrThrow(loginSchema, req.body);
      const result = await this.service.login(input, {
        userAgent: req.header("user-agent") ?? null,
        ipAddress: req.ip ?? null,
      });
      setAuthCookies(res, result.tokens);
      sendSuccess(res, 200, result.me);
    } catch (err) {
      next(err);
    }
  };

  refresh = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const cookies = (req.cookies ?? {}) as Record<string, string | undefined>;
      const refreshToken = cookies[REFRESH_COOKIE_NAME];
      if (!refreshToken) {
        throw new AppError(401, "MISSING_REFRESH_TOKEN", "Refresh token cookie is required.");
      }
      const result = await this.service.refresh(refreshToken);
      setAuthCookies(res, result.tokens);
      sendSuccess(res, 200, result.me);
    } catch (err) {
      next(err);
    }
  };

  logout = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auth = getAuthContext(res);
      await this.service.logout(auth.sessionId, auth.userId);
      clearAuthCookies(res);
      sendSuccess(res, 200, { loggedOut: true });
    } catch (err) {
      next(err);
    }
  };

  verifyEmail = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = parseOrThrow(verifyEmailSchema, req.body);
      await this.service.verifyEmail(input);
      sendSuccess(res, 200, { verified: true });
    } catch (err) {
      next(err);
    }
  };

  forgotPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = parseOrThrow(forgotPasswordSchema, req.body);
      await this.service.forgotPassword(input);
      sendSuccess(res, 200, {
        message: "If an account with that email exists, a reset link has been sent.",
      });
    } catch (err) {
      next(err);
    }
  };

  resetPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = parseOrThrow(resetPasswordSchema, req.body);
      await this.service.resetPassword(input);
      clearAuthCookies(res);
      sendSuccess(res, 200, { reset: true });
    } catch (err) {
      next(err);
    }
  };

  me = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auth = getAuthContext(res);
      const me = await this.service.getMe(auth.userId);
      sendSuccess(res, 200, me);
    } catch (err) {
      next(err);
    }
  };

  listSessions = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auth = getAuthContext(res);
      const sessions = await this.service.listSessions(auth.userId, auth.sessionId);
      sendSuccess(res, 200, sessions);
    } catch (err) {
      next(err);
    }
  };

  revokeSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auth = getAuthContext(res);
      const sessionId = req.params.sessionId;
      if (!sessionId) {
        throw new AppError(400, "VALIDATION_ERROR", "Session ID is required.");
      }
      await this.service.revokeSession(sessionId, auth.userId);
      sendSuccess(res, 200, { revoked: true });
    } catch (err) {
      next(err);
    }
  };

  private resolveGoogleCallbackUrl(req: Request): string {
    const configured = process.env.GOOGLE_CALLBACK_URL?.trim() || env.googleCallbackUrl;
    if (configured) {
      return configured;
    }
    const proto = req.header("x-forwarded-proto") || req.protocol || "http";
    const host = req.header("x-forwarded-host") || req.get("host") || "localhost:3000";
    return `${proto}://${host}/api/v1/auth/google/callback`;
  }

  private resolveSafeNextPath(rawNext: unknown): string {
    if (
      typeof rawNext === "string" &&
      rawNext.startsWith("/") &&
      !rawNext.startsWith("//") &&
      !rawNext.startsWith("/login") &&
      !rawNext.startsWith("/register")
    ) {
      return rawNext;
    }
    return "/dashboard";
  }

  googleStart = (req: Request, res: Response): void => {
    const nextPath = this.resolveSafeNextPath(req.query.next);
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim() || env.googleClientId;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() || env.googleClientSecret;
    if (!clientId || !clientSecret) {
      res.redirect(302, `${env.webOrigin}/login?error=google_not_configured`);
      return;
    }

    const state = generateOpaqueToken(24);
    const redirectUri = this.resolveGoogleCallbackUrl(req);

    res.cookie("facelens_oauth_state", JSON.stringify({ state, next: nextPath }), {
      httpOnly: true,
      sameSite: "lax",
      secure: env.isProd,
      path: "/",
      maxAge: 10 * 60 * 1000,
    });

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state,
      prompt: "select_account",
    });

    res.redirect(302, `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  };

  googleCallback = async (req: Request, res: Response): Promise<void> => {
    const oauthError = typeof req.query.error === "string" ? req.query.error : "";
    if (oauthError) {
      res.clearCookie("facelens_oauth_state", { path: "/" });
      res.redirect(302, `${env.webOrigin}/login?error=google_access_denied`);
      return;
    }

    const code = typeof req.query.code === "string" ? req.query.code : "";
    const state = typeof req.query.state === "string" ? req.query.state : "";
    const cookies = (req.cookies ?? {}) as Record<string, string | undefined>;
    const rawCookie = cookies.facelens_oauth_state;
    res.clearCookie("facelens_oauth_state", { path: "/" });

    if (!code || !state || !rawCookie) {
      res.redirect(302, `${env.webOrigin}/login?error=google_invalid_state`);
      return;
    }

    let parsedState: { state?: string; next?: string } = {};
    try {
      parsedState = JSON.parse(rawCookie) as { state?: string; next?: string };
    } catch {
      res.redirect(302, `${env.webOrigin}/login?error=google_invalid_state`);
      return;
    }

    if (!parsedState.state || parsedState.state !== state) {
      res.redirect(302, `${env.webOrigin}/login?error=google_invalid_state`);
      return;
    }

    try {
      const result = await this.service.loginWithGoogleCode({
        code,
        redirectUri: this.resolveGoogleCallbackUrl(req),
        userAgent: req.header("user-agent") ?? null,
        ipAddress: req.ip ?? null,
      });
      setAuthCookies(res, result.tokens);
      const safeNext = this.resolveSafeNextPath(parsedState.next);
      res.redirect(302, `${env.webOrigin}${safeNext}`);
    } catch {
      res.redirect(302, `${env.webOrigin}/login?error=google_auth_failed`);
    }
  };
}
