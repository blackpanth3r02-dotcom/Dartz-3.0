import { google } from "googleapis";
import { getAuthorizedGoogleClient } from "@/lib/auth/google";
import { ToolDefinition, ToolContext, ToolResult } from "@/lib/types";

async function driveClient(userId: string) {
  const auth = await getAuthorizedGoogleClient(userId);
  return google.drive({ version: "v3", auth });
}

export const driveSearch: ToolDefinition = {
  name: "drive_search",
  description: "Search Google Drive files by name or content.",
  permissionLevel: 1,
  requiresAuth: "GOOGLE_CLIENT_ID",
  inputSchema: {
    type: "object",
    properties: { query: { type: "string" } },
    required: ["query"],
  },
  handler: async (input, ctx: ToolContext): Promise<ToolResult> => {
    const drive = await driveClient(ctx.userId);
    const res = await drive.files.list({
      q: `fullText contains '${input.query.replace(/'/g, "\\'")}'`,
      fields: "files(id, name, mimeType, webViewLink, modifiedTime)",
      pageSize: 15,
    });
    return { ok: true, data: res.data.files ?? [] };
  },
};

export const driveRead: ToolDefinition = {
  name: "drive_read",
  description: "Read a Google Drive file's text content by file id (exports Docs/Sheets as text).",
  permissionLevel: 1,
  requiresAuth: "GOOGLE_CLIENT_ID",
  inputSchema: {
    type: "object",
    properties: { fileId: { type: "string" } },
    required: ["fileId"],
  },
  handler: async (input, ctx: ToolContext): Promise<ToolResult> => {
    const drive = await driveClient(ctx.userId);
    const meta = await drive.files.get({ fileId: input.fileId, fields: "mimeType, name" });
    const isGoogleDoc = meta.data.mimeType?.startsWith("application/vnd.google-apps");
    if (isGoogleDoc) {
      const exported = await drive.files.export(
        { fileId: input.fileId, mimeType: "text/plain" },
        { responseType: "text" }
      );
      return { ok: true, data: { name: meta.data.name, content: exported.data as string } };
    }
    const file = await drive.files.get(
      { fileId: input.fileId, alt: "media" },
      { responseType: "text" }
    );
    return { ok: true, data: { name: meta.data.name, content: file.data as string } };
  },
};

export const driveUpload: ToolDefinition = {
  name: "drive_upload",
  description: "Upload a new text file to Google Drive.",
  permissionLevel: 2,
  requiresAuth: "GOOGLE_CLIENT_ID",
  inputSchema: {
    type: "object",
    properties: {
      name: { type: "string" },
      content: { type: "string" },
      mimeType: { type: "string", description: "defaults to text/plain" },
    },
    required: ["name", "content"],
  },
  handler: async (input, ctx: ToolContext): Promise<ToolResult> => {
    const drive = await driveClient(ctx.userId);
    const res = await drive.files.create({
      requestBody: { name: input.name },
      media: { mimeType: input.mimeType ?? "text/plain", body: input.content },
      fields: "id, webViewLink",
    });
    return { ok: true, data: { fileId: res.data.id, webViewLink: res.data.webViewLink } };
  },
};
