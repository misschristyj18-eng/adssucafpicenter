import { createFileRoute } from "@tanstack/react-router";
import SalesReport from "@/components/pages/SalesReport";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/admin/reports")({
  head: () => seo("Sales Report", "Sales by period, best sellers and transactions."),
  component: Page,
});

function Page() {
  return <Guard roles={[]}><SalesReport /></Guard>;
}
