import { createFileRoute } from "@tanstack/react-router";
import PublicShop from "@/components/pages/PublicShop";
import { PublicLayout } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/shop")({
  validateSearch: (s: Record<string, unknown>): { category?: string | undefined; product?: number | undefined } => ({ category: typeof s["category"] === "string" ? s["category"] : typeof s["cat"] === "string" ? s["cat"] : undefined, product: Number(s["product"]) > 0 ? Number(s["product"]) : undefined }),
  head: () => seo("Shop", "Browse CAFPI fish crackers, fish chips, plant-based chips and dried fish. Order for pickup or pre-order the next batch."),
  component: Page,
});

function Page() {
  return <PublicLayout><PublicShop /></PublicLayout>;
}
