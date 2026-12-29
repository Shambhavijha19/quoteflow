import { NextResponse } from "next/server";
import { handleMcpRequest, mcpOptionsResponse } from "@/lib/mcp-server";
import { getDemoUser, getUserByMcpToken } from "@/lib/store";
import { getAppBaseUrl } from "@/lib/url";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return mcpOptionsResponse();
}

async function resolveDefaultWorkspace(request: Request) {
  const auth = request.headers.get("authorization");
  if (auth && auth.toLowerCase().startsWith("bearer ")) {
    const token = auth.slice(7).trim();
    const byToken = await getUserByMcpToken(token);
    if (byToken) return byToken;
  }
  const url = new URL(request.url);
  const queryToken = url.searchParams.get("token");
  if (queryToken) {
    const byQuery = await getUserByMcpToken(queryToken);
    if (byQuery) return byQuery;
  }
  return getDemoUser();
}

export async function GET(request: Request) {
  const workspace = await resolveDefaultWorkspace(request);
  if (!workspace) {
    return NextResponse.json({ error: "No workspace configured." }, { status: 404 });
  }
  const accept = request.headers.get("accept") || "";
  if (accept.includes("text/event-stream")) {
    return handleMcpRequest(request, workspace, getAppBaseUrl(request));
  }
  const baseUrl = getAppBaseUrl(request);
  return NextResponse.json({
    server: "quoteflow-mcp",
    version: "1.0.0",
    transport: "Streamable HTTP (stateless)",
    aiInsideApp: false,
    workspace: workspace.companyName,
    mcpUrl: `${baseUrl}/api/mcp/${workspace.mcpToken}`,
    defaultEndpoint: `${baseUrl}/api/mcp`,
    connectGuide: `${baseUrl}/connect`,
    tools: [
      "list_proposals",
      "get_proposal",
      "create_proposal",
      "update_proposal",
      "publish_proposal",
      "get_proposal_activity",
    ],
    status: "ready",
  });
}

export async function POST(request: Request) {
  const workspace = await resolveDefaultWorkspace(request);
  if (!workspace) {
    return NextResponse.json({ error: "No workspace configured." }, { status: 404 });
  }
  return handleMcpRequest(request, workspace, getAppBaseUrl(request));
}

export async function DELETE(request: Request) {
  const workspace = await resolveDefaultWorkspace(request);
  if (!workspace) {
    return NextResponse.json({ error: "No workspace configured." }, { status: 404 });
  }
  return handleMcpRequest(request, workspace, getAppBaseUrl(request));
}
