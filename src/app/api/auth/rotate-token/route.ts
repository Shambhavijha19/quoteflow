import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { rotateMcpToken } from "@/lib/store";

export async function POST() {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const mcpToken = await rotateMcpToken(userId);
    return NextResponse.json({ mcpToken });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to rotate token." },
      { status: 500 }
    );
  }
}
