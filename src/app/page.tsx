import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  FileEdit,
  Globe,
  PlugZap,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { ensureStoreReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await ensureStoreReady().catch(() => {});

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo href="/" subtitle />
          <nav className="flex items-center gap-2 sm:gap-4">
            <Link
              href="/p/acme-redesign-2026"
              className="hidden text-sm font-medium text-slate-600 transition hover:text-slate-900 sm:inline-block"
            >
              Live Sample
            </Link>
            <Link
              href="/connect"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              <PlugZap className="h-4 w-4 text-indigo-600" />
              MCP Setup
            </Link>
            <Link
              href="/login"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-500/20 transition hover:bg-indigo-700"
            >
              Open App
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(79,70,229,0.12),transparent)]" />
        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-3.5 py-1 text-xs font-semibold text-indigo-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Zero AI inside QuoteFlow · Runs on your own Claude plan via MCP
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl">
              Claude drafts the proposal.
              <br />
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                QuoteFlow closes the deal.
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-600">
              Paste messy client emails or call notes into Claude. In seconds, QuoteFlow turns them
              into a live, interactive approval room with selectable pricing tiers, optional add-ons,
              view tracking, and one-click client acceptance.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/login"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:bg-indigo-700 sm:w-auto"
              >
                Try the Demo Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/p/acme-redesign-2026"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
              >
                <Globe className="h-4 w-4 text-indigo-600" />
                View Live Client Room
              </Link>
            </div>
            <p className="mt-4 text-xs text-slate-500">
              Reviewer demo login:{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700">
                demo@quoteflow.app
              </code>{" "}
              /{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700">
                QuoteFlowDemo!2026
              </code>
            </p>
          </div>

          {/* 4-Step Architecture Flow */}
          <div className="mt-16 grid gap-4 md:grid-cols-4">
            {[
              {
                step: "01",
                icon: Sparkles,
                title: "Ask Claude",
                desc: "Drop messy call notes, emails, or an RFP PDF into Claude. Your existing Claude plan pays for the thinking.",
                accent: "text-amber-600 bg-amber-50 border-amber-200",
              },
              {
                step: "02",
                icon: PlugZap,
                title: "Sent via MCP",
                desc: "Claude calls create_proposal on QuoteFlow's stateless MCP endpoint with structured tiers, add-ons, and timeline.",
                accent: "text-indigo-600 bg-indigo-50 border-indigo-200",
              },
              {
                step: "03",
                icon: FileEdit,
                title: "Edit & Publish",
                desc: "Review every word, tweak prices, add or remove deliverables, and publish to a permanent shareable link.",
                accent: "text-violet-600 bg-violet-50 border-violet-200",
              },
              {
                step: "04",
                icon: CheckCircle2,
                title: "Live Acceptance",
                desc: "Clients toggle tiers & add-ons with instant math, see updates live, and sign off — no Claude account needed.",
                accent: "text-emerald-600 bg-emerald-50 border-emerald-200",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="relative rounded-2xl border border-slate-200 bg-slate-50/70 p-5 transition hover:border-indigo-200 hover:bg-white hover:shadow-sm"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${item.accent}`}>
                    <item.icon className="h-4.5 w-4.5" />
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-400">{item.step}</span>
                </div>
                <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why you need QuoteFlow, not just Claude */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Why not just paste a Claude chat?
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Everything Claude can’t do after the chat ends
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              Claude is unbeatable at turning raw discovery notes into sharp copy. But a chat message
              isn’t a deal room. QuoteFlow keeps the proposal live on the internet, deterministic,
              editable, and auditable — while charging you $0 in AI token markup.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-slate-700">
              {[
                { icon: Globe, text: "Permanent branded client link (/p/your-deal) — mobile & print ready" },
                { icon: Eye, text: "Real view tracking & live status pipeline (Draft → Viewed → Accepted)" },
                { icon: TrendingUp, text: "Interactive pricing tiers & add-ons with deterministic live totals" },
                { icon: ShieldCheck, text: "Client sign-off receipt + change-request inbox saved in Postgres" },
              ].map((row) => (
                <li key={row.text} className="flex items-start gap-2.5">
                  <row.icon className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  <span>{row.text}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Cost Architecture
                </p>
                <h3 className="text-lg font-bold text-slate-900">Zero-AI Unit Economics</h3>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                95%+ Margin
              </span>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="text-slate-600">OpenAI / Anthropic API spend</span>
                <span className="font-mono font-bold text-emerald-600">$0.00 / customer</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="text-slate-600">Hosting + Postgres per active team</span>
                <span className="font-mono font-semibold text-slate-800">~$0.10 / month</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="text-slate-600">Typical competitor (Proposify / PandaDoc)</span>
                <span className="font-mono font-semibold text-slate-500 line-through">$35–$49 / mo</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3">
                <span className="font-semibold text-indigo-900">QuoteFlow Starter / Agency</span>
                <span className="font-mono font-bold text-indigo-700">$19 – $49 / mo</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Simple pricing. No token fees.
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Built for freelancers, dev shops, and B2B agencies who already pay for Claude.
            </p>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              {
                name: "Free",
                price: "$0",
                sub: "Forever · 3 live rooms",
                highlight: false,
                features: [
                  "Claude MCP connector",
                  "Interactive tiers & add-ons",
                  "Client acceptance & view tracking",
                  "“Powered by QuoteFlow” footer badge",
                ],
              },
              {
                name: "Solo",
                price: "$19",
                sub: "per month · Unlimited rooms",
                highlight: true,
                features: [
                  "Everything in Free",
                  "Remove QuoteFlow branding",
                  "Custom validity & payment terms",
                  "Duplicate & template workflows",
                ],
              },
              {
                name: "Agency",
                price: "$49",
                sub: "per month · Up to 5 seats",
                highlight: false,
                features: [
                  "Everything in Solo",
                  "Multi-currency pipeline analytics",
                  "Team workspaces & audit logs",
                  "Priority email support",
                ],
              },
            ].map((plan) => (
              <div
                key={plan.name}
                className={`rounded-2xl border p-6 ${
                  plan.highlight
                    ? "border-indigo-500 bg-indigo-50/30 shadow-md shadow-indigo-500/10 ring-1 ring-indigo-500"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900">{plan.name}</h3>
                  {plan.highlight && (
                    <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      Most popular
                    </span>
                  )}
                </div>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-slate-900">{plan.price}</span>
                  <span className="text-xs font-medium text-slate-500">{plan.sub}</span>
                </div>
                <ul className="mt-5 space-y-2.5 text-sm text-slate-600">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/login"
                  className={`mt-6 inline-flex w-full items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                    plan.highlight
                      ? "bg-indigo-600 text-white hover:bg-indigo-700"
                      : "border border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  Get Started
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-slate-50 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-700">QuoteFlow</span>
            <span>·</span>
            <span>Built with zero AI keys inside the app (Model Context Protocol).</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/connect" className="hover:text-slate-900">
              MCP Endpoint & Guide
            </Link>
            <Link href="/login" className="hover:text-slate-900">
              Dashboard Login
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
