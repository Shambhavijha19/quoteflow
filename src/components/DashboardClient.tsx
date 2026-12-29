"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  FileEdit,
  FilePlus2,
  Loader2,
  PlugZap,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { formatMoney, formatRelativeDate, getProposalHeadlineValue } from "@/lib/pricing";
import type { DashboardStats, Proposal, ProposalStatus, PublicUser } from "@/lib/types";
import { CopyButton } from "./CopyButton";
import { StatusBadge } from "./StatusBadge";

const FILTER_TABS: Array<{ key: "all" | ProposalStatus; label: string }> = [
  { key: "all", label: "All" },
  { key: "draft", label: "Drafts" },
  { key: "published", label: "Published" },
  { key: "viewed", label: "Viewed" },
  { key: "accepted", label: "Accepted" },
  { key: "changes_requested", label: "Changes Requested" },
];

export function DashboardClient({
  initialProposals,
  initialStats,
  user,
  baseUrl,
}: {
  initialProposals: Proposal[];
  initialStats: DashboardStats;
  user: PublicUser;
  baseUrl: string;
}) {
  const router = useRouter();
  const [proposals, setProposals] = useState<Proposal[]>(initialProposals);
  const [stats, setStats] = useState<DashboardStats>(initialStats);
  const [activeTab, setActiveTab] = useState<"all" | ProposalStatus>("all");
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const mcpUrl = `${baseUrl}/api/mcp/${user.mcpToken}`;

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  async function refreshList() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/proposals", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setProposals(data.proposals);
        setStats(data.stats);
        showToast("Synced latest activity.");
      }
    } finally {
      setRefreshing(false);
    }
  }

  async function handleCreateBlank() {
    setCreating(true);
    try {
      const res = await fetch("/api/proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "New Client Proposal",
          clientName: "Decision Maker",
          clientCompany: "Client Co",
          clientEmail: "",
          executiveSummary:
            "Outline the client's core goal, scope of work, and expected business outcome here.",
          currency: "USD",
          paymentTerms: "50% upon acceptance, 50% on final delivery. Net 14 days.",
          notes: "",
          tiers: [
            {
              name: "Standard",
              tagline: "Core deliverables & handoff",
              price: 4500,
              billingType: "one_time",
              recommended: true,
              deliverables: ["Discovery & alignment kickoff", "Core deliverable build", "Review & final handoff"],
            },
            {
              name: "Growth",
              tagline: "Expanded scope + priority support",
              price: 8500,
              billingType: "one_time",
              recommended: false,
              deliverables: ["Everything in Standard", "Additional iterations & QA", "30 days post-launch support"],
            },
          ],
          addOns: [],
          timeline: [
            { phase: "Week 1 — Kickoff", duration: "1 week", outcome: "Requirements locked and plan approved." },
          ],
          publishImmediately: false,
        }),
      });
      if (!res.ok) {
        showToast("Could not create proposal.");
        setCreating(false);
        return;
      }
      const data = await res.json();
      router.push(`/dashboard/proposals/${data.proposal.id}`);
    } catch {
      showToast("Network error.");
      setCreating(false);
    }
  }

  async function handleDuplicate(id: string) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/proposals/${id}/duplicate`, { method: "POST" });
      if (res.ok) {
        await refreshList();
        showToast("Duplicated proposal as a new draft.");
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string, title: string) {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/proposals/${id}`, { method: "DELETE" });
      if (res.ok) {
        await refreshList();
        showToast("Proposal deleted.");
      }
    } finally {
      setBusyId(null);
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return proposals.filter((p) => {
      if (activeTab !== "all" && p.status !== activeTab) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.clientCompany.toLowerCase().includes(q) ||
        p.clientName.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
      );
    });
  }, [proposals, activeTab, query]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Proposals</h1>
          <p className="mt-1 text-sm text-slate-500">
            Draft in Claude via MCP, refine pricing here, and send live interactive approval rooms.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={refreshList}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            onClick={handleCreateBlank}
            disabled={creating}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FilePlus2 className="h-3.5 w-3.5" />}
            New Proposal
          </button>
        </div>
      </div>

      {/* MCP Quick Connect Bar */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50 via-white to-violet-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <PlugZap className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-slate-900">Your Claude MCP Connector</span>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                Zero AI Inside
              </span>
            </div>
            <code className="mt-1 block break-all font-mono text-xs text-indigo-700">{mcpUrl}</code>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <CopyButton text={mcpUrl} label="Copy MCP URL" />
          <Link
            href="/connect"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            Setup Guide
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Pipeline Value</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">
            {formatMoney(stats.pipelineValue, stats.primaryCurrency)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {stats.activeCount} active · {stats.draftCount} draft(s)
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Accepted Revenue</p>
          <p className="mt-1.5 text-2xl font-bold text-emerald-600">
            {formatMoney(stats.acceptedValue, stats.primaryCurrency)}
          </p>
          <p className="mt-1 text-xs text-slate-500">{stats.acceptedCount} deal(s) signed off</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Acceptance Rate</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">{stats.acceptanceRate}%</p>
          <p className="mt-1 text-xs text-slate-500">Across published proposals</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Client Views</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">{stats.totalViews}</p>
          <p className="mt-1 text-xs text-slate-500">Live room visits tracked</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_TABS.map((tab) => {
            const count =
              tab.key === "all"
                ? proposals.length
                : proposals.filter((p) => p.status === tab.key).length;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {tab.label} <span className={active ? "text-slate-300" : "text-slate-400"}>({count})</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search client or title..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
      </div>

      {/* Proposals List */}
      <div className="mt-4 space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Sparkles className="mx-auto h-8 w-8 text-indigo-400" />
            <h3 className="mt-3 text-sm font-bold text-slate-900">No proposals match yet</h3>
            <p className="mt-1 text-xs text-slate-500">
              Ask Claude to create a proposal via MCP, or click “New Proposal” to draft one manually.
            </p>
          </div>
        ) : (
          filtered.map((p) => {
            const value = getProposalHeadlineValue(p);
            const publicUrl = `${baseUrl}/p/${p.slug}`;
            return (
              <div
                key={p.id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-indigo-200 hover:shadow-sm lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={p.status} />
                    {p.source === "mcp" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700 border border-violet-200">
                        <PlugZap className="h-3 w-3" />
                        Claude MCP
                      </span>
                    )}
                    <span className="text-xs text-slate-400">
                      Updated {formatRelativeDate(p.updatedAt)}
                    </span>
                  </div>
                  <Link
                    href={`/dashboard/proposals/${p.id}`}
                    className="mt-2 block truncate text-base font-bold text-slate-900 hover:text-indigo-600"
                  >
                    {p.title}
                  </Link>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span>
                      Client: <strong className="font-semibold text-slate-700">{p.clientCompany}</strong> ({p.clientName})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5 text-slate-400" />
                      {p.viewCount} view{p.viewCount === 1 ? "" : "s"}
                    </span>
                    <span>
                      {p.tiers.length} tier{p.tiers.length === 1 ? "" : "s"} · {p.addOns.length} add-on
                      {p.addOns.length === 1 ? "" : "s"}
                    </span>
                  </div>
                  {p.acceptance && (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      Accepted by {p.acceptance.acceptedByName} · {p.acceptance.selectedTierName}
                    </div>
                  )}
                  {p.changeRequest && p.status === "changes_requested" && (
                    <div className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900">
                      <strong>Feedback from {p.changeRequest.requestedByName}:</strong> “{p.changeRequest.message}”
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 lg:flex-nowrap lg:justify-end">
                  <div className="mr-2 text-left lg:text-right">
                    <div className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                      {p.acceptance ? "Signed Value" : "Recommended"}
                    </div>
                    <div className="text-lg font-extrabold text-slate-900">
                      {formatMoney(value, p.currency)}
                    </div>
                  </div>
                  <Link
                    href={`/dashboard/proposals/${p.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                  >
                    <FileEdit className="h-3.5 w-3.5" />
                    Edit
                  </Link>
                  {p.status !== "draft" && (
                    <Link
                      href={`/p/${p.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Live
                    </Link>
                  )}
                  {p.status !== "draft" && (
                    <CopyButton text={publicUrl} label="Link" className="py-2" />
                  )}
                  <button
                    onClick={() => handleDuplicate(p.id)}
                    disabled={busyId === p.id}
                    title="Duplicate proposal"
                    className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(p.id, p.title)}
                    disabled={busyId === p.id}
                    title="Delete proposal"
                    className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
