import { Octokit } from "@octokit/rest";
import { ToolDefinition, ToolContext, ToolResult } from "@/lib/types";
import { getSupabaseAdmin } from "@/lib/db/supabase";

function getOctokit(): Octokit {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("GITHUB_TOKEN is not set. See docs/CONNECTIONS.md");
  return new Octokit({ auth: token });
}

async function vercelFetch(path: string, init?: RequestInit) {
  const token = process.env.VERCEL_TOKEN;
  if (!token) throw new Error("VERCEL_TOKEN is not set. See docs/CONNECTIONS.md");
  const res = await fetch(`https://api.vercel.com${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body?.error?.message ?? `Vercel API error (${res.status})`);
  return body;
}

export const websiteBuilderDeploy: ToolDefinition = {
  name: "website_builder_deploy",
  description:
    "Full pipeline: creates a GitHub repository, commits the given site files, creates a linked " +
    "Vercel project, and deploys to production. Level 3 — makes a real repo and a real live site. " +
    "Always confirm the plan with the user before calling this (repo name, page list) even though the " +
    "tool itself also asks for confirmation.",
  permissionLevel: 3,
  requiresAuth: "GITHUB_TOKEN",
  inputSchema: {
    type: "object",
    properties: {
      repoName: { type: "string" },
      description: { type: "string" },
      private: { type: "boolean" },
      files: {
        type: "array",
        description: "Every file the site needs, including package.json etc.",
        items: {
          type: "object",
          properties: {
            path: { type: "string" },
            content: { type: "string" },
          },
          required: ["path", "content"],
        },
      },
    },
    required: ["repoName", "files"],
  },
  handler: async (input, ctx: ToolContext): Promise<ToolResult> => {
    if (!ctx.confirmed) {
      return {
        ok: false,
        needsConfirmation: true,
        confirmationDetails: {
          action: "Build and deploy website",
          whatWillHappen: `Create GitHub repo "${input.repoName}" with ${input.files.length} files, then create a Vercel project and deploy it to a live production URL.`,
          accountAffected: "Your GitHub and Vercel accounts",
          risk: "Creates a real public-facing website. Reversible by deleting the repo/project afterward.",
        },
      };
    }

    const octokit = getOctokit();

    // 1. Create the repository
    const { data: repo } = await octokit.repos.createForAuthenticatedUser({
      name: input.repoName,
      description: input.description,
      private: input.private ?? true,
      auto_init: true, // creates an initial commit so branches/refs exist to commit onto
    });

    // 2. Commit every file (sequential — each needs the previous commit's tree state)
    for (const file of input.files) {
      let sha: string | undefined;
      try {
        const existing = await octokit.repos.getContent({
          owner: repo.owner.login,
          repo: repo.name,
          path: file.path,
        });
        if (!Array.isArray(existing.data) && "sha" in existing.data) sha = existing.data.sha;
      } catch {
        // file doesn't exist yet
      }
      await octokit.repos.createOrUpdateFileContents({
        owner: repo.owner.login,
        repo: repo.name,
        path: file.path,
        message: `Add ${file.path}`,
        content: Buffer.from(file.content).toString("base64"),
        sha,
      });
    }

    // 3. Create the Vercel project, linked to the new repo
    const project = await vercelFetch("/v11/projects", {
      method: "POST",
      body: JSON.stringify({
        name: input.repoName,
        framework: "nextjs",
        gitRepository: { type: "github", repo: repo.full_name },
      }),
    });

    // 4. Deploy to production
    const deployment = await vercelFetch("/v13/deployments", {
      method: "POST",
      body: JSON.stringify({
        name: input.repoName,
        target: "production",
        gitSource: { type: "github", repo: repo.full_name, ref: "main" },
      }),
    });

    // 5. Record it so /websites and future deploys can find it again
    const db = getSupabaseAdmin();
    const { data: website } = await db
      .from("websites")
      .insert({
        user_id: ctx.userId,
        repo_full_name: repo.full_name,
        repo_url: repo.html_url,
        vercel_project_id: project.id,
      })
      .select()
      .single();
    if (website) {
      await db.from("deployments").insert({
        website_id: website.id,
        vercel_deployment_id: deployment.id,
        url: `https://${deployment.url}`,
        state: deployment.readyState ?? "BUILDING",
      });
    }

    return {
      ok: true,
      data: {
        repoUrl: repo.html_url,
        vercelProjectId: project.id,
        deploymentId: deployment.id,
        liveUrl: `https://${deployment.url}`,
      },
    };
  },
};
