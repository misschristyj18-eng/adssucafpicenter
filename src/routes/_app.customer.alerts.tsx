import { createFileRoute } from "@tanstack/react-router";
import { ExpiryAlerts } from "@/components/pages/Customer";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/customer/alerts")({
  head: () => seo("Expiry Alerts", "Products close to their best-before date."),
  component: Page,
});

function Page() {
  return <Guard roles={["CUSTOMER"]}><ExpiryAlerts /></Guard>;
}
