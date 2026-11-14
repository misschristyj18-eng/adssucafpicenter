import { createFileRoute } from "@tanstack/react-router";
import { Inventory } from "@/components/pages/Prod";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/prod/inventory")({
  validateSearch: (s: Record<string, unknown>): { filter?: string | undefined } => ({ filter: typeof s["filter"] === "string" ? s["filter"] : undefined }),
  head: () => seo("Inventory / Stock", "Add or remove packs from stock."),
  component: Page,
});

function Page() {
  return <Guard roles={["PROD_STAFF"]}><Inventory /></Guard>;
}
