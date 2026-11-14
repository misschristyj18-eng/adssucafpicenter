import { createFileRoute } from "@tanstack/react-router";
import { ProdStaffDashboard } from "@/components/pages/Prod";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/prod/")({
  head: () => seo("Production Dashboard", "Pre-orders, batches and stock for CAFPI production."),
  component: Page,
});

function Page() {
  return <Guard roles={["PROD_STAFF"]}><ProdStaffDashboard /></Guard>;
}
