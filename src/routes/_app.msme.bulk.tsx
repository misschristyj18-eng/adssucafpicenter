import { createFileRoute } from "@tanstack/react-router";
import { BulkOrderRequest } from "@/components/pages/Msme";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/msme/bulk")({
  validateSearch: (s: Record<string, unknown>): { product?: number | undefined } => ({ product: Number(s["product"]) > 0 ? Number(s["product"]) : undefined }),
  head: () => seo("Request Bulk Order", "Request a quote for 20 or more packs of a CAFPI product."),
  component: Page,
});

function Page() {
  return <Guard roles={["MSME"]}><BulkOrderRequest /></Guard>;
}
