import "server-only";
import { google } from "googleapis";
import { getSupabaseAdmin } from "@/lib/db/supabase";
import { encrypt, decrypt } from "@/lib/crypto";

const SCOPES = [
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.compose",
  "https://www.googleapis.com/auth/gmail.send",
  "https://www.googleapis.com/auth/gmail.modify",
  "https://www.googleapis.com/auth/calendar",
  "https://www.googleapis.com/auth/drive",
];

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set. See docs/CONNECTIONS.md`);
  return v;
}

export function getOAuthClient() {
  return new google.auth.OAuth2(
    requireEnv("GOOGLE_CLIENT_ID"),
    requireEnv("GOOGLE_CLIENT_SECRET"),
    requireEnv("GOOGLE_REDIRECT_URI")
  );
}

export function getGoogleAuthUrl(userId: string): string {
  const client = getOAuthClient();
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent", // forces a refresh_token every time, needed for repeated re-auth in dev
    scope: SCOPES,
    state: userId,
  });
}

export async function handleGoogleCallback(code: string, userId: string) {
  const client = getOAuthClient();
  const { tokens } = await client.getToken(code);
  if (!tokens.refresh_token) {
    throw new Error(
      "No refresh token returned. Revoke prior access at myaccount.google.com/permissions and try again."
    );
  }
  const db = getSupabaseAdmin();
  await db.from("oauth_tokens").upsert({
    user_id: userId,
    provider: "google",
    refresh_token_encrypted: encrypt(tokens.refresh_token),
    scope: tokens.scope,
    updated_at: new Date().toISOString(),
  });
}

// Returns an OAuth2 client with a live access token, refreshing from the
// stored (encrypted) refresh token as needed. Throws if the user hasn't
// connected Google yet.
export async function getAuthorizedGoogleClient(userId: string) {
  const db = getSupabaseAdmin();
  const { data, error } = await db
    .from("oauth_tokens")
    .select("refresh_token_encrypted")
    .eq("user_id", userId)
    .eq("provider", "google")
    .single();

  if (error || !data) {
    throw new Error(
      "Google isn't connected for this user yet. Visit /api/auth/google to connect."
    );
  }

  const client = getOAuthClient();
  client.setCredentials({ refresh_token: decrypt(data.refresh_token_encrypted) });
  await client.getAccessToken(); // triggers refresh, throws if the refresh token was revoked
  return client;
}
