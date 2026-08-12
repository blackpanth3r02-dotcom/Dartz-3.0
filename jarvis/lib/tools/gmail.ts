import { google } from "googleapis";
import { getAuthorizedGoogleClient } from "@/lib/auth/google";
import { ToolDefinition, ToolContext, ToolResult } from "@/lib/types";

async function gmailClient(userId: string) {
  const auth = await getAuthorizedGoogleClient(userId);
  return google.gmail({ version: "v1", auth });
}

function decodeBody(payload: any): string {
  const part =
    payload?.parts?.find((p: any) => p.mimeType === "text/plain") ?? payload;
  const data = part?.body?.data;
  if (!data) return "";
  return Buffer.from(data, "base64url").toString("utf-8");
}

export const gmailSearch: ToolDefinition = {
  name: "gmail_search",
  description: "Search the user's Gmail inbox. Use Gmail query syntax, e.g. 'is:unread'.",
  permissionLevel: 1,
  requiresAuth: "GOOGLE_CLIENT_ID",
  inputSchema: {
    type: "object",
    properties: {
      query: { type: "string", description: "Gmail search query, e.g. 'is:unread newer_than:1d'" },
      maxResults: { type: "number" },
    },
    required: ["query"],
  },
  handler: async (input, ctx: ToolContext): Promise<ToolResult> => {
    const gmail = await gmailClient(ctx.userId);
    const list = await gmail.users.messages.list({
      userId: "me",
      q: input.query,
      maxResults: input.maxResults ?? 10,
    });
    const messages = list.data.messages ?? [];
    const details = await Promise.all(
      messages.map(async (m) => {
        const msg = await gmail.users.messages.get({
          userId: "me",
          id: m.id!,
          format: "metadata",
          metadataHeaders: ["From", "Subject", "Date"],
        });
        const headers = msg.data.payload?.headers ?? [];
        const get = (name: string) => headers.find((h) => h.name === name)?.value ?? "";
        return {
          id: m.id,
          threadId: m.threadId,
          from: get("From"),
          subject: get("Subject"),
          date: get("Date"),
          snippet: msg.data.snippet,
        };
      })
    );
    return { ok: true, data: details };
  },
};

export const gmailRead: ToolDefinition = {
  name: "gmail_read",
  description: "Read the full content of a specific email by message id.",
  permissionLevel: 1,
  requiresAuth: "GOOGLE_CLIENT_ID",
  inputSchema: {
    type: "object",
    properties: { messageId: { type: "string" } },
    required: ["messageId"],
  },
  handler: async (input, ctx: ToolContext): Promise<ToolResult> => {
    const gmail = await gmailClient(ctx.userId);
    const msg = await gmail.users.messages.get({
      userId: "me",
      id: input.messageId,
      format: "full",
    });
    const headers = msg.data.payload?.headers ?? [];
    const get = (name: string) => headers.find((h) => h.name === name)?.value ?? "";
    return {
      ok: true,
      data: {
        from: get("From"),
        to: get("To"),
        subject: get("Subject"),
        date: get("Date"),
        body: decodeBody(msg.data.payload),
      },
    };
  },
};

export const gmailCreateDraft: ToolDefinition = {
  name: "gmail_create_draft",
  description: "Create a draft email. Does not send it.",
  permissionLevel: 2,
  requiresAuth: "GOOGLE_CLIENT_ID",
  inputSchema: {
    type: "object",
    properties: {
      to: { type: "string" },
      subject: { type: "string" },
      body: { type: "string" },
    },
    required: ["to", "subject", "body"],
  },
  handler: async (input, ctx: ToolContext): Promise<ToolResult> => {
    const gmail = await gmailClient(ctx.userId);
    const raw = Buffer.from(
      `To: ${input.to}\r\nSubject: ${input.subject}\r\nContent-Type: text/plain; charset="UTF-8"\r\n\r\n${input.body}`
    )
      .toString("base64url");
    const draft = await gmail.users.drafts.create({
      userId: "me",
      requestBody: { message: { raw } },
    });
    return { ok: true, data: { draftId: draft.data.id } };
  },
};

export const gmailSend: ToolDefinition = {
  name: "gmail_send",
  description: "Send an email. Level 3 — always requires user confirmation.",
  permissionLevel: 3,
  requiresAuth: "GOOGLE_CLIENT_ID",
  inputSchema: {
    type: "object",
    properties: {
      to: { type: "string" },
      subject: { type: "string" },
      body: { type: "string" },
    },
    required: ["to", "subject", "body"],
  },
  handler: async (input, ctx: ToolContext): Promise<ToolResult> => {
    if (!ctx.confirmed) {
      return {
        ok: false,
        needsConfirmation: true,
        confirmationDetails: {
          action: "Send email",
          whatWillHappen: `Send "${input.subject}" to ${input.to}`,
          accountAffected: "Your Gmail account",
          risk: "Sends a real email immediately. Cannot be unsent.",
        },
      };
    }
    const gmail = await gmailClient(ctx.userId);
    const raw = Buffer.from(
      `To: ${input.to}\r\nSubject: ${input.subject}\r\nContent-Type: text/plain; charset="UTF-8"\r\n\r\n${input.body}`
    ).toString("base64url");
    const sent = await gmail.users.messages.send({ userId: "me", requestBody: { raw } });
    return { ok: true, data: { messageId: sent.data.id } };
  },
};
