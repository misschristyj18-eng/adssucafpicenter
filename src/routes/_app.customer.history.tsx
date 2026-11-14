import { createFileRoute } from "@tanstack/react-router";
import { OrderHistory } from "@/components/pages/Customer";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/customer/history")({
  head: () => seo("Order History", "Your completed orders and product reviews."),
  component: Page,
});

function Page() {
  return <Guard roles={["CUSTOMER"]}><OrderHistory /></Guard>;
}
