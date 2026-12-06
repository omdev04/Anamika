import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EnquiryStatus, OrderStatus, PublishStatus } from "@prisma/client";

const { mockPrisma, mockSendOrderEmail, mockGetSessionUser, mockRequireAuth } = vi.hoisted(() => {
  const tx = {
    order: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    orderStatusHistory: {
      create: vi.fn(),
    },
    customerAddress: {
      findMany: vi.fn(),
      count: vi.fn(),
      updateMany: vi.fn(),
      create: vi.fn(),
      deleteMany: vi.fn(),
    },
  };

  return {
    mockPrisma: {
      ...tx,
      customer: {
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      customerAddress: {
        findMany: vi.fn(),
        count: vi.fn(),
        updateMany: vi.fn(),
        create: vi.fn(),
        deleteMany: vi.fn(),
      },
      productVariant: {
        findFirst: vi.fn(),
      },
      wishlist: {
        findUnique: vi.fn(),
        upsert: vi.fn(),
      },
      wishlistItem: {
        upsert: vi.fn(),
        deleteMany: vi.fn(),
      },
      bulkEnquiry: {
        create: vi.fn(),
      },
      banner: {
        findMany: vi.fn(),
      },
      homepageSection: {
        findMany: vi.fn(),
      },
      faq: {
        findMany: vi.fn(),
      },
      testimonial: {
        findMany: vi.fn(),
      },
      $transaction: vi.fn(async (cb: (client: typeof tx) => Promise<unknown>) => cb(tx)),
    },
    mockSendOrderEmail: vi.fn(),
    mockGetSessionUser: vi.fn(),
    mockRequireAuth: vi.fn(),
  };
});

vi.mock("@/lib/db", () => ({
  prisma: mockPrisma,
}));

vi.mock("@/modules/notifications/email", () => ({
  sendOrderEmail: mockSendOrderEmail,
}));

vi.mock("@/modules/auth/session", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/modules/auth/session")>();
  return {
    ...actual,
    getSessionUser: mockGetSessionUser,
    requireAuth: mockRequireAuth,
  };
});

import { AuthError } from "@/modules/auth/rbac";
import { resetRateLimitStore } from "@/lib/rate-limit";
import { signOrderAccessToken } from "@/modules/checkout/service";
import { getPublishedHomeCmsData } from "@/modules/cms/service";
import {
  BulkEnquiryValidationError,
  createBulkEnquiry,
} from "@/modules/bulk-enquiries/service";
import {
  OrderAccessDeniedError,
  OrderCancellationError,
  getGuestOrderByToken,
  requestOrderCancellation,
} from "@/modules/orders/service";
import { POST as bulkEnquiryPost } from "@/app/api/bulk-enquiries/route";
import { POST as cancelOrderPost } from "@/app/api/orders/[orderNumber]/cancel/route";
import { GET as invoiceOrderGet } from "@/app/api/orders/[orderNumber]/invoice/route";
import { GET as trackOrderGet } from "@/app/api/orders/[orderNumber]/track/route";
import { PATCH as profilePatch } from "@/app/api/account/profile/route";
import {
  GET as addressesGet,
  POST as addressesPost,
} from "@/app/api/account/addresses/route";
import { POST as wishlistPost } from "@/app/api/account/wishlist/route";

