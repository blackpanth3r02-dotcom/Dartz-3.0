import { getSupabaseAdmin } from "@/lib/db/supabase";
import { ToolDefinition, ToolContext, ToolResult } from "@/lib/types";

export const memoryStore: ToolDefinition = {
  name: "memory_store",
  description: "Save a fact, preference, or piece of context for future conversations.",
  permissionLevel: 2,
  inputSchema: {
    type: "object",
    properties: {
      category: {
        type: "string",
        description: "preference | person | project | business | fact | task",
      },
      content: { type: "string" },
    },
    required: ["category", "content"],
  },
  handler: async (input, ctx: ToolContext): Promise<ToolResult> => {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from("memories")
      .insert({ user_id: ctx.userId, category: input.category, content: input.content })
      .select()
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data };
  },
};

export const memorySearch: ToolDefinition = {
  name: "memory_search",
  description: "Search stored memories by keyword.",
  permissionLevel: 1,
  inputSchema: {
    type: "object",
    properties: { query: { type: "string" } },
    required: ["query"],
  },
  handler: async (input, ctx: ToolContext): Promise<ToolResult> => {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from("memories")
      .select("*")
      .eq("user_id", ctx.userId)
      .ilike("content", `%${input.query}%`)
      .order("created_at", { ascending: false })
      .limit(20);
    if (error) return { ok: false, error: error.message };
    return { ok: true, data };
  },
};

export const memoryDelete: ToolDefinition = {
  name: "memory_delete",
  description: "Delete a stored memory by id.",
  permissionLevel: 2,
  inputSchema: {
    type: "object",
    properties: { id: { type: "string" } },
    required: ["id"],
  },
  handler: async (input, ctx: ToolContext): Promise<ToolResult> => {
    const db = getSupabaseAdmin();
    const { error } = await db
      .from("memories")
      .delete()
      .eq("id", input.id)
      .eq("user_id", ctx.userId);
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: { deleted: input.id } };
  },
};
