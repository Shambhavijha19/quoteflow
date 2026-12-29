import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";
import { formatMoney, getProposalHeadlineValue } from "./pricing";
import {
  createProposal,
  getProposalByIdOrSlug,
  listProposals,
  updateProposal,
} from "./store";
import type { PublicUser } from "./types";
import {
  addOnInputSchema,
  currencySchema,
  proposalStatusSchema,
  tierInputSchema,
  timelinePhaseInputSchema,
} from "./validation";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, mcp-session-id, mcp-protocol-version",
  "Access-Control-Expose-Headers": "mcp-session-id",
};

function withCors(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(CORS_HEADERS)) {
    headers.set(key, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function mcpOptionsResponse(): Response {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export function createQuoteFlowMcpServer(workspace: PublicUser, baseUrl: string): McpServer {
  const server = new McpServer({
    name: "quoteflow",
    version: "1.0.0",
  });

  const proposalUrl = (slug: string) => `${baseUrl}/p/${slug}`;
  const editUrl = (id: string) => `${baseUrl}/dashboard/proposals/${id}`;

  server.registerTool(
    "list_proposals",
    {
      title: "List Proposals",
      description:
        "List all proposals in the user's QuoteFlow workspace, optionally filtered by status (draft, published, viewed, accepted, changes_requested).",
      inputSchema: {
        status: proposalStatusSchema.optional().describe("Optional status filter"),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ status }) => {
      const items = await listProposals(workspace.id, status);
      const summary = items.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        clientCompany: p.clientCompany,
        clientName: p.clientName,
        status: p.status,
        currency: p.currency,
        headlineValue: getProposalHeadlineValue(p),
        formattedValue: formatMoney(getProposalHeadlineValue(p), p.currency),
        viewCount: p.viewCount,
        editUrl: editUrl(p.id),
        publicUrl: proposalUrl(p.slug),
        updatedAt: p.updatedAt,
      }));
      return {
        content: [
          {
            type: "text",
            text:
              summary.length === 0
                ? "No proposals found matching that filter."
                : JSON.stringify({ count: summary.length, proposals: summary }, null, 2),
          },
        ],
      };
    }
  );

  server.registerTool(
    "get_proposal",
    {
      title: "Get Proposal",
      description:
        "Fetch the complete details of a single QuoteFlow proposal (tiers, add-ons, timeline, client activity, acceptance receipt) by proposal id or slug.",
      inputSchema: {
        idOrSlug: z.string().min(1).describe("Proposal id (e.g. prop-...) or URL slug"),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ idOrSlug }) => {
      const proposal = await getProposalByIdOrSlug(idOrSlug, workspace.id);
      if (!proposal) {
        return {
          isError: true,
          content: [{ type: "text", text: `Proposal "${idOrSlug}" was not found in this workspace.` }],
        };
      }
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                ...proposal,
                editUrl: editUrl(proposal.id),
                publicUrl: proposalUrl(proposal.slug),
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  server.registerTool(
    "create_proposal",
    {
      title: "Create Interactive Proposal",
      description:
        "Create a new interactive client proposal in QuoteFlow from unstructured notes, emails, transcripts, or RFPs that Claude has analyzed. Provide clear pricing tiers, deliverables, optional add-ons, and timeline phases. Returns the dashboard edit URL and live client URL.",
      inputSchema: {
        title: z.string().min(2).max(160).describe("Short proposal title, e.g. 'Acme Corp — Brand & Web Redesign'"),
        clientName: z.string().min(1).max(120).describe("Primary client contact name"),
        clientCompany: z.string().min(1).max(140).describe("Client company name"),
        clientEmail: z.string().email().or(z.literal("")).optional().describe("Client contact email if known"),
        executiveSummary: z
          .string()
          .min(1)
          .max(3000)
          .describe("Concise 2-4 sentence executive summary tailored to the client's problem and goals"),
        currency: currencySchema.default("USD").describe("ISO currency code (USD, EUR, GBP, INR, SGD, AUD)"),
        validUntil: z
          .string()
          .nullable()
          .optional()
          .describe("Expiration date in YYYY-MM-DD format, e.g. 2027-01-31"),
        paymentTerms: z
          .string()
          .max(500)
          .optional()
          .describe("Payment schedule, e.g. '50% deposit on acceptance, 50% on delivery. Net 14.'"),
        notes: z.string().max(2000).optional().describe("Assumptions, exclusions, or special notes"),
        tiers: z
          .array(tierInputSchema)
          .min(1)
          .max(5)
          .describe("1 to 5 interactive pricing tiers. Mark exactly one as recommended: true."),
        addOns: z
          .array(addOnInputSchema)
          .max(12)
          .optional()
          .describe("Optional add-on items clients can toggle on/off (totals recalculate automatically)."),
        timeline: z
          .array(timelinePhaseInputSchema)
          .max(12)
          .optional()
          .describe("Delivery phases/milestones with duration and expected outcome."),
        publishImmediately: z
          .boolean()
          .default(false)
          .describe("Set true only if the user explicitly wants the public client link live immediately; otherwise keep as draft for human review."),
      },
    },
    async (args) => {
      const created = await createProposal({
        workspace,
        source: "mcp",
        title: args.title,
        clientName: args.clientName,
        clientCompany: args.clientCompany,
        clientEmail: args.clientEmail ?? "",
        executiveSummary: args.executiveSummary,
        currency: args.currency,
        validUntil: args.validUntil ?? null,
        paymentTerms: args.paymentTerms || "50% upon acceptance, 50% on final delivery. Net 14 days.",
        notes: args.notes || "",
        tiers: args.tiers,
        addOns: args.addOns ?? [],
        timeline: args.timeline ?? [],
        publishImmediately: args.publishImmediately,
      });

      const response = {
        message: `Created "${created.title}" (${created.status}) in QuoteFlow.`,
        id: created.id,
        slug: created.slug,
        status: created.status,
        editUrl: editUrl(created.id),
        publicUrl: proposalUrl(created.slug),
        note:
          created.status === "draft"
            ? "It is saved as a Draft so you can review and edit pricing in the dashboard before sharing the public link."
            : "It is LIVE right now at publicUrl. Clients can toggle tiers/add-ons and accept directly.",
      };
      return {
        content: [{ type: "text", text: JSON.stringify(response, null, 2) }],
      };
    }
  );

  server.registerTool(
    "update_proposal",
    {
      title: "Update Proposal",
      description:
        "Edit fields of an existing QuoteFlow proposal (title, summary, pricing tiers, add-ons, timeline, payment terms, notes, or status) by id or slug.",
      inputSchema: {
        idOrSlug: z.string().min(1).describe("Proposal id or slug to update"),
        title: z.string().min(2).max(160).optional(),
        clientName: z.string().min(1).max(120).optional(),
        clientCompany: z.string().min(1).max(140).optional(),
        clientEmail: z.string().email().or(z.literal("")).optional(),
        executiveSummary: z.string().min(1).max(3000).optional(),
        currency: currencySchema.optional(),
        validUntil: z.string().nullable().optional(),
        paymentTerms: z.string().max(500).optional(),
        notes: z.string().max(2000).optional(),
        status: proposalStatusSchema.optional(),
        tiers: z.array(tierInputSchema).min(1).max(5).optional(),
        addOns: z.array(addOnInputSchema).max(12).optional(),
        timeline: z.array(timelinePhaseInputSchema).max(12).optional(),
      },
    },
    async ({ idOrSlug, ...patch }) => {
      const updated = await updateProposal({
        idOrSlug,
        workspaceId: workspace.id,
        actor: "Claude (MCP)",
        patch,
      });
      if (!updated) {
        return {
          isError: true,
          content: [{ type: "text", text: `Proposal "${idOrSlug}" not found.` }],
        };
      }
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                message: `Updated "${updated.title}".`,
                id: updated.id,
                slug: updated.slug,
                status: updated.status,
                editUrl: editUrl(updated.id),
                publicUrl: proposalUrl(updated.slug),
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  server.registerTool(
    "publish_proposal",
    {
      title: "Publish or Unpublish Proposal",
      description:
        "Make a draft proposal live for the client (published=true) or revert it back to draft (published=false).",
      inputSchema: {
        idOrSlug: z.string().min(1).describe("Proposal id or slug"),
        published: z.boolean().default(true).describe("true to publish live, false to move back to draft"),
      },
    },
    async ({ idOrSlug, published }) => {
      const updated = await updateProposal({
        idOrSlug,
        workspaceId: workspace.id,
        actor: "Claude (MCP)",
        patch: { status: published ? "published" : "draft" },
      });
      if (!updated) {
        return {
          isError: true,
          content: [{ type: "text", text: `Proposal "${idOrSlug}" not found.` }],
        };
      }
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                message: published
                  ? `"${updated.title}" is now LIVE and ready to send to the client.`
                  : `"${updated.title}" has been moved back to Draft.`,
                status: updated.status,
                publicUrl: proposalUrl(updated.slug),
                editUrl: editUrl(updated.id),
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  server.registerTool(
    "get_proposal_activity",
    {
      title: "Get Proposal Activity & Acceptance",
      description:
        "Check live engagement metrics for a proposal: status, client view count, last viewed time, selected tier/add-ons, acceptance signature details, or change request feedback.",
      inputSchema: {
        idOrSlug: z.string().min(1).describe("Proposal id or slug"),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ idOrSlug }) => {
      const p = await getProposalByIdOrSlug(idOrSlug, workspace.id);
      if (!p) {
        return {
          isError: true,
          content: [{ type: "text", text: `Proposal "${idOrSlug}" not found.` }],
        };
      }
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                title: p.title,
                clientCompany: p.clientCompany,
                status: p.status,
                viewCount: p.viewCount,
                lastViewedAt: p.lastViewedAt,
                acceptance: p.acceptance,
                changeRequest: p.changeRequest,
                recentActivity: p.activity.slice(-10),
                publicUrl: proposalUrl(p.slug),
                editUrl: editUrl(p.id),
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  return server;
}

export async function handleMcpRequest(
  request: Request,
  workspace: PublicUser,
  baseUrl: string
): Promise<Response> {
  const server = createQuoteFlowMcpServer(workspace, baseUrl);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  try {
    await server.connect(transport);
    const response = await transport.handleRequest(request);
    return withCors(response);
  } catch (err) {
    console.error("MCP request error:", err);
    return withCors(
      new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          error: { code: -32603, message: err instanceof Error ? err.message : "Internal MCP error" },
          id: null,
        }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      )
    );
  } finally {
    await transport.close().catch(() => {});
    await server.close().catch(() => {});
  }
}
