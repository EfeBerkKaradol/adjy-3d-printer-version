import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { redis } from "@/lib/redis";
import { emailHealth } from "@/lib/email";

export const dynamic = "force-dynamic";

export async function GET() {
  const checks: Record<string, string> = {};

  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.database = "ok";
  } catch {
    checks.database = "error";
  }

  try {
    await redis.ping();
    checks.redis = "ok";
  } catch {
    checks.redis = "error";
  }

  const healthy = Object.values(checks).every((v) => v === "ok");

  // E-posta sitenin ayakta olmasını etkilemez, ayrı raporlanır:
  // "not_configured" = SMTP_USER/SMTP_PASS yok, "error" = giriş reddedildi
  const email = await emailHealth();

  return NextResponse.json(
    {
      status: healthy ? "healthy" : "degraded",
      checks,
      email,
      timestamp: new Date().toISOString(),
    },
    { status: healthy ? 200 : 503 }
  );
}
