import { NextResponse } from "next/server";
import { z } from "zod";
import {
  RazorpayConfigError,
  RazorpayOrderNotFoundError,
  RazorpaySignatureError,
  RazorpayVerificationError,
  verifyAndReconcileRazorpayPayment,
} from "@/modules/payments/razorpay";

const verifySchema = z.object({
  orderId: z.string().trim().min(1),
  razorpayOrderId: z.string().trim().min(1),
  razorpayPaymentId: z.string().trim().min(1),
  razorpaySignature: z.string().trim().min(1),
  accessToken: z.string().trim().optional(),
});

export async function POST(req: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
  }

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid payment verification payload" },
      { status: 400 }
    );
  }

  try {
    const result = await verifyAndReconcileRazorpayPayment(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (
      error instanceof RazorpaySignatureError ||
      error instanceof RazorpayVerificationError ||
      error instanceof RazorpayOrderNotFoundError ||
      error instanceof RazorpayConfigError
    ) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    console.error("[razorpay/verify] unexpected error:", error);
    console.error("[Razorpay Verify Error]", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error && error.message
            ? `Unable to verify Razorpay payment: ${error.message}`
            : "Unable to verify Razorpay payment",
      },
      { status: 500 }
    );
  }
}
