import { createFileRoute } from "@tanstack/react-router";
import { ManageProducts } from "@/components/pages/Staff";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/staff/products")({
  validateSearch: (s: Record<string, unknown>): { filter?: string | undefined } => ({ filter: typeof s["filter"] === "string" ? s["filter"] : undefined }),
  head: () => seo("Manage Products", "Add or edit products and their journey steps."),
  component: Page,
});

function Page() {
  return <Guard roles={["STAFF"]}><ManageProducts /></Guard>;
}
