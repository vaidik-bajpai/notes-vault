import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import type { UserRole } from "@/types/database";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  SessionUser,
  verifySessionToken,
} from "./session";

interface ConfiguredAccount {
  email: string;
  password: string;
  role: UserRole;
}

function getConfiguredAccounts(): ConfiguredAccount[] {
  const accounts: ConfiguredAccount[] = [];

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    accounts.push({ email: adminEmail, password: adminPassword, role: "admin" });
  }

  const viewerEmail = process.env.VIEWER_EMAIL?.trim().toLowerCase();
  const viewerPassword = process.env.VIEWER_PASSWORD;
  if (viewerEmail && viewerPassword) {
    accounts.push({ email: viewerEmail, password: viewerPassword, role: "viewer" });
  }

  return accounts;
}

function safeEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * Returns true when server auth secret and at least one credential pair are configured.
 */
export function isAuthConfigured(): boolean {
  const secret = process.env.AUTH_SECRET?.trim();
  return Boolean(secret && secret.length >= 16) && getConfiguredAccounts().length > 0;
}

/**
 * Validate email and password against the statically configured accounts.
 * Account creation is intentionally disabled; only configured credentials can sign in.
 */
export function authenticateCredentials(
  email: string,
  password: string
): SessionUser | null {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) return null;

  const accounts = getConfiguredAccounts();
  let matched: SessionUser | null = null;

  for (const account of accounts) {
    const emailMatches = safeEqual(normalizedEmail, account.email);
    const passwordMatches = safeEqual(password, account.password);
    if (emailMatches && passwordMatches) {
      matched = { email: account.email, role: account.role };
    }
  }

  return matched;
}

/**
 * Read and verify the current authenticated user from the HTTP-only session cookie.
 */
export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);
  if (!session) return null;

  const accounts = getConfiguredAccounts();
  const activeAccount = accounts.find(
    (account) =>
      safeEqual(session.email.toLowerCase(), account.email) &&
      account.role === session.role
  );

  return activeAccount ? { email: activeAccount.email, role: activeAccount.role } : null;
}

/**
 * Enforce authentication (and optionally a required role) in API Route Handlers.
 */
export async function requireAuth(
  requiredRole?: UserRole
): Promise<
  | { session: SessionUser; response: null }
  | { session: null; response: NextResponse }
> {
  const session = await getSession();
  if (!session) {
    return {
      session: null,
      response: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      ),
    };
  }

  if (requiredRole && session.role !== requiredRole) {
    return {
      session: null,
      response: NextResponse.json(
        { error: "Forbidden: Admin privileges required" },
        { status: 403 }
      ),
    };
  }

  return { session, response: null };
}

/**
 * Build consistent session cookie attributes respecting HTTPS in production and reverse proxies.
 */
export function buildSessionCookieOptions(req: NextRequest, maxAge = SESSION_TTL_SECONDS) {
  const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const isHttps = forwardedProto === "https" || req.nextUrl.protocol === "https:";

  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttps,
    path: "/",
    maxAge,
  };
}
