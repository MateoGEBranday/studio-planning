// Read + write the planning state as a single JSON blob in Upstash. Anyone
// with the viewer cookie can read and write; the admin cookie is only
// required to reset the state (DELETE). On every write we publish to Ably
// so other open browsers refresh immediately.
import { NextResponse } from "next/server";
import * as Ably from "ably";
import { isAdmin, isViewer } from "@/lib/auth";
import { redis, PLANNING_KEY } from "@/lib/redis";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  if (!isViewer()) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const raw = await redis().get<string>(PLANNING_KEY);
  const state = typeof raw === "string" ? safeParse(raw) : (raw ?? null);
  return NextResponse.json({ state });
}

export async function POST(req: Request) {
  if (!isViewer()) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "state must be an object" }, { status: 400 });
  }
  const clientId = req.headers.get("x-client-id") || "";
  await redis().set(PLANNING_KEY, JSON.stringify(body));
  // Fan out to other viewers via Ably. Fire-and-forget: if Ably is down we
  // still saved to Upstash successfully.
  try {
    const key = process.env.ABLY_API_KEY;
    if (key) {
      const rest = new Ably.Rest({ key });
      await rest.channels.get("planning").publish("state-updated", { at: Date.now(), from: clientId });
    }
  } catch {}
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  if (!isAdmin()) return NextResponse.json({ error: "admin required" }, { status: 403 });
  await redis().del(PLANNING_KEY);
  return NextResponse.json({ ok: true });
}

function safeParse(s: string): unknown {
  try { return JSON.parse(s); } catch { return null; }
}
