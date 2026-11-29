import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import crypto from "crypto";
import { db } from "@/lib/db";
import { auditLogs, categories, feedbackMessages, orderItems, orders, products, projects, receipts, reviews, serviceRequests, services, siteSettings } from "@/lib/db/schema";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const auth = request.headers.get("authorization");
  return auth === `Bearer ${secret}`;
}

function encrypt(text: string) {
  const secret = process.env.BACKUP_ENCRYPTION_KEY || process.env.AUTH_SECRET;
  if (!secret) return { encrypted: false, body: text };
  const key = crypto.createHash("sha256").update(secret).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return { encrypted: true, body: JSON.stringify({ v: 1, alg: "aes-256-gcm", iv: iv.toString("base64"), tag: tag.toString("base64"), data: enc.toString("base64") }) };
}

export async function GET(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const ts = new Date().toISOString().replace(/[:.]/g, "-");
  const payload = {
    createdAt: new Date().toISOString(),
    tables: {
      categories: await db.select().from(categories),
      products: await db.select().from(products),
      services: await db.select().from(services),
      projects: await db.select().from(projects),
      reviews: await db.select().from(reviews),
      serviceRequests: await db.select().from(serviceRequests).catch(() => []),
      feedbackMessages: await db.select().from(feedbackMessages),
      orders: await db.select().from(orders),
      orderItems: await db.select().from(orderItems),
      receipts: await db.select().from(receipts),
      siteSettings: await db.select().from(siteSettings),
      auditLogs: await db.select().from(auditLogs),
    },
  };

  const raw = JSON.stringify(payload);
  const { encrypted, body } = encrypt(raw);
  const filename = `backups/vindexhub-backup-${ts}${encrypted ? ".enc" : ""}.json`;

  let location: string | null = null;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(filename, body, { access: "public", contentType: "application/json", addRandomSuffix: false });
    location = blob.url;
  }

  await logAudit({ action: "cron.backup", detail: JSON.stringify({ filename, bytes: body.length, encrypted, location: location ? "blob" : "none" }) });
  return NextResponse.json({ ok: true, filename, bytes: body.length, encrypted, stored: !!location });
}