import { ToolDefinition } from "@/lib/types";

// Note: this tool is handled specially by the orchestrator — Claude's
// native web_search_20250305 server tool does the actual searching, so
// there is no local handler to execute. It's listed here for the
// permissions dashboard and documentation, and to keep every capability
// visible in one registry.

export const webSearchTool: ToolDefinition = {
  name: "web_search",
  description: "Search the web for current information.",
  permissionLevel: 1,
  inputSchema: {
    type: "object",
    properties: { query: { type: "string" } },
    required: ["query"],
  },
  handler: async () => ({
    ok: false,
    error: "web_search is a native Anthropic server tool — see lib/orchestrator/index.ts",
  }),
};
