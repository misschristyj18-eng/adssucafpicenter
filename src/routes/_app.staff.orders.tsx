import { createFileRoute } from "@tanstack/react-router";
import { ManageOrders } from "@/components/pages/Staff";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/staff/orders")({
  validateSearch: (s: Record<string, unknown>): { status?: string | undefined; code?: string | undefined } => ({ status: typeof s["status"] === "string" ? s["status"] : undefined, code: typeof s["code"] === "string" ? s["code"] : undefined }),
  head: () => seo("Orders", "Review orders and update their status."),
  component: Page,
});

function Page() {
  return <Guard roles={["STAFF"]}><ManageOrders /></Guard>;
}
