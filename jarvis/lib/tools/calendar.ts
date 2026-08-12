import { google } from "googleapis";
import { getAuthorizedGoogleClient } from "@/lib/auth/google";
import { ToolDefinition, ToolContext, ToolResult } from "@/lib/types";

async function calendarClient(userId: string) {
  const auth = await getAuthorizedGoogleClient(userId);
  return google.calendar({ version: "v3", auth });
}

export const calendarListEvents: ToolDefinition = {
  name: "calendar_list_events",
  description: "List upcoming calendar events in a time range.",
  permissionLevel: 1,
  requiresAuth: "GOOGLE_CLIENT_ID",
  inputSchema: {
    type: "object",
    properties: {
      timeMin: { type: "string", description: "ISO datetime, defaults to now" },
      timeMax: { type: "string", description: "ISO datetime" },
      maxResults: { type: "number" },
    },
  },
  handler: async (input, ctx: ToolContext): Promise<ToolResult> => {
    const cal = await calendarClient(ctx.userId);
    const res = await cal.events.list({
      calendarId: "primary",
      timeMin: input.timeMin ?? new Date().toISOString(),
      timeMax: input.timeMax,
      maxResults: input.maxResults ?? 20,
      singleEvents: true,
      orderBy: "startTime",
    });
    const events = (res.data.items ?? []).map((e) => ({
      id: e.id,
      summary: e.summary,
      start: e.start?.dateTime ?? e.start?.date,
      end: e.end?.dateTime ?? e.end?.date,
      location: e.location,
    }));
    return { ok: true, data: events };
  },
};

export const calendarCreateEvent: ToolDefinition = {
  name: "calendar_create_event",
  description: "Create a calendar event. Requires confirmation.",
  permissionLevel: 3,
  requiresAuth: "GOOGLE_CLIENT_ID",
  inputSchema: {
    type: "object",
    properties: {
      summary: { type: "string" },
      start: { type: "string", description: "ISO datetime" },
      end: { type: "string", description: "ISO datetime" },
      description: { type: "string" },
      attendees: { type: "array", items: { type: "string" }, description: "email addresses" },
    },
    required: ["summary", "start", "end"],
  },
  handler: async (input, ctx: ToolContext): Promise<ToolResult> => {
    if (!ctx.confirmed) {
      return {
        ok: false,
        needsConfirmation: true,
        confirmationDetails: {
          action: "Create calendar event",
          whatWillHappen: `Create "${input.summary}" from ${input.start} to ${input.end}${
            input.attendees?.length ? ` and invite ${input.attendees.join(", ")}` : ""
          }`,
          accountAffected: "Your Google Calendar",
          risk: "Adds a real event and may send invites to attendees.",
        },
      };
    }
    const cal = await calendarClient(ctx.userId);
    const res = await cal.events.insert({
      calendarId: "primary",
      requestBody: {
        summary: input.summary,
        description: input.description,
        start: { dateTime: input.start },
        end: { dateTime: input.end },
        attendees: input.attendees?.map((email: string) => ({ email })),
      },
    });
    return { ok: true, data: { eventId: res.data.id, htmlLink: res.data.htmlLink } };
  },
};
