import { NextResponse } from "next/server";
import {
  getClearSessionCookieOptions,
  readSessionToken,
  revokeSession,
} from "@/modules/auth/session";

export async function POST(req: Request): Promise<NextResponse> {
  const rawToken = await readSessionToken(req);
  if (rawToken) {
    await revokeSession(rawToken);
  }

  const res = NextResponse.json({ ok: true }, { status: 200 });
  res.cookies.set(getClearSessionCookieOptions(req));
  return res;
}
