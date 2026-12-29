import { NextResponse } from "next/server";
import { handleMcpRequest, mcpOptionsResponse } from "@/lib/mcp-server";
import { getUserByMcpToken } from "@/lib/store";
import { getAppBaseUrl } from "@/lib/url";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return mcpOptionsResponse();
}

async function resolveWorkspace(token: string) {
  return getUserByMcpToken(token);
}

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const workspace = await resolveWorkspace(token);
  if (!workspace) {
    return NextResponse.json({ error: "Invalid MCP token." }, { status: 401 });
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
    mcpUrl: `${baseUrl}/api/mcp/${token}`,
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

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const workspace = await resolveWorkspace(token);
  if (!workspace) {
    return NextResponse.json({ error: "Invalid MCP token." }, { status: 401 });
  }
  return handleMcpRequest(request, workspace, getAppBaseUrl(request));
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const workspace = await resolveWorkspace(token);
  if (!workspace) {
    return NextResponse.json({ error: "Invalid MCP token." }, { status: 401 });
  }
  return handleMcpRequest(request, workspace, getAppBaseUrl(request));
}
