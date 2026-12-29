"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Check,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Printer,
  ShieldCheck,
  Star,
} from "lucide-react";
import {
  calculateProposalTotal,
  formatBillingType,
  formatMoney,
  getDefaultTier,
} from "@/lib/pricing";
import type { Proposal } from "@/lib/types";

export function PublicProposalRoom({ initialProposal }: { initialProposal: Proposal }) {
  const [proposal, setProposal] = useState<Proposal>(initialProposal);
  const defaultTier = useMemo(() => getDefaultTier(initialProposal.tiers), [initialProposal.tiers]);

  const [selectedTierId, setSelectedTierId] = useState<string>(
    initialProposal.acceptance?.selectedTierId ?? defaultTier?.id ?? ""
  );
  const [selectedAddOnIds, setSelectedAddOnIds] = useState<string[]>(
    initialProposal.acceptance?.selectedAddOnIds ?? []
  );

  // Decision modal/panel mode
  const [decisionTab, setDecisionTab] = useState<"accept" | "changes">("accept");
  const [name, setName] = useState(initialProposal.clientName || "");
  const [email, setEmail] = useState(initialProposal.clientEmail || "");
  const [signature, setSignature] = useState("");
  const [note, setNote] = useState("");
  const [changeMessage, setChangeMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const viewRecorded = useRef(false);

  // Record a real view once per load
  useEffect(() => {
    if (viewRecorded.current || proposal.status === "draft") return;
    viewRecorded.current = true;
    fetch(`/api/public/proposals/${proposal.slug}/view`, { method: "POST" }).catch(() => {});
  }, [proposal.slug, proposal.status]);

  const selectedTier = proposal.tiers.find((t) => t.id === selectedTierId) ?? defaultTier;
  const { tierPrice, addOnsTotal, grandTotal, selectedAddOns } = calculateProposalTotal(
    selectedTier,
    proposal.addOns,
    selectedAddOnIds
  );

  function toggleAddOn(id: string) {
    if (proposal.status === "accepted") return;
    setSelectedAddOnIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleAccept(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/public/proposals/${proposal.slug}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          acceptedByName: name,
          acceptedByEmail: email,
          signatureText: signature || name,
          selectedTierId: selectedTier?.id,
          selectedAddOnIds,
          note: note.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to submit acceptance.");
        setSubmitting(false);
        return;
      }
      setProposal(data.proposal);
      setSubmitting(false);
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  async function handleRequestChanges(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/public/proposals/${proposal.slug}/request-changes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestedByName: name,
          requestedByEmail: email,
          message: changeMessage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send feedback.");
        setSubmitting(false);
        return;
      }
      setProposal(data.proposal);
      setSubmitting(false);
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  const isAccepted = proposal.status === "accepted" && Boolean(proposal.acceptance);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Slim Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md no-print">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="text-sm font-bold text-slate-900">{proposal.senderCompany}</span>
            <span className="text-slate-300">×</span>
            <span className="text-sm font-semibold text-indigo-600">{proposal.clientCompany}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / PDF
            </button>
            {!isAccepted && (
              <a
                href="#decision-panel"
                className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Review & Accept
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        {/* Accepted Banner */}
        {isAccepted && proposal.acceptance && (
          <div className="mb-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 shadow-sm print-flat">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-emerald-600" />
                <div>
                  <h2 className="text-lg font-extrabold text-emerald-900">
                    Proposal Accepted & Signed
                  </h2>
                  <p className="mt-0.5 text-sm text-emerald-800">
                    Signed by <strong>{proposal.acceptance.acceptedByName}</strong> ({proposal.acceptance.acceptedByEmail}) on{" "}
                    {new Date(proposal.acceptance.acceptedAt).toLocaleString("en-US", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                </div>
              </div>
              <div className="rounded-xl bg-white px-4 py-2.5 text-right shadow-sm">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Locked Total
                </div>
                <div className="text-xl font-extrabold text-emerald-700">
                  {formatMoney(proposal.acceptance.computedTotal, proposal.currency)}
                </div>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 border-t border-emerald-200/70 pt-3 text-xs text-emerald-900">
              <span>
                <strong>Package:</strong> {proposal.acceptance.selectedTierName}
              </span>
              {proposal.acceptance.selectedAddOnNames.length > 0 && (
                <span>
                  <strong>Add-ons:</strong> {proposal.acceptance.selectedAddOnNames.join(", ")}
                </span>
              )}
              <span>
                <strong>Signature:</strong>{" "}
                <span className="font-serif text-sm italic">{proposal.acceptance.signatureText}</span>
              </span>
            </div>
          </div>
        )}

        {/* Changes Requested Banner */}
        {proposal.status === "changes_requested" && proposal.changeRequest && (
          <div className="mb-8 rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <h2 className="text-sm font-bold text-amber-900">
              Feedback submitted by {proposal.changeRequest.requestedByName}
            </h2>
            <p className="mt-1 text-sm text-amber-800">“{proposal.changeRequest.message}”</p>
            <p className="mt-1 text-xs text-amber-700">
              {proposal.senderCompany} has been notified and can update this live room anytime.
            </p>
          </div>
        )}

        {/* Hero Card */}
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm print-flat">
          <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 px-7 py-10 text-white sm:px-10 sm:py-12">
            <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-indigo-200">
              <span className="rounded-full bg-white/10 px-3 py-1 backdrop-blur">
                Prepared for {proposal.clientCompany}
              </span>
              {proposal.validUntil && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 backdrop-blur">
                  <Calendar className="h-3.5 w-3.5" />
                  Valid until {proposal.validUntil}
                </span>
              )}
            </div>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {proposal.title}
            </h1>
            <p className="mt-3 text-sm text-indigo-100/90">
              Attn: {proposal.clientName} · From {proposal.senderName}, {proposal.senderCompany}
            </p>
          </div>

          <div className="px-7 py-8 sm:px-10">
            <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Executive Summary
            </h2>
            <p className="mt-2.5 max-w-3xl whitespace-pre-line text-base leading-relaxed text-slate-700">
              {proposal.executiveSummary}
            </p>
          </div>
        </section>

        {/* Pricing Tiers */}
        <section className="mt-10">
          <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Choose your package
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {isAccepted
                  ? "This proposal has been accepted with the highlighted option below."
                  : "Click a tier to select it — your total updates instantly."}
              </p>
            </div>
          </div>

          <div
            className={`grid gap-5 ${
              proposal.tiers.length === 1
                ? "max-w-xl"
                : proposal.tiers.length === 2
                ? "md:grid-cols-2"
                : "md:grid-cols-3"
            }`}
          >
            {proposal.tiers.map((tier) => {
              const active = selectedTier?.id === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  disabled={isAccepted}
                  onClick={() => setSelectedTierId(tier.id)}
                  className={`flex flex-col rounded-2xl border p-6 text-left transition print-flat ${
                    active
                      ? "border-indigo-600 bg-white shadow-lg shadow-indigo-500/10 ring-2 ring-indigo-600"
                      : "border-slate-200 bg-white hover:border-indigo-300"
                  } ${isAccepted && !active ? "opacity-60" : ""}`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-base font-bold text-slate-900">{tier.name}</span>
                    {tier.recommended ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                        <Star className="h-2.5 w-2.5 fill-current" /> Recommended
                      </span>
                    ) : active ? (
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    ) : (
                      <span className="h-5 w-5 rounded-full border border-slate-300" />
                    )}
                  </div>
                  {tier.tagline && (
                    <p className="mt-1 text-xs text-slate-500">{tier.tagline}</p>
                  )}
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold tracking-tight text-slate-900">
                      {formatMoney(tier.price, proposal.currency)}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {formatBillingType(tier.billingType)}
                    </span>
                  </div>
                  <ul className="mt-5 flex-1 space-y-2.5 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-700">
                    {tier.deliverables.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>
        </section>

        {/* Optional Add-ons */}
        {proposal.addOns.length > 0 && (
          <section className="mt-10">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">Optional Add-Ons</h2>
            <p className="mt-1 text-sm text-slate-500">
              Include any extras you’d like added to this engagement.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {proposal.addOns.map((addon) => {
                const checked = selectedAddOnIds.includes(addon.id);
                return (
                  <button
                    key={addon.id}
                    type="button"
                    disabled={isAccepted}
                    onClick={() => toggleAddOn(addon.id)}
                    className={`flex items-start justify-between gap-4 rounded-2xl border p-4 text-left transition ${
                      checked
                        ? "border-indigo-500 bg-indigo-50/40 ring-1 ring-indigo-500"
                        : "border-slate-200 bg-white hover:border-indigo-200"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                          checked
                            ? "border-indigo-600 bg-indigo-600 text-white"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5" />}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900">{addon.name}</div>
                        {addon.description && (
                          <div className="mt-0.5 text-xs text-slate-500">{addon.description}</div>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-extrabold text-slate-900">
                        +{formatMoney(addon.price, proposal.currency)}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {formatBillingType(addon.billingType)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Delivery Timeline */}
        {proposal.timeline.length > 0 && (
          <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-7 print-flat">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">Delivery Roadmap</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              {proposal.timeline.map((step, idx) => (
                <div key={step.id} className="relative rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                    <span>Step 0{idx + 1}</span>
                    <span className="text-slate-400">{step.duration}</span>
                  </div>
                  <div className="mt-2 text-sm font-bold text-slate-900">{step.phase}</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{step.outcome}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Terms & Decision Panel */}
        <section
          id="decision-panel"
          className="mt-10 grid gap-6 lg:grid-cols-5"
        >
          {/* Deterministic Summary */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-2 print-flat">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Investment Summary
            </h3>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-700 font-medium">
                  {selectedTier?.name || "Selected Tier"}
                </span>
                <span className="font-bold text-slate-900">
                  {formatMoney(tierPrice, proposal.currency)}
                </span>
              </div>
              {selectedAddOns.map((a) => (
                <div key={a.id} className="flex items-center justify-between text-xs text-slate-600">
                  <span>+ {a.name}</span>
                  <span className="font-semibold">{formatMoney(a.price, proposal.currency)}</span>
                </div>
              ))}
              {addOnsTotal > 0 && (
                <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs text-slate-500">
                  <span>Add-ons subtotal</span>
                  <span>{formatMoney(addOnsTotal, proposal.currency)}</span>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                <span className="text-sm font-bold text-slate-900">Estimated Total</span>
                <span className="text-2xl font-extrabold text-indigo-600">
                  {formatMoney(grandTotal, proposal.currency)}
                </span>
              </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <div>
                <div className="font-bold text-slate-800">Payment Terms</div>
                <p className="mt-0.5 leading-relaxed">{proposal.paymentTerms}</p>
              </div>
              {proposal.notes && (
                <div>
                  <div className="font-bold text-slate-800">Notes</div>
                  <p className="mt-0.5 leading-relaxed">{proposal.notes}</p>
                </div>
              )}
            </div>
          </div>

          {/* Sign-off / Feedback Form */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-3 no-print">
            {isAccepted ? (
              <div className="flex h-full flex-col items-center justify-center py-8 text-center">
                <CheckCircle2 className="h-12 w-12 text-emerald-500" />
                <h3 className="mt-3 text-lg font-bold text-slate-900">Thank you — you’re all set!</h3>
                <p className="mt-1 max-w-sm text-sm text-slate-500">
                  Your approval for <strong>{proposal.acceptance?.selectedTierName}</strong> has been logged for{" "}
                  {proposal.senderCompany}. Use Print / PDF above for your copy.
                </p>
              </div>
            ) : (
              <>
                <div className="mb-5 flex gap-2 rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setDecisionTab("accept");
                      setError(null);
                    }}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                      decisionTab === "accept"
                        ? "bg-white text-indigo-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Accept Proposal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDecisionTab("changes");
                      setError(null);
                    }}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                      decisionTab === "changes"
                        ? "bg-white text-amber-800 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Request Changes
                  </button>
                </div>

                {decisionTab === "accept" ? (
                  <form onSubmit={handleAccept} className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
                        <input
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Your name"
                          className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">Work Email</label>
                        <input
                          required
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@company.com"
                          className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Typed E-Signature
                      </label>
                      <input
                        required
                        value={signature}
                        onChange={(e) => setSignature(e.target.value)}
                        placeholder={name || "Type your full name to sign"}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 font-serif text-base italic outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Optional Kickoff Note / PO Number
                      </label>
                      <input
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="e.g. Ready to start Monday — send invoice to AP."
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
                      />
                    </div>
                    {error && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                        {error}
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          Accept & Confirm ({formatMoney(grandTotal, proposal.currency)})
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleRequestChanges} className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">Your Name</label>
                        <input
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-amber-500"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">Work Email</label>
                        <input
                          required
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        What would you like adjusted?
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={changeMessage}
                        onChange={(e) => setChangeMessage(e.target.value)}
                        placeholder="e.g. Can we adjust the timeline to start next month or swap one deliverable?"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
                      />
                    </div>
                    {error && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                        {error}
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-amber-700 disabled:opacity-60"
                    >
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send Change Request"}
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        </section>

        {/* Built-in viral growth loop badge */}
        <footer className="mt-12 flex flex-col items-center justify-center gap-2 border-t border-slate-200 pt-8 text-center no-print">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs text-slate-500 shadow-xs">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>Powered by</span>
            <Link href="/" className="font-bold text-slate-800 hover:text-indigo-600">
              QuoteFlow
            </Link>
            <span>· Interactive proposals drafted in Claude via MCP (Zero AI inside)</span>
          </div>
        </footer>
      </main>
    </div>
  );
}
