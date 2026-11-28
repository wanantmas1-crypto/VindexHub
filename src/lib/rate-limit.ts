type Entry = { count: number; resetAt: number };

const store = new Map<string, Entry>();

function prune(now: number) {
  if (store.size < 500) return;
  for (const [k, v] of store) if (v.resetAt <= now) store.delete(k);
}

function memoryRateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  prune(now);
  const entry = store.get(key);
  if (!entry || entry.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, resetAt: now + windowMs };
  }
  if (entry.count >= limit) return { ok: false, remaining: 0, resetAt: entry.resetAt };
  entry.count += 1;
  return { ok: true, remaining: limit - entry.count, resetAt: entry.resetAt };
}

async function upstashRateLimit(key: string, limit: number, windowMs: number) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  const now = Date.now();
  const bucket = Math.floor(now / windowMs);
  const redisKey = `rl:${key}:${bucket}`;
  const res = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify([["INCR", redisKey], ["PTTL", redisKey]]),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = (await res.json().catch(() => null)) as Array<{ result?: number }> | null;
  const count = Number(data?.[0]?.result ?? 0);
  const pttl = Number(data?.[1]?.result ?? -1);
  if (count === 1 || pttl < 0) {
    await fetch(`${url}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify([["PEXPIRE", redisKey, windowMs]]),
      cache: "no-store",
    }).catch(() => null);
  }
  const resetAt = now + (pttl > 0 ? pttl : windowMs);
  return { ok: count <= limit, remaining: Math.max(0, limit - count), resetAt };
}

export async function rateLimit(key: string, limit: number, windowMs: number) {
  try {
    const upstash = await upstashRateLimit(key, limit, windowMs);
    if (upstash) return upstash;
  } catch { /* fall back to memory */ }
  return memoryRateLimit(key, limit, windowMs);
}

export function getClientIp(headers: Headers) {
  const fwd = headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "unknown";
  return headers.get("x-real-ip") || "unknown";
}