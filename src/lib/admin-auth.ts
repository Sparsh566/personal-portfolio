import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getSupabaseEnv, isSupabaseConfigured } from "./supabase/config";
import { createSupabaseServerClient } from "./supabase/server";

export const ADMIN_COOKIE_NAME = "nocturne_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export type AdminAuthMode = "supabase" | "passphrase" | "unconfigured";

function getAdminPassword(): string | null {
  const pw = process.env.ADMIN_PASSWORD?.trim();
  return pw && pw.length > 0 ? pw : null;
}

function getSigningSecret(): string | null {
  const explicit = process.env.ADMIN_SESSION_SECRET?.trim();
  if (explicit && explicit.length >= 16) return explicit;
  const pw = getAdminPassword();
  if (!pw) return null;
  return crypto.createHash("sha256").update(`nocturne-admin:${pw}`).digest("hex");
}

export function getAdminAuthMode(): AdminAuthMode {
  if (isSupabaseConfigured()) return "supabase";
  if (getAdminPassword()) return "passphrase";
  return "unconfigured";
}

export function isAdminConfigured(): boolean {
  return getAdminAuthMode() !== "unconfigured";
}

export function verifyAdminPassword(candidate: string): boolean {
  const expected = getAdminPassword();
  if (!expected || !candidate) return false;
  const expectedBuf = Buffer.from(expected, "utf8");
  const candidateBuf = Buffer.from(candidate, "utf8");
  if (expectedBuf.length !== candidateBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, candidateBuf);
}

export function createAdminSessionToken(): string | null {
  const secret = getSigningSecret();
  if (!secret) return null;
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const nonce = crypto.randomBytes(12).toString("hex");
  const payload = `${exp}.${nonce}`;
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const secret = getSigningSecret();
  if (!secret) return false;

  const parts = token.split(".");
  if (parts.length !== 3) return false;

  const [expStr, nonce, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || !nonce || !sig) return false;
  if (Math.floor(Date.now() / 1000) > exp) return false;

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(`${expStr}.${nonce}`)
    .digest("hex");

  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expectedBuf);
}

export async function getAuthenticatedAdminUser(): Promise<{
  id: string;
  email?: string;
} | null> {
  const mode = getAdminAuthMode();

  if (mode === "supabase") {
    try {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.getUser();
      if (error || !data?.user) return null;

      const { adminUid } = getSupabaseEnv();
      if (adminUid && data.user.id !== adminUid) {
        return null;
      }

      return { id: data.user.id, email: data.user.email };
    } catch {
      return null;
    }
  }

  if (mode === "passphrase") {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    if (verifyAdminSessionToken(token)) {
      return { id: "local-passphrase-admin" };
    }
  }

  return null;
}

export async function isAuthenticatedAdmin(): Promise<boolean> {
  const user = await getAuthenticatedAdminUser();
  return user !== null;
}

export function getAdminCookieOptions() {
  return {
    name: ADMIN_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}
