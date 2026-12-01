import "dotenv/config";
import { createClient } from "@libsql/client";

const url =
  process.env.TURSO_DATABASE_URL ??
  process.env.VINDEX_HUB_DB_TURSO_DATABASE_URL ??
  process.env.DATABASE_URL ??
  "file:./dev.db";
const authToken =
  process.env.TURSO_AUTH_TOKEN ??
  process.env.VINDEX_HUB_DB_TURSO_AUTH_TOKEN;

const client = createClient({ url, authToken });

async function addColumn(table: string, column: string, ddl: string) {
  try {
    await client.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddl}`);
    console.log(`added ${table}.${column}`);
  } catch (e: any) {
    const msg = String(e?.message || e).toLowerCase();
    if (msg.includes("duplicate column") || msg.includes("already exists")) {
      console.log(`ok ${table}.${column}`);
    } else if (msg.includes("no such table")) {
      console.log(`skip ${table}.${column} (table missing)`);
    } else {
      throw e;
    }
  }
}

async function main() {
  console.log(`migrating ${url}`);

  await client.executeMultiple(`
    CREATE TABLE IF NOT EXISTS site_settings (
      id INTEGER PRIMARY KEY,
      logo_url TEXT,
      contact_email TEXT,
      contact_phone TEXT,
      contact_whatsapp TEXT,
      contact_address TEXT,
      show_contacts INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS feedback_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      urgency TEXT NOT NULL DEFAULT 'normal',
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_email TEXT,
      action TEXT NOT NULL,
      target_type TEXT,
      target_id TEXT,
      detail TEXT,
      ip TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await addColumn("products", "offer_price_cents", "INTEGER");
  await addColumn("service_requests", "tracking_token", "TEXT");
  await addColumn("service_requests", "custom_service", "TEXT");
  await addColumn("reviews", "screenshot_url", "TEXT");
  await addColumn("reviews", "source", "TEXT NOT NULL DEFAULT 'web'");
  await addColumn("projects", "active", "INTEGER NOT NULL DEFAULT 1");
  await addColumn("site_settings", "contact_email", "TEXT");
  await addColumn("site_settings", "contact_phone", "TEXT");
  await addColumn("site_settings", "contact_whatsapp", "TEXT");
  await addColumn("site_settings", "contact_address", "TEXT");
  await addColumn("site_settings", "show_contacts", "INTEGER NOT NULL DEFAULT 0");

  console.log("migration complete");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
