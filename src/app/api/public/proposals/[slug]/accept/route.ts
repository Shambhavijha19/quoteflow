import { NextResponse } from "next/server";
import { acceptProposal } from "@/lib/store";
import { acceptProposalSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = await request.json();
    const parsed = acceptProposalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid acceptance form." },
        { status: 400 }
      );
    }

    const updated = await acceptProposal(slug, parsed.data);
    return NextResponse.json({ proposal: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unable to accept proposal.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
