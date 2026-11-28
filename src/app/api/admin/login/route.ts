import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminToken, getAuthCookieName } from "@/lib/auth";
import {
  clearFailedLogins,
  getLoginRateLimit,
  recordFailedLogin,
} from "@/lib/loginRateLimit";

function getClientIdentifier(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const forwardedAddress = forwardedFor?.split(",").at(-1)?.trim();

  return forwardedAddress || request.headers.get("x-real-ip") || "unknown";
}

function credentialsMatch(received: string, expected: string) {
  const receivedHash = createHash("sha256").update(received).digest();
  const expectedHash = createHash("sha256").update(expected).digest();

  return timingSafeEqual(receivedHash, expectedHash);
}

function rateLimitResponse(retryAfterSeconds: number) {
  return NextResponse.json(
    { error: "Too many login attempts" },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSeconds) },
    },
  );
}

export async function POST(request: Request) {
  const clientIdentifier = getClientIdentifier(request);
  const rateLimit = getLoginRateLimit(clientIdentifier);

  if (rateLimit.blocked) {
    return rateLimitResponse(rateLimit.retryAfterSeconds);
  }

  try {
    const body = (await request.json()) as { username?: string; password?: string };
    const username = body.username?.trim();
    const password = body.password?.trim();

    const expectedUsername = process.env.ADMIN_LOGIN;
    const expectedPassword = process.env.ADMIN_PASSWORD;

    if (!expectedUsername || !expectedPassword) {
      return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 });
    }

    if (
      !username ||
      !password ||
      !credentialsMatch(username, expectedUsername) ||
      !credentialsMatch(password, expectedPassword)
    ) {
      const failedAttempt = recordFailedLogin(clientIdentifier);

      if (failedAttempt.blocked) {
        return rateLimitResponse(failedAttempt.retryAfterSeconds);
      }

      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    clearFailedLogins(clientIdentifier);

    const token = await createAdminToken({ role: "admin" });

    const response = NextResponse.json({ ok: true }, { status: 200 });
    response.cookies.set({
      name: getAuthCookieName(),
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
      expires: new Date(Date.now() + 60 * 60 * 24 * 1000),
    });

    return response;
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 400 });
  }
}
