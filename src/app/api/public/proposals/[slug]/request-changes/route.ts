import { NextResponse } from "next/server";
import { requestProposalChanges } from "@/lib/store";
import { requestChangesSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = await request.json();
    const parsed = requestChangesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid feedback form." },
        { status: 400 }
      );
    }

    const updated = await requestProposalChanges(slug, parsed.data);
    return NextResponse.json({ proposal: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unable to submit feedback.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
