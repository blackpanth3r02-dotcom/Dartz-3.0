import { NextRequest, NextResponse } from "next/server";
import { handleGoogleCallback } from "@/lib/auth/google";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const userId = req.nextUrl.searchParams.get("state") ?? "dev-user";

  if (!code) {
    return NextResponse.json({ error: "Missing authorization code" }, { status: 400 });
  }

  try {
    await handleGoogleCallback(code, userId);
    return NextResponse.redirect(new URL("/?connected=google", req.url));
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
