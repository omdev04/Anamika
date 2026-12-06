import { NextResponse } from "next/server";
import {
  RazorpayConfigError,
  RazorpaySignatureError,
  RazorpayVerificationError,
  handleRazorpayWebhook,
} from "@/modules/payments/razorpay";

export async function POST(req: Request): Promise<NextResponse> {
  const signature = req.headers.get("x-razorpay-signature")?.trim() || "";
  const eventId = req.headers.get("x-razorpay-event-id")?.trim() || undefined;

  if (!signature) {
    return NextResponse.json({ error: "Missing x-razorpay-signature header" }, { status: 401 });
  }

  let rawBody = "";
  try {
    rawBody = await req.text();
  } catch {
    return NextResponse.json({ error: "Unable to read request body" }, { status: 400 });
  }

  try {
    const result = await handleRazorpayWebhook(rawBody, signature, eventId);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (
      error instanceof RazorpaySignatureError ||
      error instanceof RazorpayVerificationError ||
      error instanceof RazorpayConfigError
    ) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    return NextResponse.json(
      { error: "Failed to process Razorpay webhook" },
      { status: 500 }
    );
  }
}
