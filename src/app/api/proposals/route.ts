import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { computeDashboardStats, createProposal, getUserById, listProposals } from "@/lib/store";
import { createProposalSchema, proposalStatusSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const user = await getUserById(userId);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const rawStatus = searchParams.get("status");
  const parsedStatus = rawStatus && rawStatus !== "all" ? proposalStatusSchema.safeParse(rawStatus) : null;

  const allProposals = await listProposals(user.id);
  const proposals =
    parsedStatus && parsedStatus.success
      ? allProposals.filter((p) => p.status === parsedStatus.data)
      : allProposals;

  return NextResponse.json({
    proposals,
    stats: computeDashboardStats(allProposals),
  });
}

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const user = await getUserById(userId);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = createProposalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid proposal payload.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const proposal = await createProposal({
      workspace: user,
      source: "manual",
      ...parsed.data,
      validUntil: parsed.data.validUntil ?? null,
    });
    return NextResponse.json({ proposal }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create proposal." },
      { status: 500 }
    );
  }
}
