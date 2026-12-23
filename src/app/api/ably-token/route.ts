// Issues a short-lived Ably token so the browser can subscribe to realtime
// updates on the "planning" channel without ever seeing ABLY_API_KEY.
import { NextResponse } from "next/server";
import * as Ably from "ably";
import { isViewer } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  if (!isViewer()) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const key = process.env.ABLY_API_KEY;
  if (!key) return NextResponse.json({ error: "ABLY_API_KEY not set" }, { status: 500 });

  const client = new Ably.Rest({ key });
  const tokenRequest = await client.auth.createTokenRequest({
    capability: { planning: ["subscribe"] },
    ttl: 60 * 60 * 1000, // 1 hour
  });
  return NextResponse.json(tokenRequest);
}
