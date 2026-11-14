import { createFileRoute } from "@tanstack/react-router";
import PreOrder from "@/components/pages/PreOrder";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/customer/preorder")({
  validateSearch: (s: Record<string, unknown>): { product?: number | undefined } => ({ product: Number(s["product"]) > 0 ? Number(s["product"]) : undefined }),
  head: () => seo("Pre-Order", "Reserve products from the next CAFPI production batch."),
  component: Page,
});

function Page() {
  return <Guard roles={["CUSTOMER"]}><PreOrder /></Guard>;
}
