import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { ProposalEditor } from "@/components/ProposalEditor";
import { getSessionUserId } from "@/lib/auth";
import { getProposalByIdOrSlug, getUserById } from "@/lib/store";

export const dynamic = "force-dynamic";

async function getServerBaseUrl(): Promise<string> {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  }
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const proto = h.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export default async function EditProposalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  const user = await getUserById(userId);
  if (!user) redirect("/login");

  const { id } = await params;
  const proposal = await getProposalByIdOrSlug(id, user.id);
  if (!proposal) notFound();

  const baseUrl = await getServerBaseUrl();

  return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader user={user} />
      <ProposalEditor initialProposal={proposal} baseUrl={baseUrl} />
    </div>
  );
}
