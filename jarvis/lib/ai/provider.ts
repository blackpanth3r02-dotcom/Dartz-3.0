import Anthropic from "@anthropic-ai/sdk";

// Abstraction so the model provider could be swapped later without
// touching the orchestrator. For now, Claude is the only implementation.

let client: Anthropic | null = null;

export function getAIClient(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set. Add it to .env.local — see docs/CONNECTIONS.md"
    );
  }
  if (!client) {
    client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return client;
}

export const DEFAULT_MODEL = "claude-sonnet-4-6";
