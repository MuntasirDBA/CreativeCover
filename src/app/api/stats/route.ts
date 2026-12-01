import { NextRequest, NextResponse } from "next/server";

interface MemoryStats {
  totalVisits: number;
  totalCovers: number;
  activeSessions: Map<string, number>;
}

declare global {
  var __creativeCoverStats: MemoryStats | undefined;
}

const SESSION_TTL_MS = 90_000;

function getMemoryStore(): MemoryStats {
  if (!globalThis.__creativeCoverStats) {
    globalThis.__creativeCoverStats = {
      totalVisits: 0,
      totalCovers: 0,
      activeSessions: new Map<string, number>(),
    };
  }
  return globalThis.__creativeCoverStats;
}

function pruneSessions(store: MemoryStats, now: number) {
  for (const [sid, ts] of store.activeSessions.entries()) {
    if (now - ts > SESSION_TTL_MS) {
      store.activeSessions.delete(sid);
    }
  }
}

function getRedisConfig(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ""), token };
}

async function redisCommand(
  cfg: { url: string; token: string },
  parts: (string | number)[]
): Promise<unknown> {
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(parts),
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Redis request failed");
  const json = (await res.json()) as { result?: unknown };
  return json.result;
}

async function readRedisStats(
  cfg: { url: string; token: string },
  sessionId: string | null,
  action: "visit" | "cover" | "heartbeat"
) {
  const now = Date.now();
  if (action === "visit") {
    await redisCommand(cfg, ["INCR", "cc:total_visits"]);
  } else if (action === "cover") {
    await redisCommand(cfg, ["INCR", "cc:total_covers"]);
  }

  if (sessionId) {
    await redisCommand(cfg, ["ZADD", "cc:active_sessions", now, sessionId]);
  }
  await redisCommand(cfg, [
    "ZREMRANGEBYSCORE",
    "cc:active_sessions",
    "-inf",
    now - SESSION_TTL_MS,
  ]);

  const [visitsRaw, coversRaw, liveRaw] = await Promise.all([
    redisCommand(cfg, ["GET", "cc:total_visits"]),
    redisCommand(cfg, ["GET", "cc:total_covers"]),
    redisCommand(cfg, ["ZCARD", "cc:active_sessions"]),
  ]);

  return {
    totalVisits: Number(visitsRaw || 0),
    totalCovers: Number(coversRaw || 0),
    liveVisitors: Math.max(1, Number(liveRaw || 1)),
    persistent: true,
  };
}

export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get("sid");
  const redis = getRedisConfig();
  if (redis) {
    try {
      const stats = await readRedisStats(redis, sessionId, "heartbeat");
      return NextResponse.json(stats);
    } catch {
      // Fallback cleanly to memory store
    }
  }

  const now = Date.now();
  const store = getMemoryStore();
  if (sessionId) store.activeSessions.set(sessionId, now);
  pruneSessions(store, now);

  return NextResponse.json({
    totalVisits: store.totalVisits,
    totalCovers: store.totalCovers,
    liveVisitors: Math.max(1, store.activeSessions.size),
    persistent: false,
  });
}

export async function POST(req: NextRequest) {
  let body: { action?: "visit" | "cover" | "heartbeat"; sid?: string } = {};
  try {
    body = (await req.json()) as {
      action?: "visit" | "cover" | "heartbeat";
      sid?: string;
    };
  } catch {
    body = {};
  }

  const action = body.action ?? "heartbeat";
  const sessionId = body.sid ?? null;

  const redis = getRedisConfig();
  if (redis) {
    try {
      const stats = await readRedisStats(redis, sessionId, action);
      return NextResponse.json(stats);
    } catch {
      // Fallback cleanly to memory store
    }
  }

  const now = Date.now();
  const store = getMemoryStore();
  if (action === "visit") store.totalVisits += 1;
  if (action === "cover") store.totalCovers += 1;
  if (sessionId) store.activeSessions.set(sessionId, now);
  pruneSessions(store, now);

  return NextResponse.json({
    totalVisits: store.totalVisits,
    totalCovers: store.totalCovers,
    liveVisitors: Math.max(1, store.activeSessions.size),
    persistent: false,
  });
}
