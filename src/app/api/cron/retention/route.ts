import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const auth = request.headers.get("authorization");
  return auth === `Bearer ${secret}`;
}

export async function GET(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const auditDays = Math.max(7, Number(process.env.AUDIT_RETENTION_DAYS || 90));
  const feedbackDays = Math.max(30, Number(process.env.FEEDBACK_RETENTION_DAYS || 365));
  const cutoffAudit = new Date(Date.now() - auditDays * 86400000).toISOString();
  const cutoffFeedback = new Date(Date.now() - feedbackDays * 86400000).toISOString();

  const results: Record<string, unknown> = {};
  try {
    const r1 = await db.run(sql`DELETE FROM audit_logs WHERE created_at < ${cutoffAudit}`);
    results.auditLogsDeleted = Number(r1.rowsAffected ?? 0);
  } catch (e: any) { results.auditLogsError = String(e?.message || e); }

  try {
    const r2 = await db.run(sql`DELETE FROM feedback_messages WHERE created_at < ${cutoffFeedback} AND status IN ('resolved','closed')`);
    results.feedbackDeleted = Number(r2.rowsAffected ?? 0);
  } catch (e: any) { results.feedbackError = String(e?.message || e); }

  await logAudit({ action: "cron.retention", detail: JSON.stringify(results) });
  return NextResponse.json({ ok: true, cutoffAudit, cutoffFeedback, ...results });
}