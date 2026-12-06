import { NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/modules/auth/session";
import {
  BulkEnquiryValidationError,
  createBulkEnquiry,
  type BulkEnquiryInput,
} from "@/modules/bulk-enquiries/service";

const BULK_ENQUIRY_RATE_LIMIT = 5;
const BULK_ENQUIRY_WINDOW_MS = 15 * 60 * 1000;

export async function POST(req: Request): Promise<NextResponse> {
  const ip = getClientIp(req);
  const rateLimit = checkRateLimit(
    `bulk-enquiry:${ip}`,
    BULK_ENQUIRY_RATE_LIMIT,
    BULK_ENQUIRY_WINDOW_MS
  );

  if (!rateLimit.allowed) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((rateLimit.resetAt - Date.now()) / 1000)
    );
    return NextResponse.json(
      { error: "Too many bulk enquiry submissions. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfterSec) },
      }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body" },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Bulk enquiry payload must be a JSON object" },
      { status: 400 }
    );
  }

  try {
    const result = await createBulkEnquiry(body as BulkEnquiryInput);
    return NextResponse.json(
      {
        enquiry: {
          id: result.enquiry.id,
          organisationName: result.enquiry.organisationName,
          contactName: result.enquiry.contactName,
          email: result.enquiry.email,
          phone: result.enquiry.phone,
          city: result.enquiry.city,
          estimatedQty: result.enquiry.estimatedQty,
          productInterest: result.enquiry.productInterest,
          status: result.enquiry.status,
          createdAt: result.enquiry.createdAt,
        },
        notificationSent: result.notificationSent,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof BulkEnquiryValidationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: "Unable to submit bulk enquiry. Please try again." },
      { status: 500 }
    );
  }
}
