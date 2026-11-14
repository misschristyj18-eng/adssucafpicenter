import { createFileRoute } from "@tanstack/react-router";
import { CustomerDashboard } from "@/components/pages/Customer";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/customer/")({
  head: () => seo("My Dashboard", "Your active orders, pickup codes and freshness alerts."),
  component: Page,
});

function Page() {
  return <Guard roles={["CUSTOMER"]}><CustomerDashboard /></Guard>;
}
