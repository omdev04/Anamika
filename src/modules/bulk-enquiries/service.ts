import { EnquiryStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { sendOrderEmail } from "@/modules/notifications/email";

export class BulkEnquiryValidationError extends Error {
  readonly statusCode = 400;

  constructor(message: string) {
    super(message);
    this.name = "BulkEnquiryValidationError";
  }
}

export interface BulkEnquiryInput {
  institution?: string;
  organisationName?: string;
  contact?: string;
  contactName?: string;
  phone: string;
  email: string;
  city?: string;
  products?: string | string[];
  productInterest?: string;
  quantity?: number | string;
  estimatedQty?: number | string;
  printingRequirement?: string;
  message?: string;
  notes?: string;
}

const bulkEnquirySchema = z.object({
  institution: z
    .string()
    .trim()
    .min(2, "Institution or organisation name is required")
    .max(200, "Institution name is too long"),
  contact: z
    .string()
    .trim()
    .min(2, "Contact person name is required")
    .max(120, "Contact name is too long"),
  phone: z
    .string()
    .trim()
    .min(10, "Valid 10-digit phone number is required")
    .max(20, "Phone number is too long")
    .refine((val) => val.replace(/\D/g, "").length >= 10, {
      message: "Valid 10-digit phone number is required",
    }),
  email: z
    .string()
    .trim()
    .email("Valid email address is required")
    .max(255)
    .transform((v) => v.toLowerCase()),
  city: z
    .string()
    .trim()
    .min(2, "Delivery city is required")
    .max(120, "City name is too long"),
  products: z
    .string()
    .trim()
    .min(2, "Please select or specify at least one product category")
    .max(500, "Product interest summary must not exceed 500 characters"),
  quantity: z.coerce
    .number()
    .int("Estimated quantity must be a whole number")
    .min(1, "Estimated quantity must be at least 1")
    .max(100000, "Estimated quantity is too large"),
  printingRequirement: z.string().trim().max(300).optional().default(""),
  message: z.string().trim().max(2000).optional().default(""),
});

function normalizeProducts(input: BulkEnquiryInput): string {
  const raw = input.products ?? input.productInterest;
  if (Array.isArray(raw)) {
    return raw
      .map((item) => String(item).trim())
      .filter(Boolean)
      .join(", ");
  }
  return typeof raw === "string" ? raw : "";
}

/**
 * Validates and persists a bulk/institutional order enquiry with status NEW,
 * then dispatches an admin notification email via sendOrderEmail.
 */
export async function createBulkEnquiry(input: BulkEnquiryInput) {
  const normalized = {
    institution: input.institution ?? input.organisationName ?? "",
    contact: input.contact ?? input.contactName ?? "",
    phone: input.phone ?? "",
    email: input.email ?? "",
    city: input.city ?? "",
    products: normalizeProducts(input),
    quantity: input.quantity ?? input.estimatedQty ?? 0,
    printingRequirement: input.printingRequirement ?? "",
    message: input.message ?? input.notes ?? "",
  };

  const parsed = bulkEnquirySchema.safeParse(normalized);
  if (!parsed.success) {
    throw new BulkEnquiryValidationError(
      parsed.error.issues[0]?.message || "Invalid bulk enquiry details"
    );
  }

  const data = parsed.data;
  const noteParts: string[] = [];
  if (data.printingRequirement) {
    noteParts.push(`Printing / Embroidery: ${data.printingRequirement}`);
  }
  if (data.message) {
    noteParts.push(data.message);
  }
  const combinedNotes = noteParts.join("\n") || null;

  const enquiry = await prisma.bulkEnquiry.create({
    data: {
      organisationName: data.institution,
      contactName: data.contact,
      email: data.email,
      phone: data.phone,
      city: data.city,
      estimatedQty: data.quantity,
      productInterest: data.products,
      notes: combinedNotes,
      status: EnquiryStatus.NEW,
    },
  });

  let notificationSent = false;
  try {
    const emailResult = await sendOrderEmail("BULK_ENQUIRY", {
      enquiryId: enquiry.id,
      organisationName: enquiry.organisationName,
      contactName: enquiry.contactName,
      email: enquiry.email,
      phone: enquiry.phone,
      city: enquiry.city,
      estimatedQty: enquiry.estimatedQty,
      productInterest: enquiry.productInterest,
      printingRequirement: data.printingRequirement || "None",
      message: data.message || "",
    });
    notificationSent = emailResult.success;
  } catch {
    notificationSent = false;
  }

  return { enquiry, notificationSent };
}
