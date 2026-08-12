export type PermissionLevel = 1 | 2 | 3 | 4;
// 1 = READ (auto), 2 = CREATE (auto), 3 = EXECUTE (confirm), 4 = FINANCIAL (always confirm)

export interface ToolDefinition {
  name: string;
  description: string;
  permissionLevel: PermissionLevel;
  // JSON schema for the tool's input, in Anthropic tool-use format
  inputSchema: Record<string, unknown>;
  requiresAuth?: string; // e.g. "GITHUB_TOKEN" — checked before the tool runs
  handler: (input: any, ctx: ToolContext) => Promise<ToolResult>;
}

export interface ToolContext {
  userId: string;
  confirmed?: boolean; // set to true once the user approves a Level 3/4 action
}

export interface ToolResult {
  ok: boolean;
  needsConfirmation?: boolean;
  confirmationDetails?: {
    action: string;
    whatWillHappen: string;
    accountAffected: string;
    risk: string;
  };
  data?: unknown;
  error?: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}
