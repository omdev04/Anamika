import type { Metadata } from "next";
import { BulkOrdersClient } from "./BulkOrdersClient";

export const metadata: Metadata = {
  title: "Bulk & Institutional Orders",
  description:
    "Request wholesale quotes for hospital uniforms, medical college aprons, OT scrubs, custom logo embroidery, and bulk name plates across India.",
  alternates: { canonical: "/bulk-orders" },
};

export default function BulkOrdersPage() {
  return <BulkOrdersClient />;
}
