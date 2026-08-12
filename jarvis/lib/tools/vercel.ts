import { ToolDefinition, ToolContext, ToolResult } from "@/lib/types";

const VERCEL_API = "https://api.vercel.com";

function requireToken(): string {
  const token = process.env.VERCEL_TOKEN;
  if (!token) throw new Error("VERCEL_TOKEN is not set. See docs/CONNECTIONS.md");
  return token;
}

async function vercelFetch(path: string, init?: RequestInit) {
  const res = await fetch(`${VERCEL_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${requireToken()}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const body = await res.json();
  if (!res.ok) {
    throw new Error(body?.error?.message ?? `Vercel API error (${res.status})`);
  }
  return body;
}

export const vercelCreateProject: ToolDefinition = {
  name: "vercel_create_project",
  description: "Create a new Vercel project linked to a GitHub repository.",
  permissionLevel: 2,
  requiresAuth: "VERCEL_TOKEN",
  inputSchema: {
    type: "object",
    properties: {
      name: { type: "string" },
      githubRepoFullName: { type: "string", description: "e.g. myuser/myrepo" },
    },
    required: ["name"],
  },
  handler: async (input): Promise<ToolResult> => {
    const body: any = { name: input.name, framework: "nextjs" };
    if (input.githubRepoFullName) {
      body.gitRepository = { type: "github", repo: input.githubRepoFullName };
    }
    const data = await vercelFetch("/v11/projects", {
      method: "POST",
      body: JSON.stringify(body),
    });
    return { ok: true, data: { id: data.id, name: data.name } };
  },
};

export const vercelDeploy: ToolDefinition = {
  name: "vercel_deploy",
  description:
    "Trigger a production deployment for a project. Level 3 — makes the site live, requires confirmation.",
  permissionLevel: 3,
  requiresAuth: "VERCEL_TOKEN",
  inputSchema: {
    type: "object",
    properties: {
      projectName: { type: "string" },
      githubRepoFullName: { type: "string", description: "e.g. myuser/myrepo" },
      gitRef: { type: "string", description: "branch to deploy, defaults to main" },
    },
    required: ["projectName", "githubRepoFullName"],
  },
  handler: async (input, ctx: ToolContext): Promise<ToolResult> => {
    if (!ctx.confirmed) {
      return {
        ok: false,
        needsConfirmation: true,
        confirmationDetails: {
          action: "Deploy to production",
          whatWillHappen: `Deploy ${input.githubRepoFullName}@${input.gitRef ?? "main"} to production as "${input.projectName}"`,
          accountAffected: "Your Vercel account",
          risk: "Makes the site publicly live at a real URL.",
        },
      };
    }
    const data = await vercelFetch("/v13/deployments", {
      method: "POST",
      body: JSON.stringify({
        name: input.projectName,
        target: "production",
        gitSource: {
          type: "github",
          repo: input.githubRepoFullName,
          ref: input.gitRef ?? "main",
        },
      }),
    });
    return { ok: true, data: { id: data.id, url: `https://${data.url}` } };
  },
};

export const vercelGetDeployment: ToolDefinition = {
  name: "vercel_get_deployment",
  description: "Check the status of a deployment by id.",
  permissionLevel: 1,
  requiresAuth: "VERCEL_TOKEN",
  inputSchema: {
    type: "object",
    properties: { deploymentId: { type: "string" } },
    required: ["deploymentId"],
  },
  handler: async (input): Promise<ToolResult> => {
    const data = await vercelFetch(`/v13/deployments/${input.deploymentId}`);
    return {
      ok: true,
      data: { state: data.readyState, url: `https://${data.url}`, createdAt: data.createdAt },
    };
  },
};

export const vercelGetLogs: ToolDefinition = {
  name: "vercel_get_logs",
  description: "Get build/runtime logs for a deployment.",
  permissionLevel: 1,
  requiresAuth: "VERCEL_TOKEN",
  inputSchema: {
    type: "object",
    properties: { deploymentId: { type: "string" } },
    required: ["deploymentId"],
  },
  handler: async (input): Promise<ToolResult> => {
    const data = await vercelFetch(`/v2/deployments/${input.deploymentId}/events`);
    const lines = Array.isArray(data)
      ? data.map((e: any) => e.text ?? e.payload?.text).filter(Boolean).slice(-50)
      : [];
    return { ok: true, data: { lines } };
  },
};
