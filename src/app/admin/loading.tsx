import { BrandLoader } from "@/components/ui/BrandLoader";

export default function AdminLoading() {
  return <BrandLoader label="Loading dashboard..." sublabel="Fetching latest records" size="md" />;
}
