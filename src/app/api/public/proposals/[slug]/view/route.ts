import { NextResponse } from "next/server";
import { recordProposalView } from "@/lib/store";

export async function POST(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const updated = await recordProposalView(slug);
  if (!updated) {
    return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
  }
  return NextResponse.json({
    ok: true,
    viewCount: updated.viewCount,
    status: updated.status,
  });
}
