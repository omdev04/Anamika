import { NextResponse } from "next/server";
import { getSessionUser } from "@/modules/auth/session";

export async function GET(req: Request): Promise<NextResponse> {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required" },
      {
        status: 401,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }

  return NextResponse.json(
    { user },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
