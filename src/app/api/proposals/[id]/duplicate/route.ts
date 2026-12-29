import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { createProposal, getProposalByIdOrSlug, getUserById } from "@/lib/store";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = await getUserById(userId);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const original = await getProposalByIdOrSlug(id, userId);
  if (!original) return NextResponse.json({ error: "Proposal not found." }, { status: 404 });

  const duplicate = await createProposal({
    workspace: user,
    source: "manual",
    title: `${original.title} (Copy)`,
    clientName: original.clientName,
    clientCompany: original.clientCompany,
    clientEmail: original.clientEmail,
    senderName: original.senderName,
    senderCompany: original.senderCompany,
    executiveSummary: original.executiveSummary,
    currency: original.currency,
    validUntil: original.validUntil,
    paymentTerms: original.paymentTerms,
    notes: original.notes,
    tiers: original.tiers.map(({ id: _id, ...rest }) => rest),
    addOns: original.addOns.map(({ id: _id, ...rest }) => rest),
    timeline: original.timeline.map(({ id: _id, ...rest }) => rest),
    publishImmediately: false,
  });

  return NextResponse.json({ proposal: duplicate }, { status: 201 });
}
