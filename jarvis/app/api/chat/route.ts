import { NextRequest } from "next/server";
import { runJarvis } from "@/lib/orchestrator";
import { ChatMessage } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const messages: ChatMessage[] = body.messages ?? [];
  const confirmedToolCallId: string | undefined = body.confirmedToolCallId;

  // TODO(auth): replace with the real authenticated user id once auth is added.
  const userId: string = body.userId ?? "dev-user";

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      try {
        for await (const event of runJarvis(messages, userId, confirmedToolCallId)) {
          controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
        }
      } catch (err: any) {
        controller.enqueue(
          encoder.encode(JSON.stringify({ type: "error", data: { message: err.message } }) + "\n")
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson" },
  });
}
