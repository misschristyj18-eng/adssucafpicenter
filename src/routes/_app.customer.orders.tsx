import { createFileRoute } from "@tanstack/react-router";
import { MyOrders } from "@/components/pages/Customer";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/customer/orders")({
  head: () => seo("My Orders", "Track your active orders and pickup codes."),
  component: Page,
});

function Page() {
  return <Guard roles={["CUSTOMER"]}><MyOrders /></Guard>;
}
