import { createFileRoute } from "@tanstack/react-router";
import Notifications from "@/components/pages/Notifications";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/notifications")({
  head: () => seo("Notifications", "Your order updates, stock and expiry alerts, and new inquiries."),
  component: Page,
});

function Page() {
  return <Guard roles={["CUSTOMER", "MSME", "STAFF", "PROD_STAFF"]}><Notifications /></Guard>;
}
