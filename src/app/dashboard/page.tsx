import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { DashboardClient } from "@/components/DashboardClient";
import { getSessionUserId } from "@/lib/auth";
import { computeDashboardStats, getUserById, listProposals } from "@/lib/store";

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

export default async function DashboardPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  const user = await getUserById(userId);
  if (!user) redirect("/login");

  const proposals = await listProposals(user.id);
  const stats = computeDashboardStats(proposals);
  const baseUrl = await getServerBaseUrl();

  return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader user={user} />
      <DashboardClient
        initialProposals={proposals}
        initialStats={stats}
        user={user}
        baseUrl={baseUrl}
      />
    </div>
  );
}
