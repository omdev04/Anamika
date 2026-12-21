import type { Metadata } from "next";
import { Suspense } from "react";
import { BrandLoader } from "@/components/ui/BrandLoader";
import { LoginClient } from "./LoginClient";

export const metadata: Metadata = {
  title: "Customer Sign In",
  description:
    "Sign in to your Anamika Garments customer account to track orders, download GST invoices, and manage saved addresses.",
};

export default function AccountLoginPage() {
  return (
    <Suspense fallback={<BrandLoader label="Loading sign in..." size="md" fullScreen />}>
      <LoginClient />
    </Suspense>
  );
}
