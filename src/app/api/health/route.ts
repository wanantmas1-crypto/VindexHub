import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const checks: Record<string, unknown> = { ok: true, ts: new Date().toISOString() };
  try {
    await db.run(sql`SELECT 1`);
    checks.db = "ok";
  } catch (e: any) {
    checks.ok = false;
    checks.db = "error";
  }
  return NextResponse.json(checks, { status: checks.ok ? 200 : 503 });
}