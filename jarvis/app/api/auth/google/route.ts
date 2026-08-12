import { NextRequest, NextResponse } from "next/server";
import { getGoogleAuthUrl } from "@/lib/auth/google";

export async function GET(req: NextRequest) {
  // TODO(auth): replace with the real authenticated user id once auth is added.
  const userId = req.nextUrl.searchParams.get("userId") ?? "dev-user";
  return NextResponse.redirect(getGoogleAuthUrl(userId));
}
