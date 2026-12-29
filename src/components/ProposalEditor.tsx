"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Eye,
  Globe,
  Loader2,
  MessageSquareWarning,
  Plus,
  RotateCcw,
  Save,
  Star,
  Trash2,
} from "lucide-react";
import { formatMoney, formatRelativeDate } from "@/lib/pricing";
import type {
  AddOn,
  BillingType,
  CurrencyCode,
  PricingTier,
  Proposal,
  TimelinePhase,
} from "@/lib/types";
import { CopyButton } from "./CopyButton";
import { StatusBadge } from "./StatusBadge";

const CURRENCIES: CurrencyCode[] = ["USD", "EUR", "GBP", "INR", "SGD", "AUD"];
const BILLING_TYPES: Array<{ value: BillingType; label: string }> = [
  { value: "one_time", label: "One-time" },
  { value: "monthly", label: "Monthly" },
  { value: "milestone", label: "Per milestone" },
];

export function ProposalEditor({
  initialProposal,
  baseUrl,
}: {
  initialProposal: Proposal;
  baseUrl: string;
}) {
  const router = useRouter();
  const [proposal, setProposal] = useState<Proposal>(initialProposal);
  const [title, setTitle] = useState(initialProposal.title);
  const [clientName, setClientName] = useState(initialProposal.clientName);
  const [clientCompany, setClientCompany] = useState(initialProposal.clientCompany);
  const [clientEmail, setClientEmail] = useState(initialProposal.clientEmail);
  const [senderName, setSenderName] = useState(initialProposal.senderName);
  const [senderCompany, setSenderCompany] = useState(initialProposal.senderCompany);
  const [executiveSummary, setExecutiveSummary] = useState(initialProposal.executiveSummary);
  const [currency, setCurrency] = useState<CurrencyCode>(initialProposal.currency);
  const [validUntil, setValidUntil] = useState(initialProposal.validUntil ?? "");
  const [paymentTerms, setPaymentTerms] = useState(initialProposal.paymentTerms);
  const [notes, setNotes] = useState(initialProposal.notes);
  const [tiers, setTiers] = useState<PricingTier[]>(initialProposal.tiers);
  const [addOns, setAddOns] = useState<AddOn[]>(initialProposal.addOns);
  const [timeline, setTimeline] = useState<TimelinePhase[]>(initialProposal.timeline);

  const [saving, setSaving] = useState(false);
  const [togglingStatus, setTogglingStatus] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const publicUrl = `${baseUrl}/p/${proposal.slug}`;

  function flash(msg: string) {
    setNotice(msg);
    setTimeout(() => setNotice(null), 2600);
  }

  function buildPatchPayload(extra?: Record<string, unknown>) {
    return {
      title,
      clientName,
      clientCompany,
      clientEmail,
      senderName,
      senderCompany,
      executiveSummary,
      currency,
      validUntil: validUntil.trim() || null,
      paymentTerms,
      notes,
      tiers: tiers.map((t) => ({
        ...t,
        price: Number(t.price) || 0,
        deliverables: t.deliverables.map((d) => d.trim()).filter(Boolean),
      })),
      addOns: addOns.map((a) => ({
        ...a,
        price: Number(a.price) || 0,
      })),
      timeline,
      ...extra,
    };
  }

  async function saveChanges(extra?: Record<string, unknown>, successMsg = "Changes saved.") {
    setError(null);
    setSaving(true);
    try {
      const cleanedTiers = tiers.map((t) => ({
        ...t,
        deliverables: t.deliverables.map((d) => d.trim()).filter(Boolean),
      }));
      if (cleanedTiers.length === 0 || cleanedTiers.some((t) => t.deliverables.length === 0)) {
        setError("Each pricing tier must have at least one deliverable.");
        setSaving(false);
        return false;
      }

      const res = await fetch(`/api/proposals/${proposal.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPatchPayload({ tiers: cleanedTiers, ...extra })),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save changes.");
        setSaving(false);
        return false;
      }
      setProposal(data.proposal);
      setTiers(data.proposal.tiers);
      setAddOns(data.proposal.addOns);
      setTimeline(data.proposal.timeline);
      flash(successMsg);
      router.refresh();
      setSaving(false);
      return true;
    } catch {
      setError("Network error while saving.");
      setSaving(false);
      return false;
    }
  }

  async function togglePublish() {
    setTogglingStatus(true);
    const nextStatus = proposal.status === "draft" ? "published" : "draft";
    await saveChanges(
      { status: nextStatus },
      nextStatus === "published"
        ? "Proposal is now LIVE! Share the link with your client."
        : "Proposal moved back to Draft."
    );
    setTogglingStatus(false);
  }

  async function handleResetDecision() {
    if (!window.confirm("Clear the client's acceptance/feedback and reopen this proposal for review?")) return;
    await saveChanges({ resetClientDecision: true, status: "published" }, "Client decision cleared. Proposal reopened.");
  }

  // Tier helpers
  function updateTier(idx: number, patch: Partial<PricingTier>) {
    setTiers((prev) =>
      prev.map((t, i) => {
        if (patch.recommended === true) {
          return i === idx ? { ...t, ...patch, recommended: true } : { ...t, recommended: false };
        }
        return i === idx ? { ...t, ...patch } : t;
      })
    );
  }

  function addTier() {
    setTiers((prev) => [
      ...prev,
      {
        id: `tier-${Date.now().toString(36)}`,
        name: `Option ${prev.length + 1}`,
        tagline: "Tailored scope & deliverables",
        price: 5000,
        billingType: "one_time",
        recommended: prev.length === 0,
        deliverables: ["Core scope deliverable"],
      },
    ]);
  }

  function removeTier(idx: number) {
    if (tiers.length <= 1) return;
    setTiers((prev) => prev.filter((_, i) => i !== idx));
  }

  // Add-on helpers
  function updateAddOn(idx: number, patch: Partial<AddOn>) {
    setAddOns((prev) => prev.map((a, i) => (i === idx ? { ...a, ...patch } : a)));
  }

  function addAddOn() {
    setAddOns((prev) => [
      ...prev,
      {
        id: `addon-${Date.now().toString(36)}`,
        name: "Optional Add-on",
        description: "Describe the extra value this adds.",
        price: 1000,
        billingType: "one_time",
      },
    ]);
  }

  // Timeline helpers
  function updatePhase(idx: number, patch: Partial<TimelinePhase>) {
    setTimeline((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  }

  function addPhase() {
    setTimeline((prev) => [
      ...prev,
      {
        id: `tl-${Date.now().toString(36)}`,
        phase: `Phase ${prev.length + 1}`,
        duration: "1 week",
        outcome: "Key milestone achieved and reviewed.",
      },
    ]);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {/* Top Action Bar */}
      <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={proposal.status} />
              {proposal.source === "mcp" && (
                <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">
                  Drafted by Claude (MCP)
                </span>
              )}
              <span className="text-xs text-slate-400">
                Updated {formatRelativeDate(proposal.updatedAt)}
              </span>
            </div>
            <h1 className="mt-1 truncate text-lg font-bold text-slate-900">{title || "Untitled Proposal"}</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => saveChanges()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save Changes
          </button>
          <button
            type="button"
            onClick={togglePublish}
            disabled={saving || togglingStatus}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition disabled:opacity-60 ${
              proposal.status === "draft"
                ? "bg-indigo-600 text-white shadow-sm hover:bg-indigo-700"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            {proposal.status === "draft" ? "Publish Live" : "Revert to Draft"}
          </button>
          {proposal.status !== "draft" && (
            <>
              <CopyButton text={publicUrl} label="Copy Live Link" className="py-2" />
              <Link
                href={`/p/${proposal.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Live Room
              </Link>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          {notice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Editor (2 cols) */}
        <div className="space-y-6 lg:col-span-2">
          {/* Overview & Client Info */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
              Overview & Client Details
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Proposal Title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Client Company</label>
                <input
                  value={clientCompany}
                  onChange={(e) => setClientCompany(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Client Contact Name</label>
                <input
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Client Email</label>
                <input
                  type="email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="client@company.com"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Currency</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Valid Until</label>
                  <input
                    type="date"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Executive Summary</label>
                <textarea
                  rows={4}
                  value={executiveSummary}
                  onChange={(e) => setExecutiveSummary(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Prepared By (Name)</label>
                <input
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Your Company</label>
                <input
                  value={senderCompany}
                  onChange={(e) => setSenderCompany(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </section>

          {/* Pricing Tiers */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                  Interactive Pricing Tiers
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Clients can switch between these options in the live room.
                </p>
              </div>
              <button
                type="button"
                onClick={addTier}
                disabled={tiers.length >= 5}
                className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Tier
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {tiers.map((tier, idx) => (
                <div
                  key={tier.id}
                  className={`rounded-xl border p-4 ${
                    tier.recommended ? "border-indigo-300 bg-indigo-50/30" : "border-slate-200 bg-slate-50/50"
                  }`}
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => updateTier(idx, { recommended: true })}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                        tier.recommended
                          ? "bg-indigo-600 text-white"
                          : "border border-slate-200 bg-white text-slate-600 hover:border-indigo-300"
                      }`}
                    >
                      <Star className={`h-3 w-3 ${tier.recommended ? "fill-current" : ""}`} />
                      {tier.recommended ? "Recommended" : "Mark Recommended"}
                    </button>
                    {tiers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeTier(idx)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-4">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">Tier Name</label>
                      <input
                        value={tier.name}
                        onChange={(e) => updateTier(idx, { name: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">Price ({currency})</label>
                      <input
                        type="number"
                        min="0"
                        value={tier.price}
                        onChange={(e) => updateTier(idx, { price: Number(e.target.value) })}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">Billing</label>
                      <select
                        value={tier.billingType}
                        onChange={(e) => updateTier(idx, { billingType: e.target.value as BillingType })}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-indigo-500"
                      >
                        {BILLING_TYPES.map((b) => (
                          <option key={b.value} value={b.value}>
                            {b.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-4">
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">Tagline</label>
                      <input
                        value={tier.tagline}
                        onChange={(e) => updateTier(idx, { tagline: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Deliverables (one per line)
                      </label>
                      <textarea
                        rows={3}
                        value={tier.deliverables.join("\n")}
                        onChange={(e) =>
                          updateTier(idx, { deliverables: e.target.value.split("\n") })
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs leading-relaxed outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Optional Add-ons */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                  Optional Add-Ons
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Toggleable extras — totals recalculate deterministically in real time.
                </p>
              </div>
              <button
                type="button"
                onClick={addAddOn}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Optional Extra
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {addOns.length === 0 ? (
                <p className="text-xs text-slate-400">No optional add-ons yet.</p>
              ) : (
                addOns.map((addon, idx) => (
                  <div key={addon.id} className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 sm:grid-cols-12">
                    <input
                      value={addon.name}
                      onChange={(e) => updateAddOn(idx, { name: e.target.value })}
                      placeholder="Add-on name"
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold outline-none sm:col-span-4"
                    />
                    <input
                      type="number"
                      min="0"
                      value={addon.price}
                      onChange={(e) => updateAddOn(idx, { price: Number(e.target.value) })}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold outline-none sm:col-span-2"
                    />
                    <select
                      value={addon.billingType}
                      onChange={(e) => updateAddOn(idx, { billingType: e.target.value as BillingType })}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs outline-none sm:col-span-2"
                    >
                      {BILLING_TYPES.map((b) => (
                        <option key={b.value} value={b.value}>
                          {b.label}
                        </option>
                      ))}
                    </select>
                    <input
                      value={addon.description}
                      onChange={(e) => updateAddOn(idx, { description: e.target.value })}
                      placeholder="Short description"
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none sm:col-span-3"
                    />
                    <button
                      type="button"
                      onClick={() => setAddOns((prev) => prev.filter((_, i) => i !== idx))}
                      className="inline-flex items-center justify-center rounded-lg text-rose-500 hover:bg-rose-50 sm:col-span-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Timeline & Terms */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                Delivery Timeline & Terms
              </h2>
              <button
                type="button"
                onClick={addPhase}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Phase
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {timeline.map((phase, idx) => (
                <div key={phase.id} className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 sm:grid-cols-12">
                  <input
                    value={phase.phase}
                    onChange={(e) => updatePhase(idx, { phase: e.target.value })}
                    placeholder="Phase title"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold outline-none sm:col-span-4"
                  />
                  <input
                    value={phase.duration}
                    onChange={(e) => updatePhase(idx, { duration: e.target.value })}
                    placeholder="e.g. 2 weeks"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none sm:col-span-2"
                  />
                  <input
                    value={phase.outcome}
                    onChange={(e) => updatePhase(idx, { outcome: e.target.value })}
                    placeholder="Outcome / milestone"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none sm:col-span-5"
                  />
                  <button
                    type="button"
                    onClick={() => setTimeline((prev) => prev.filter((_, i) => i !== idx))}
                    className="inline-flex items-center justify-center rounded-lg text-rose-500 hover:bg-rose-50 sm:col-span-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-5 grid gap-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Payment Terms</label>
                <input
                  value={paymentTerms}
                  onChange={(e) => setPaymentTerms(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Additional Notes / Assumptions</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right Sidebar: Live Share + Acceptance + Audit Log */}
        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Live Client Link
            </h3>
            {proposal.status === "draft" ? (
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                This proposal is currently a <strong>Draft</strong>. Publish it to activate the
                interactive client approval room at{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">
                  /p/{proposal.slug}
                </code>
                .
              </p>
            ) : (
              <div className="mt-2 space-y-3">
                <code className="block break-all rounded-xl border border-indigo-100 bg-indigo-50/70 p-2.5 font-mono text-[11px] text-indigo-800">
                  {publicUrl}
                </code>
                <div className="flex gap-2">
                  <CopyButton text={publicUrl} label="Copy" className="flex-1 py-2" />
                  <Link
                    href={`/p/${proposal.slug}`}
                    target="_blank"
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Preview
                  </Link>
                </div>
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <Eye className="h-3.5 w-3.5" /> Views
                </div>
                <div className="mt-1 text-xl font-extrabold text-slate-900">{proposal.viewCount}</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-[11px] font-semibold text-slate-500">Last Viewed</div>
                <div className="mt-1 text-xs font-bold text-slate-800">
                  {formatRelativeDate(proposal.lastViewedAt)}
                </div>
              </div>
            </div>
          </div>

          {/* Client Decision Box */}
          {proposal.acceptance && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
              <div className="flex items-center gap-2 text-emerald-800">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <h3 className="text-sm font-bold">Proposal Accepted!</h3>
              </div>
              <div className="mt-3 space-y-1.5 text-xs text-emerald-950">
                <div>
                  <strong>Signed by:</strong> {proposal.acceptance.acceptedByName} (
                  {proposal.acceptance.acceptedByEmail})
                </div>
                <div>
                  <strong>Tier:</strong> {proposal.acceptance.selectedTierName}
                </div>
                {proposal.acceptance.selectedAddOnNames.length > 0 && (
                  <div>
                    <strong>Add-ons:</strong> {proposal.acceptance.selectedAddOnNames.join(", ")}
                  </div>
                )}
                <div className="pt-1 text-base font-extrabold text-emerald-700">
                  Total: {formatMoney(proposal.acceptance.computedTotal, proposal.currency)}
                </div>
                {proposal.acceptance.note && (
                  <p className="mt-2 rounded-lg bg-white/80 p-2.5 italic text-slate-700">
                    “{proposal.acceptance.note}”
                  </p>
                )}
                <div className="pt-1 text-[11px] text-emerald-700">
                  Signature: <span className="font-serif text-sm italic">{proposal.acceptance.signatureText}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleResetDecision}
                className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reopen for Review
              </button>
            </div>
          )}

          {proposal.changeRequest && proposal.status === "changes_requested" && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <div className="flex items-center gap-2 text-amber-900">
                <MessageSquareWarning className="h-5 w-5 text-amber-600" />
                <h3 className="text-sm font-bold">Client Requested Changes</h3>
              </div>
              <p className="mt-2 text-xs text-amber-900">
                <strong>{proposal.changeRequest.requestedByName}</strong> ({proposal.changeRequest.requestedByEmail})
              </p>
              <p className="mt-2 rounded-lg bg-white p-3 text-xs leading-relaxed text-slate-800">
                “{proposal.changeRequest.message}”
              </p>
              <button
                type="button"
                onClick={handleResetDecision}
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Mark Addressed & Republish
              </button>
            </div>
          )}

          {/* Audit Trail */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Activity & Audit Log
            </h3>
            <ul className="mt-3 space-y-3">
              {[...proposal.activity].reverse().map((event) => (
                <li key={event.id} className="border-l-2 border-indigo-200 pl-3">
                  <div className="text-xs font-semibold text-slate-800">{event.actor}</div>
                  <div className="mt-0.5 text-xs text-slate-600">{event.summary}</div>
                  <div className="mt-0.5 text-[10px] text-slate-400">
                    {formatRelativeDate(event.timestamp)}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
