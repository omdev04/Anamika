import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/modules/auth/session";
import { RegisterClient } from "./RegisterClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Create Customer Account",
  description:
    "Register for an Anamika Garments customer account to save addresses, track orders, and manage wishlists.",
};

export default async function AccountRegisterPage() {
  if (process.env.DATABASE_URL) {
    const user = await getSessionUser().catch(() => null);
    if (user?.type === "CUSTOMER") {
      redirect("/account");
    }
  }

  return <RegisterClient />;
}
