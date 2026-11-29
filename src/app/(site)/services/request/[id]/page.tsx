import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { Container } from "@/components/container";
import { Badge } from "@/components/ui/badge";
import { db } from "@/lib/db";
import { serviceRequests, services } from "@/lib/db/schema";

export const metadata: Metadata = { title: "Service Request Tracking" };
export const dynamic = "force-dynamic";

const statusLabel: Record<string, string> = {
  new: "Received",
  contacted: "Contacted",
  in_progress: "In progress",
  completed: "Completed",
  closed: "Closed",
};

const statusVariant = (s: string) =>
  s === "completed" ? "success" : s === "new" ? "warning" : s === "closed" ? "default" : "default";

export default async function ServiceRequestTrackingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { id } = await params;
  const { token } = await searchParams;
  const requestId = Number(id);
  if (!Number.isFinite(requestId) || !token) notFound();

  let row: any;
  try {
    const rows = await db
      .select({
        id: serviceRequests.id,
        serviceId: serviceRequests.serviceId,
        customService: serviceRequests.customService,
        name: serviceRequests.name,
        email: serviceRequests.email,
        status: serviceRequests.status,
        trackingToken: serviceRequests.trackingToken,
        createdAt: serviceRequests.createdAt,
        serviceName: services.name,
      })
      .from(serviceRequests)
      .leftJoin(services, eq(serviceRequests.serviceId, services.id))
      .where(eq(serviceRequests.id, requestId))
      .limit(1);
    row = rows[0];
  } catch (e: any) {
    const msg = String(e?.cause?.message || e?.message || e).toLowerCase();
    if (msg.includes("no such column") && (msg.includes("tracking_token") || msg.includes("custom_service"))) {
      try { await db.run(sql`ALTER TABLE service_requests ADD COLUMN tracking_token TEXT`); } catch {}
      try { await db.run(sql`ALTER TABLE service_requests ADD COLUMN custom_service TEXT`); } catch {}
      try {
        const rows = await db
          .select({ id: serviceRequests.id, serviceId: serviceRequests.serviceId, customService: serviceRequests.customService, name: serviceRequests.name, email: serviceRequests.email, status: serviceRequests.status, trackingToken: serviceRequests.trackingToken, createdAt: serviceRequests.createdAt, serviceName: services.name })
          .from(serviceRequests).leftJoin(services, eq(serviceRequests.serviceId, services.id)).where(eq(serviceRequests.id, requestId)).limit(1);
        row = rows[0];
      } catch { return notFound(); }
    } else {
      throw e;
    }
  }

  if (!row || !row.trackingToken || row.trackingToken !== token) notFound();

  const steps = ["new", "contacted", "in_progress", "completed"];
  const currentIdx = steps.indexOf(row.status);
  const closed = row.status === "closed";

  return (
    <main className="py-14 sm:py-16">
      <Container>
        <div className="mx-auto max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">Service request</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Track your request</h1>
          <p className="mt-2 text-muted">Request #{row.id} {row.serviceName ? `for ${row.serviceName}` : row.customService ? `for ${row.customService}` : ""}</p>

          <div className="mt-8 rounded-2xl border border-border bg-surface p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm text-muted">Status</div>
                <div className="mt-1"><Badge variant={statusVariant(row.status) as any}>{statusLabel[row.status] ?? row.status}</Badge></div>
              </div>
              <div className="text-right text-sm text-muted">
                <div>Submitted</div>
                <div className="font-medium text-text">{new Date(row.createdAt).toLocaleString()}</div>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {steps.map((s, i) => {
                const done = !closed && currentIdx >= i;
                const active = !closed && currentIdx === i;
                return (
                  <div key={s} className="flex items-center gap-3">
                    <div className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-primary text-white" : "bg-surface-2 text-muted border border-border"}`}>
                      {done ? "✓" : i + 1}
                    </div>
                    <div className={`text-sm ${active ? "font-semibold text-text" : done ? "text-text" : "text-muted"}`}>
                      {statusLabel[s]}
                    </div>
                  </div>
                );
              })}
              {closed && (
                <div className="flex items-center gap-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-surface-2 text-xs font-semibold text-muted">•</div>
                  <div className="text-sm font-semibold text-text">Closed</div>
                </div>
              )}
            </div>

            <div className="mt-6 rounded-xl bg-surface-2 p-4 text-sm text-muted">
              <p><span className="font-medium text-text">Name:</span> {row.name}</p>
              <p className="mt-1"><span className="font-medium text-text">Email:</span> {row.email}</p>
            </div>
          </div>

          <p className="mt-6 text-sm text-muted">
            Need help? <Link href="/feedback" className="text-primary underline underline-offset-2">Contact us</Link>.
          </p>
        </div>
      </Container>
    </main>
  );
}
