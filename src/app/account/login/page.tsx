import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/modules/auth/session";
import { LoginClient } from "./LoginClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Customer Sign In",
  description:
    "Sign in to your Anamika Garments customer account to track orders, download GST invoices, and manage saved addresses.",
};

export default async function AccountLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  if (process.env.DATABASE_URL) {
    const user = await getSessionUser().catch(() => null);
    if (user?.type === "CUSTOMER") {
      redirect("/account");
    }
  }

  return <LoginClient nextUrl={next || "/account"} />;
}
