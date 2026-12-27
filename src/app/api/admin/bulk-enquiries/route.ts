import { EnquiryStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { prismaErrorResponse } from "@/lib/prisma-errors";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";

const updateEnquirySchema = z.object({
  id: z.string().trim().min(1),
  status: z.nativeEnum(EnquiryStatus).optional(),
  note: z.string().trim().max(2000).optional(),
});

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "enquiries:read");

    const enquiries = await prisma.bulkEnquiry.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        enquiryNotes: {
          orderBy: { createdAt: "desc" },
          include: { author: { select: { id: true, name: true } } },
        },
      },
    });

    return NextResponse.json({
      enquiries: enquiries.map((e) => ({
        ...e,
        createdAt: e.createdAt.toISOString(),
        updatedAt: e.updatedAt.toISOString(),
        enquiryNotes: e.enquiryNotes.map((n) => ({
          ...n,
          createdAt: n.createdAt.toISOString(),
        })),
      })),
    });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    const prismaRes = prismaErrorResponse(error);
    if (prismaRes) return prismaRes;
    throw error;
  }
}

export async function PATCH(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "enquiries:write");

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const parsed = updateEnquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid bulk enquiry update payload" },
        { status: 400 }
      );
    }

    const { id, status, note } = parsed.data;
    const enquiry = await prisma.$transaction(async (tx) => {
      if (status) {
        await tx.bulkEnquiry.update({ where: { id }, data: { status } });
      } else {
        await tx.bulkEnquiry.findUniqueOrThrow({ where: { id } });
      }

      if (note?.trim()) {
        await tx.enquiryNote.create({
          data: {
            enquiryId: id,
            authorId: user.id,
            note: note.trim(),
          },
        });
      }

      return tx.bulkEnquiry.findUniqueOrThrow({
        where: { id },
        include: {
          enquiryNotes: {
            orderBy: { createdAt: "desc" },
            include: { author: { select: { id: true, name: true } } },
          },
        },
      });
    });

    return NextResponse.json({
      enquiry: {
        ...enquiry,
        createdAt: enquiry.createdAt.toISOString(),
        updatedAt: enquiry.updatedAt.toISOString(),
        enquiryNotes: enquiry.enquiryNotes.map((n) => ({
          ...n,
          createdAt: n.createdAt.toISOString(),
        })),
      },
    });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    const prismaRes = prismaErrorResponse(error);
    if (prismaRes) return prismaRes;
    throw error;
  }
}
