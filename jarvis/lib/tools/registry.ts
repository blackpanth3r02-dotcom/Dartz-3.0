import { ToolDefinition } from "@/lib/types";
import { webSearchTool } from "./web-search";
import {
  githubSearchRepos,
  githubReadFile,
  githubCreateRepo,
  githubCommitFile,
} from "./github";
import { memoryStore, memorySearch, memoryDelete } from "./memory";
import { gmailSearch, gmailRead, gmailCreateDraft, gmailSend } from "./gmail";
import { calendarListEvents, calendarCreateEvent } from "./calendar";
import { driveSearch, driveRead, driveUpload } from "./drive";
import {
  vercelCreateProject,
  vercelDeploy,
  vercelGetDeployment,
  vercelGetLogs,
} from "./vercel";
import { websiteBuilderDeploy } from "./website-builder";

// Every capability JARVIS has must be registered here. The orchestrator
// only ever calls tools listed in this file — nothing runs by name alone.
export const TOOL_REGISTRY: ToolDefinition[] = [
  webSearchTool,
  githubSearchRepos,
  githubReadFile,
  githubCreateRepo,
  githubCommitFile,
  memoryStore,
  memorySearch,
  memoryDelete,
  gmailSearch,
  gmailRead,
  gmailCreateDraft,
  gmailSend,
  calendarListEvents,
  calendarCreateEvent,
  driveSearch,
  driveRead,
  driveUpload,
  vercelCreateProject,
  vercelDeploy,
  vercelGetDeployment,
  vercelGetLogs,
  websiteBuilderDeploy,
];

export function getTool(name: string): ToolDefinition | undefined {
  return TOOL_REGISTRY.find((t) => t.name === name);
}

// Which required env var (if any) gates a tool, for the connections dashboard
export function connectionStatus(): { name: string; envVar: string; connected: boolean }[] {
  const seen = new Set<string>();
  const rows: { name: string; envVar: string; connected: boolean }[] = [];
  for (const tool of TOOL_REGISTRY) {
    if (tool.requiresAuth && !seen.has(tool.requiresAuth)) {
      seen.add(tool.requiresAuth);
      rows.push({
        name: tool.requiresAuth,
        envVar: tool.requiresAuth,
        connected: Boolean(process.env[tool.requiresAuth]),
      });
    }
  }
  return rows;
}
