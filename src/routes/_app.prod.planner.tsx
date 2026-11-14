import { createFileRoute } from "@tanstack/react-router";
import { PreOrderPlanner } from "@/components/pages/Prod";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/prod/planner")({
  head: () => seo("Pre-Order Planner", "How many packs to produce and which batch fills each pre-order."),
  component: Page,
});

function Page() {
  return <Guard roles={["PROD_STAFF"]}><PreOrderPlanner /></Guard>;
}
