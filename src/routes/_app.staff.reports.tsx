import { createFileRoute } from "@tanstack/react-router";
import SalesReport from "@/components/pages/SalesReport";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/staff/reports")({
  head: () => seo("Sales Report", "Sales by period, best sellers and transactions, with PDF and Excel downloads."),
  component: Page,
});

function Page() {
  return <Guard roles={["STAFF"]}><SalesReport /></Guard>;
}
