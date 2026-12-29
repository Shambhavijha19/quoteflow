import { headers } from "next/headers";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  PlugZap,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { CopyButton } from "@/components/CopyButton";
import { getSessionUserId } from "@/lib/auth";
import { DEMO_MCP_TOKEN, getDemoUser, getUserById } from "@/lib/store";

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

const SAMPLE_PROMPTS = [
  {
    title: "1. Draft from a messy client email (Main Demo)",
    prompt: `Use QuoteFlow to create a proposal from this email:

"Hey, loved our chat! We're Helios Labs (contact: Sarah Lin, sarah@helioslabs.io). We need help rebuilding our B2B billing portal and invoice export workflow over 6 weeks. Budget is flexible—give us a lean option, a full redesign+build option, and an enterprise option with Slack alerts. Also quote optional data migration ($2,500) and a staff training workshop ($1,200). 50% upfront, 50% on launch."

Keep it as a Draft first so I can review and edit it in QuoteFlow.`,
  },
  {
    title: "2. Edit an existing proposal's pricing",
    prompt: `List my QuoteFlow proposals, then update the Helios Labs proposal to discount the recommended tier by $1,000 and add a note saying "10% early-kickoff discount applied if signed within 7 days."`,
  },
  {
    title: "3. Publish & check live engagement",
    prompt: `Publish my Helios Labs proposal in QuoteFlow and give me the public link. Later, check its view count and whether the client accepted it.`,
  },
];

const MCP_TOOLS = [
  {
    name: "create_proposal",
    desc: "Creates a new interactive proposal with pricing tiers, deliverables, optional add-ons, timeline, and terms. Returns both the Edit URL and Public Client URL.",
  },
  {
    name: "list_proposals",
    desc: "Lists all proposals in the workspace with optional status filtering (draft, published, viewed, accepted, changes_requested).",
  },
  {
    name: "get_proposal",
    desc: "Retrieves the full structured contents and client decision record of any proposal by id or slug.",
  },
  {
    name: "update_proposal",
    desc: "Edits any field of an existing proposal — pricing tiers, deliverables, add-ons, summary, timeline, or status.",
  },
  {
    name: "publish_proposal",
    desc: "Toggles a proposal live (published=true) or reverts it back to Draft (published=false).",
  },
  {
    name: "get_proposal_activity",
    desc: "Returns real-time view counts, last viewed timestamp, acceptance signature details, and change-request feedback.",
  },
];

export default async function ConnectPage() {
  const userId = await getSessionUserId();
  const user = userId ? await getUserById(userId) : null;
  const demoUser = !user ? await getDemoUser() : null;
  const activeToken = user?.mcpToken ?? demoUser?.mcpToken ?? DEMO_MCP_TOKEN;
  const baseUrl = await getServerBaseUrl();
  const mcpUrl = `${baseUrl}/api/mcp/${activeToken}`;

  const desktopConfig = JSON.stringify(
    {
      mcpServers: {
        quoteflow: {
          command: "npx",
          args: ["-y", "mcp-remote", mcpUrl],
        },
      },
    },
    null,
    2
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader user={user} />

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          <ShieldCheck className="h-3.5 w-3.5" />
          Zero AI keys inside QuoteFlow · Stateless Streamable HTTP MCP
        </div>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">
          Connect QuoteFlow to Claude
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Plug this single MCP URL into Claude. Your own Claude plan does 100% of the reading,
          reasoning, and writing — QuoteFlow handles saving, editing, live hosting, math, view
          tracking, and client acceptance.
        </p>

        {/* MCP URL Box */}
        <section className="mt-6 rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600">
                <PlugZap className="h-4 w-4" />
                {user ? `Your Workspace MCP URL (${user.companyName})` : "Reviewer Demo MCP URL"}
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                No OAuth app setup required — paste directly into Claude Custom Connectors.
              </p>
            </div>
            <CopyButton text={mcpUrl} label="Copy MCP URL" className="py-2" />
          </div>
          <code className="mt-4 block break-all rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 font-mono text-xs font-semibold text-indigo-900 sm:text-sm">
            {mcpUrl}
          </code>
        </section>

        {/* Option A: Claude.ai / Desktop Custom Connectors */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Sparkles className="h-4.5 w-4.5 text-indigo-600" />
            Option A — Claude.ai / Claude Desktop (Recommended, 30 seconds)
          </h2>
          <ol className="mt-4 space-y-3 text-sm text-slate-700">
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                1
              </span>
              <span>
                Open Claude and navigate to <strong>Settings → Connectors</strong> (or{" "}
                <strong>Integrations</strong>).
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                2
              </span>
              <span>
                Click <strong>Add custom connector</strong>, name it <strong>QuoteFlow</strong>,
                paste the MCP URL above, and save (no auth credentials needed for the demo URL).
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                3
              </span>
              <span>
                Start a new chat, enable the <strong>QuoteFlow</strong> connector, and paste one of
                the sample prompts below!
              </span>
            </li>
          </ol>
        </section>

        {/* Option B: Claude Desktop JSON Config */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Terminal className="h-4.5 w-4.5 text-slate-700" />
              Option B — Claude Desktop config (via mcp-remote)
            </h2>
            <CopyButton text={desktopConfig} label="Copy JSON" />
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Add to <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">claude_desktop_config.json</code>{" "}
            and restart Claude Desktop:
          </p>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
            {desktopConfig}
          </pre>
        </section>

        {/* Sample Prompts */}
        <section className="mt-8">
          <h2 className="text-lg font-bold text-slate-900">Ready-to-Try Prompts</h2>
          <p className="mt-1 text-xs text-slate-500">
            Copy any prompt straight into Claude to see QuoteFlow create and update live proposals.
          </p>
          <div className="mt-4 space-y-3">
            {SAMPLE_PROMPTS.map((item) => (
              <div key={item.title} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-indigo-600">
                    {item.title}
                  </h3>
                  <CopyButton text={item.prompt} label="Copy Prompt" />
                </div>
                <pre className="mt-2.5 whitespace-pre-wrap rounded-xl bg-slate-50 p-3.5 font-sans text-xs leading-relaxed text-slate-700">
                  {item.prompt}
                </pre>
              </div>
            ))}
          </div>
        </section>

        {/* Available Tools */}
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Code2 className="h-4.5 w-4.5 text-indigo-600" />
            Exposed MCP Tools (6)
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {MCP_TOOLS.map((tool) => (
              <div key={tool.name} className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                <code className="text-xs font-bold text-indigo-700">{tool.name}</code>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{tool.desc}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Transport: <strong>WebStandardStreamableHTTPServerTransport</strong> (stateless)
            </div>
            <Link
              href={user ? "/dashboard" : "/login"}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Open Dashboard
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
