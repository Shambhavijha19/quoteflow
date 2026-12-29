import { NextResponse } from "next/server";
import { ensureStoreReady } from "@/lib/store";

export async function GET() {
  try {
    await ensureStoreReady();
    return NextResponse.json({
      ok: true,
      app: "QuoteFlow",
      aiInsideApp: false,
      storage: process.env.DATABASE_URL ? "postgres" : "local-file",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Health check failed" },
      { status: 503 }
    );
  }
}
