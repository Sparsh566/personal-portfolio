import { NextResponse } from "next/server";
import { z } from "zod";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  getAdminAuthMode,
  getAdminCookieOptions,
  getAuthenticatedAdminUser,
  verifyAdminPassword,
} from "@/lib/admin-auth";
import { getSupabaseEnv, isSupabaseAdminConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const supabaseLoginSchema = z.object({
  email: z.string().email().max(200),
  password: z.string().min(1).max(200),
});

export async function GET() {
  const mode = getAdminAuthMode();
  const user = mode !== "unconfigured" ? await getAuthenticatedAdminUser() : null;

  return NextResponse.json({
    mode,
    configured: mode !== "unconfigured",
    authenticated: user !== null,
    adminEmail: user?.email || null,
    supabaseReady: mode === "supabase",
    adminDbReady: isSupabaseAdminConfigured(),
  });
}

export async function POST(request: Request) {
  const mode = getAdminAuthMode();

  if (mode === "unconfigured") {
    return NextResponse.json(
      {
        error:
          "Neither Supabase Auth (NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY) nor ADMIN_PASSWORD is configured.",
      },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => ({}));

  if (mode === "supabase") {
    const parsed = supabaseLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Valid email and password are required." },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error || !data?.user) {
      return NextResponse.json(
        { error: error?.message || "Invalid Supabase credentials." },
        { status: 401 }
      );
    }

    const { adminUid } = getSupabaseEnv();
    if (adminUid && data.user.id !== adminUid) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: "Unauthorized account: user UID does not match ADMIN_UID." },
        { status: 403 }
      );
    }

    return NextResponse.json({
      authenticated: true,
      adminEmail: data.user.email || null,
    });
  }

  // Passphrase fallback mode (only active when Supabase keys are not yet configured)
  const password = typeof body?.password === "string" ? body.password : "";
  if (!verifyAdminPassword(password)) {
    return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
  }

  const token = createAdminSessionToken();
  if (!token) {
    return NextResponse.json({ error: "Failed to initialize session." }, { status: 500 });
  }

  const response = NextResponse.json({ authenticated: true });
  const opts = getAdminCookieOptions();
  response.cookies.set(opts.name, token, {
    httpOnly: opts.httpOnly,
    sameSite: opts.sameSite,
    secure: opts.secure,
    path: opts.path,
    maxAge: opts.maxAge,
  });
  return response;
}

export async function DELETE() {
  const mode = getAdminAuthMode();
  if (mode === "supabase") {
    try {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.signOut();
    } catch {
      // ignore signout error
    }
  }

  const response = NextResponse.json({ authenticated: false });
  response.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
