import { notFound } from "next/navigation";
import Link from "next/link";
import { PublicProposalRoom } from "@/components/PublicProposalRoom";
import { getProposalByIdOrSlug } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function PublicProposalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const proposal = await getProposalByIdOrSlug(slug);

  if (!proposal) {
    notFound();
  }

  if (proposal.status === "draft") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">Proposal not published yet</h1>
          <p className="mt-2 text-sm text-slate-500">
            This proposal is still in <strong>Draft</strong> mode. Sign in to the dashboard and click{" "}
            <strong>Publish Live</strong> to make it accessible to clients.
          </p>
          <Link
            href="/login"
            className="mt-5 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return <PublicProposalRoom initialProposal={proposal} />;
}
