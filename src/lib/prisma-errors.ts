import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";

/**
 * Maps Prisma known request errors (P2025 not found -> 404, P2003 invalid FK -> 400)
 * to clean HTTP responses instead of unhandled 500s.
 */
export function prismaErrorResponse(error: unknown): NextResponse | null {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2025") {
      return NextResponse.json({ error: "Requested record was not found" }, { status: 404 });
    }
    if (error.code === "P2003") {
      return NextResponse.json(
        { error: "Referenced related record does not exist" },
        { status: 400 }
      );
    }
  }
  return null;
}
