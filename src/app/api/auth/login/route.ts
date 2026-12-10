import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth";
import { assertCleanPayload, checkRateLimit, SecurityValidationError } from "@/lib/security";
import { authenticateStaffCredentials, ensureStoreLoaded, persistStoreToPg, recordSecurityProbe } from "@/lib/store";

export const dynamic = "force-dynamic";

const loginSchema = z.object({
  email: z.string().email().max(120),
  passcode: z.string().min(4).max(32),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(`auth:${ip}`, 20, 60_000)) {
    return NextResponse.json(
      { ok: false, error: "Too many login attempts. Please wait a minute." },
      { status: 429 }
    );
  }

  try {
    const raw = await req.json();
    assertCleanPayload(raw, "auth.login");
    await ensureStoreLoaded(true);
    const { email, passcode } = loginSchema.parse(raw);

    const account = authenticateStaffCredentials(email, passcode);
    if (!account) {
      recordSecurityProbe("AUTH_LOGIN_FAILED", "/api/auth/login", { email });
      await persistStoreToPg();
      return NextResponse.json(
        { ok: false, error: "Invalid staff email, shift passcode, or inactive account." },
        { status: 401 }
      );
    }

    await persistStoreToPg();

    const token = signSessionToken({
      staffId: account.id,
      staffCode: account.staffCode,
      fullName: account.fullName,
      email: account.email,
      roleName: account.roleName,
    });

    const res = NextResponse.json({
      ok: true,
      token,
      session: {
        staffId: account.id,
        staffCode: account.staffCode,
        fullName: account.fullName,
        email: account.email,
        roleName: account.roleName,
      },
    });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure:
        process.env.COOKIE_SECURE === "true" ||
        req.nextUrl.protocol === "https:" ||
        req.headers.get("x-forwarded-proto") === "https",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch (err) {
    if (err instanceof SecurityValidationError) {
      recordSecurityProbe("SQLI_XSS_BLOCKED", "/api/auth/login", { message: err.message });
      return NextResponse.json({ ok: false, error: err.message }, { status: 400 });
    }
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { ok: false, error: err.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }
    return NextResponse.json({ ok: false, error: "Authentication error" }, { status: 400 });
  }
}
