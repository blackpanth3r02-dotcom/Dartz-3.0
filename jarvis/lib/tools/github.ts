import { Octokit } from "@octokit/rest";
import { ToolDefinition, ToolContext, ToolResult } from "@/lib/types";

function getOctokit(): Octokit {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    throw new Error("GITHUB_TOKEN is not set. See docs/CONNECTIONS.md");
  }
  return new Octokit({ auth: token });
}

export const githubSearchRepos: ToolDefinition = {
  name: "github_search_repositories",
  description: "Search GitHub repositories by query.",
  permissionLevel: 1,
  requiresAuth: "GITHUB_TOKEN",
  inputSchema: {
    type: "object",
    properties: { query: { type: "string" } },
    required: ["query"],
  },
  handler: async (input): Promise<ToolResult> => {
    const octokit = getOctokit();
    const { data } = await octokit.search.repos({ q: input.query, per_page: 10 });
    return {
      ok: true,
      data: data.items.map((r) => ({
        fullName: r.full_name,
        description: r.description,
        url: r.html_url,
        stars: r.stargazers_count,
      })),
    };
  },
};

export const githubReadFile: ToolDefinition = {
  name: "github_read_file",
  description: "Read a file's contents from a GitHub repository.",
  permissionLevel: 1,
  requiresAuth: "GITHUB_TOKEN",
  inputSchema: {
    type: "object",
    properties: {
      owner: { type: "string" },
      repo: { type: "string" },
      path: { type: "string" },
      ref: { type: "string", description: "branch or commit, optional" },
    },
    required: ["owner", "repo", "path"],
  },
  handler: async (input): Promise<ToolResult> => {
    const octokit = getOctokit();
    const { data } = await octokit.repos.getContent({
      owner: input.owner,
      repo: input.repo,
      path: input.path,
      ref: input.ref,
    });
    if (Array.isArray(data) || !("content" in data)) {
      return { ok: false, error: "Path is a directory, not a file." };
    }
    const content = Buffer.from(data.content, "base64").toString("utf-8");
    return { ok: true, data: { path: input.path, content } };
  },
};

export const githubCreateRepo: ToolDefinition = {
  name: "github_create_repository",
  description: "Create a new GitHub repository under the authenticated account.",
  permissionLevel: 2,
  requiresAuth: "GITHUB_TOKEN",
  inputSchema: {
    type: "object",
    properties: {
      name: { type: "string" },
      description: { type: "string" },
      private: { type: "boolean" },
    },
    required: ["name"],
  },
  handler: async (input): Promise<ToolResult> => {
    const octokit = getOctokit();
    const { data } = await octokit.repos.createForAuthenticatedUser({
      name: input.name,
      description: input.description,
      private: input.private ?? true,
    });
    return { ok: true, data: { url: data.html_url, fullName: data.full_name } };
  },
};

export const githubCommitFile: ToolDefinition = {
  name: "github_commit_file",
  description:
    "Create or update a file in a repository with a commit. Level 3 — pushes real code, requires confirmation.",
  permissionLevel: 3,
  requiresAuth: "GITHUB_TOKEN",
  inputSchema: {
    type: "object",
    properties: {
      owner: { type: "string" },
      repo: { type: "string" },
      path: { type: "string" },
      content: { type: "string" },
      message: { type: "string" },
      branch: { type: "string" },
    },
    required: ["owner", "repo", "path", "content", "message"],
  },
  handler: async (input, ctx: ToolContext): Promise<ToolResult> => {
    if (!ctx.confirmed) {
      return {
        ok: false,
        needsConfirmation: true,
        confirmationDetails: {
          action: `Commit ${input.path}`,
          whatWillHappen: `Write/update "${input.path}" in ${input.owner}/${input.repo} with message: "${input.message}"`,
          accountAffected: `${input.owner}/${input.repo}`,
          risk: "Modifies a real repository. Reversible via git history.",
        },
      };
    }
    const octokit = getOctokit();
    let sha: string | undefined;
    try {
      const existing = await octokit.repos.getContent({
        owner: input.owner,
        repo: input.repo,
        path: input.path,
        ref: input.branch,
      });
      if (!Array.isArray(existing.data) && "sha" in existing.data) {
        sha = existing.data.sha;
      }
    } catch {
      // file doesn't exist yet — that's fine, we're creating it
    }
    const { data } = await octokit.repos.createOrUpdateFileContents({
      owner: input.owner,
      repo: input.repo,
      path: input.path,
      message: input.message,
      content: Buffer.from(input.content).toString("base64"),
      branch: input.branch,
      sha,
    });
    return { ok: true, data: { commitUrl: data.commit.html_url } };
  },
};
