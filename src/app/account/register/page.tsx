import type { Metadata } from "next";
import { RegisterClient } from "./RegisterClient";

export const metadata: Metadata = {
  title: "Create Customer Account",
  description:
    "Register for an Anamika Garments customer account to save addresses, track orders, and manage wishlists.",
};

export default function AccountRegisterPage() {
  return <RegisterClient />;
}