describe("Customer Account, Guest Tracking, Order Cancellation, Bulk Enquiries & CMS", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitStore();
    mockGetSessionUser.mockResolvedValue(null);
    mockSendOrderEmail.mockResolvedValue({ success: true, logId: "log_1" });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe("Guest order tracking", () => {
    it("rejects invalid or tampered accessToken", async () => {
      const validToken = signOrderAccessToken("AG-TRACK-101", "guest@example.com");
      const tamperedToken = `${validToken.slice(0, -4)}XXXX`;

      await expect(
        getGuestOrderByToken("AG-TRACK-101", tamperedToken)
      ).rejects.toBeInstanceOf(OrderAccessDeniedError);

      await expect(
        getGuestOrderByToken("AG-TRACK-999", validToken)
      ).rejects.toBeInstanceOf(OrderAccessDeniedError);

      expect(mockPrisma.order.findUnique).not.toHaveBeenCalled();
    });

    it("returns order details for a valid guest accessToken", async () => {
      const token = signOrderAccessToken("AG-TRACK-101", "guest@example.com");
      mockPrisma.order.findUnique.mockResolvedValueOnce({
        id: "ord_101",
        orderNumber: "AG-TRACK-101",
        orderStatus: OrderStatus.CONFIRMED,
        paymentStatus: "PAID",
        paymentMethod: "RAZORPAY",
        subtotal: "850.00",
        discountTotal: "0.00",
        shippingTotal: "79.00",
        taxTotal: "0.00",
        grandTotal: "929.00",
        guestEmail: "guest@example.com",
        guestPhone: "9876543210",
        shippingAddressJson: JSON.stringify({
          fullName: "Dr. Meera",
          city: "Pune",
          state: "Maharashtra",
          pincode: "411001",
        }),
        createdAt: new Date("2026-01-01T10:00:00Z"),
        items: [],
        statusHistory: [],
        shipments: [],
        invoice: null,
      });

      const order = await getGuestOrderByToken("AG-TRACK-101", token);
      expect(order.orderNumber).toBe("AG-TRACK-101");
      expect(order.orderStatus).toBe(OrderStatus.CONFIRMED);
    });
  });

  describe("Order cancellation rules", () => {
    it("succeeds when order is in CONFIRMED status", async () => {
      const token = signOrderAccessToken("AG-CAN-1", "buyer@example.com");
      const orderRecord = {
        id: "ord_can_1",
        orderNumber: "AG-CAN-1",
        customerId: null,
        guestEmail: "buyer@example.com",
        orderStatus: OrderStatus.CONFIRMED,
        items: [
          {
            id: "oi_1",
            sku: "AG-APR-M",
            productName: "Classic Doctor Apron",
            isCustomised: false,
            customisation: null,
          },
        ],
      };

      mockPrisma.order.findUnique
        .mockResolvedValueOnce(orderRecord)
        .mockResolvedValueOnce({ id: "ord_can_1", orderStatus: OrderStatus.CONFIRMED });
      mockPrisma.order.update.mockResolvedValueOnce({
        id: "ord_can_1",
        orderNumber: "AG-CAN-1",
        orderStatus: OrderStatus.CANCELLATION_REQUESTED,
      });
      mockPrisma.orderStatusHistory.create.mockResolvedValueOnce({});

      const updated = await requestOrderCancellation(
        "AG-CAN-1",
        { accessToken: token },
        "Ordered wrong size by mistake"
      );

      expect(updated.orderStatus).toBe(OrderStatus.CANCELLATION_REQUESTED);
      expect(mockPrisma.order.update).toHaveBeenCalledWith({
        where: { id: "ord_can_1" },
        data: { orderStatus: OrderStatus.CANCELLATION_REQUESTED },
      });
      expect(mockPrisma.orderStatusHistory.create).toHaveBeenCalledTimes(1);
    });

    it("rejects cancellation when order is in SHIPPED status", async () => {
      mockPrisma.order.findUnique.mockResolvedValueOnce({
        id: "ord_shipped",
        orderNumber: "AG-SHIP-1",
        customerId: "cust_1",
        guestEmail: "cust@example.com",
        orderStatus: OrderStatus.SHIPPED,
        items: [],
      });

      await expect(
        requestOrderCancellation("AG-SHIP-1", { customerId: "cust_1" }, "Changed my mind")
      ).rejects.toMatchObject({
        name: OrderCancellationError.name,
        statusCode: 400,
      });

      expect(mockPrisma.order.update).not.toHaveBeenCalled();
    });

    it("rejects cancellation for PROCESSING orders containing a personalised Name Plate", async () => {
      mockPrisma.order.findUnique.mockResolvedValueOnce({
        id: "ord_np_proc",
        orderNumber: "AG-NP-PROC",
        customerId: "cust_1",
        guestEmail: "cust@example.com",
        orderStatus: OrderStatus.PROCESSING,
        items: [
          {
            id: "oi_np",
            sku: "AG-NP-STD-PIN",
            productName: "Custom Engraved Name Plate",
            isCustomised: true,
            customisation: {
              categoryKey: "Doctor",
              snapshotPayloadJson: JSON.stringify({
                kind: "NAME_PLATE",
                category: "Doctor",
                printedName: "Dr. R. Sharma",
              }),
            },
          },
        ],
      });

      await expect(
        requestOrderCancellation("AG-NP-PROC", { customerId: "cust_1" }, "Need to change spelling")
      ).rejects.toMatchObject({
        name: OrderCancellationError.name,
        statusCode: 400,
      });

      expect(mockPrisma.order.update).not.toHaveBeenCalled();
    });

    it("handles POST /api/orders/[orderNumber]/cancel via session customer", async () => {
      mockGetSessionUser.mockResolvedValueOnce({
        id: "cust_99",
        sessionId: "sess_99",
        type: "CUSTOMER",
        email: "cust99@example.com",
        name: "Dr. Kavita",
        phone: "9876543210",
        roles: [],
        permissions: [],
      });
      mockPrisma.order.findUnique
        .mockResolvedValueOnce({
          id: "ord_99",
          orderNumber: "AG-99",
          customerId: "cust_99",
          guestEmail: null,
          orderStatus: OrderStatus.CONFIRMED,
          items: [],
        })
        .mockResolvedValueOnce({
          id: "ord_99",
          orderStatus: OrderStatus.CONFIRMED,
        });
      mockPrisma.order.update.mockResolvedValueOnce({
        id: "ord_99",
        orderNumber: "AG-99",
        orderStatus: OrderStatus.CANCELLATION_REQUESTED,
      });
      mockPrisma.orderStatusHistory.create.mockResolvedValueOnce({});

      const req = new Request("http://localhost/api/orders/AG-99/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Need a larger size" }),
      });

      const res = await cancelOrderPost(req, {
        params: Promise.resolve({ orderNumber: "AG-99" }),
      });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.order.orderStatus).toBe(OrderStatus.CANCELLATION_REQUESTED);
    });
  });

  describe("Bulk enquiries & rate limiting", () => {
    it("persists BulkEnquiry with status NEW and dispatches admin notification", async () => {
      mockPrisma.bulkEnquiry.create.mockImplementationOnce(async ({ data }) => ({
        id: "enq_1",
        ...data,
        createdAt: new Date("2026-01-01T10:00:00Z"),
        updatedAt: new Date("2026-01-01T10:00:00Z"),
      }));

      const result = await createBulkEnquiry({
        institution: "Apollo City Hospital",
        contact: "Ramesh Nair",
        phone: "9876543210",
        email: "procurement@apollo-example.in",
        city: "Bengaluru",
        products: ["Medical Aprons", "OT Scrubs"],
        quantity: 120,
        printingRequirement: "Hospital crest embroidery on left chest pocket",
        message: "Need delivery within 3 weeks with GST invoice.",
      });

      expect(result.enquiry.status).toBe(EnquiryStatus.NEW);
      expect(result.enquiry.organisationName).toBe("Apollo City Hospital");
      expect(result.enquiry.estimatedQty).toBe(120);
      expect(mockPrisma.bulkEnquiry.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            organisationName: "Apollo City Hospital",
            contactName: "Ramesh Nair",
            email: "procurement@apollo-example.in",
            phone: "9876543210",
            city: "Bengaluru",
            estimatedQty: 120,
            productInterest: "Medical Aprons, OT Scrubs",
            status: EnquiryStatus.NEW,
          }),
        })
      );
      expect(mockSendOrderEmail).toHaveBeenCalledWith(
        "BULK_ENQUIRY",
        expect.objectContaining({
          organisationName: "Apollo City Hospital",
          contactName: "Ramesh Nair",
          estimatedQty: 120,
        })
      );
    });

    it("rejects invalid bulk enquiry payload", async () => {
      await expect(
        createBulkEnquiry({
          institution: "",
          contact: "A",
          phone: "123",
          email: "not-an-email",
          city: "",
          products: "",
          quantity: 0,
        })
      ).rejects.toBeInstanceOf(BulkEnquiryValidationError);
      expect(mockPrisma.bulkEnquiry.create).not.toHaveBeenCalled();
    });

    it("enforces rate limit (429) on POST /api/bulk-enquiries", async () => {
      mockPrisma.bulkEnquiry.create.mockImplementation(async ({ data }) => ({
        id: "enq_rl",
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));

      const makeRequest = () =>
        new Request("http://localhost/api/bulk-enquiries", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "203.0.113.42",
          },
          body: JSON.stringify({
            institution: "St. Jude Medical College",
            contact: "Dr. Anita",
            phone: "9876543210",
            email: "dean@stjude-example.edu",
            city: "Chennai",
            products: "Student Lab Coats",
            quantity: 50,
            printingRequirement: "College emblem",
            message: "Annual batch order",
          }),
        });

      for (let i = 0; i < 5; i++) {
        const res = await bulkEnquiryPost(makeRequest());
        expect(res.status).toBe(201);
      }

      const limitedRes = await bulkEnquiryPost(makeRequest());
      expect(limitedRes.status).toBe(429);
      expect(limitedRes.headers.get("Retry-After")).toBeTruthy();
    });
  });

  describe("CMS service", () => {
    it("returns published home CMS data and falls back gracefully when DB is unavailable", async () => {
      vi.stubEnv("DATABASE_URL", "mysql://user:pass@localhost:3306/anamika");
      mockPrisma.banner.findMany.mockResolvedValueOnce([
        {
          id: "ban_1",
          title: "Monsoon Scrubs Collection",
          subtitle: "Breathable poly-viscose sets",
          imageUrl: "/images/banner.jpg",
          ctaLabel: "Shop Scrubs",
          ctaUrl: "/category/ot-scrubs",
          placement: "HERO",
          sortOrder: 1,
          status: PublishStatus.PUBLISHED,
        },
      ]);
      mockPrisma.homepageSection.findMany.mockResolvedValueOnce([
        {
          id: "sec_1",
          key: "trust_highlights",
          title: "Trusted by 400+ Clinics",
          subtitle: "Quality assured",
          payloadJson: JSON.stringify({ items: ["Fast dispatch"] }),
          sortOrder: 1,
          status: PublishStatus.PUBLISHED,
        },
      ]);
      mockPrisma.faq.findMany.mockResolvedValueOnce([
        {
          id: "faq_1",
          question: "Do you provide GST invoices?",
          answer: "Yes, for every order.",
          category: "Billing",
          sortOrder: 1,
          status: PublishStatus.PUBLISHED,
        },
      ]);
      mockPrisma.testimonial.findMany.mockResolvedValueOnce([
        {
          id: "test_1",
          authorName: "Dr. S. Verma",
          authorRole: "Surgeon",
          institution: "Metro Hospital",
          quote: "Excellent fit and stitching.",
          rating: 5,
          sortOrder: 1,
          status: PublishStatus.PUBLISHED,
        },
      ]);

      const data = await getPublishedHomeCmsData();
      expect(data.banners).toHaveLength(1);
      expect(data.homepageSections[0]?.payload).toEqual({ items: ["Fast dispatch"] });
      expect(data.faqs).toHaveLength(1);
      expect(data.testimonials).toHaveLength(1);

      // Graceful DB-unavailable fallback
      vi.stubEnv("DATABASE_URL", "");
      const fallback = await getPublishedHomeCmsData();
      expect(fallback).toEqual({
        banners: [],
        homepageSections: [],
        faqs: [],
        testimonials: [],
      });
    });
  });

  describe("Guest tracking & cancellation API routes and account APIs", () => {
    it("GET /api/orders/[orderNumber]/track rejects invalid token with 403", async () => {
      const req = new Request(
        "http://localhost/api/orders/AG-TRACK-200/track?token=invalid.token",
        {
          headers: { "x-forwarded-for": "198.51.100.10" },
        }
      );

      const res = await trackOrderGet(req, {
        params: Promise.resolve({ orderNumber: "AG-TRACK-200" }),
      });
      expect(res.status).toBe(403);
      expect(mockPrisma.order.findUnique).not.toHaveBeenCalled();
    });

    it("allows cancellation in PROCESSING when order has no personalised Name Plate", async () => {
      mockPrisma.order.findUnique
        .mockResolvedValueOnce({
          id: "ord_proc_ok",
          orderNumber: "AG-PROC-OK",
          customerId: "cust_2",
          guestEmail: null,
          orderStatus: OrderStatus.PROCESSING,
          items: [
            {
              id: "oi_emb",
              sku: "AG-SCRUB-L",
              productName: "OT Scrub Suit",
              isCustomised: true,
              customisation: {
                categoryKey: "EMBROIDERY",
                snapshotPayloadJson: JSON.stringify({
                  kind: "EMBROIDERY",
                  customText: "Dr. Patel",
                }),
              },
            },
          ],
        })
        .mockResolvedValueOnce({
          id: "ord_proc_ok",
          orderStatus: OrderStatus.PROCESSING,
        });
      mockPrisma.order.update.mockResolvedValueOnce({
        id: "ord_proc_ok",
        orderNumber: "AG-PROC-OK",
        orderStatus: OrderStatus.CANCELLATION_REQUESTED,
      });
      mockPrisma.orderStatusHistory.create.mockResolvedValueOnce({});

      const updated = await requestOrderCancellation(
        "AG-PROC-OK",
        { customerId: "cust_2" },
        "Need to change delivery address"
      );
      expect(updated.orderStatus).toBe(OrderStatus.CANCELLATION_REQUESTED);
    });

    it("enforces customer authentication and supports profile, address, and wishlist updates", async () => {
      mockRequireAuth.mockRejectedValueOnce(new AuthError("Authentication required"));
      const unauthRes = await addressesGet(
        new Request("http://localhost/api/account/addresses")
      );
      expect(unauthRes.status).toBe(401);

      const customerUser = {
        id: "cust_50",
        sessionId: "sess_50",
        type: "CUSTOMER" as const,
        email: "dr.mehta@example.com",
        name: "Dr. Mehta",
        phone: "9876543210",
        roles: [],
        permissions: [],
      };
      mockRequireAuth.mockResolvedValue(customerUser);

      mockPrisma.customer.update.mockResolvedValueOnce({
        id: "cust_50",
        name: "Dr. R. Mehta",
        email: "dr.mehta@example.com",
        phone: "9876501234",
        gstin: "27AABCU9603R1ZM",
        createdAt: new Date(),
      });
      const profRes = await profilePatch(
        new Request("http://localhost/api/account/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: "Dr. R. Mehta",
            phone: "9876501234",
            gstin: "27aabcu9603r1zm",
          }),
        })
      );
      expect(profRes.status).toBe(200);
      const profJson = await profRes.json();
      expect(profJson.profile.gstin).toBe("27AABCU9603R1ZM");

      mockPrisma.customerAddress.count.mockResolvedValueOnce(0);
      mockPrisma.customerAddress.create.mockResolvedValueOnce({
        id: "addr_1",
        customerId: "cust_50",
        fullName: "Dr. R. Mehta",
        phone: "9876501234",
        addressLine1: "14 Hospital Road",
        city: "Pune",
        state: "Maharashtra",
        pincode: "411001",
        country: "India",
        isDefault: true,
      });
      const addrRes = await addressesPost(
        new Request("http://localhost/api/account/addresses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: "Dr. R. Mehta",
            phone: "9876501234",
            addressLine1: "14 Hospital Road",
            city: "Pune",
            state: "Maharashtra",
            pincode: "411001",
          }),
        })
      );
      expect(addrRes.status).toBe(201);

      mockPrisma.productVariant.findFirst.mockResolvedValueOnce({ id: "var_1" });
      mockPrisma.wishlist.upsert.mockResolvedValueOnce({ id: "wl_1" });
      mockPrisma.wishlistItem.upsert.mockResolvedValueOnce({
        id: "wli_1",
        wishlistId: "wl_1",
        variantId: "var_1",
      });
      const wishRes = await wishlistPost(
        new Request("http://localhost/api/account/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ variantId: "var_1" }),
        })
      );
      expect(wishRes.status).toBe(201);
    });

    it("POST /api/orders/[orderNumber]/cancel rejects unauthenticated/invalid-token requests before DB lookup and rate limits", async () => {
      const unauthReq = new Request("http://localhost/api/orders/AG-NOAUTH/cancel", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "198.51.100.77",
        },
        body: JSON.stringify({ reason: "Cancel without auth" }),
      });
      const unauthRes = await cancelOrderPost(unauthReq, {
        params: Promise.resolve({ orderNumber: "AG-NOAUTH" }),
      });
      expect(unauthRes.status).toBe(401);
      expect(mockPrisma.order.findUnique).not.toHaveBeenCalled();

      const badTokenReq = new Request("http://localhost/api/orders/AG-NOAUTH/cancel", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "198.51.100.77",
        },
        body: JSON.stringify({ reason: "Cancel bad token", accessToken: "bad.token" }),
      });
      const badTokenRes = await cancelOrderPost(badTokenReq, {
        params: Promise.resolve({ orderNumber: "AG-NOAUTH" }),
      });
      expect(badTokenRes.status).toBe(403);
      expect(mockPrisma.order.findUnique).not.toHaveBeenCalled();
    });

    it("GET /api/orders/[orderNumber]/invoice rejects CANCELLED orders with 409", async () => {
      const token = signOrderAccessToken("AG-CANC-INV", "guest@example.com");
      mockPrisma.order.findUnique.mockResolvedValueOnce({
        id: "ord_canc_inv",
        orderNumber: "AG-CANC-INV",
        customerId: null,
        orderStatus: OrderStatus.CANCELLED,
      });

      const req = new Request(
        `http://localhost/api/orders/AG-CANC-INV/invoice?token=${encodeURIComponent(token)}`
      );
      const res = await invoiceOrderGet(req, {
        params: Promise.resolve({ orderNumber: "AG-CANC-INV" }),
      });
      expect(res.status).toBe(409);
    });
  });
});
