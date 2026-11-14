import { createFileRoute } from "@tanstack/react-router";
import Checkout from "@/components/pages/Checkout";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/customer/checkout")({
  head: () => seo("Checkout", "Place your order for pickup at the Business Center."),
  component: Page,
});

function Page() {
  return <Guard roles={["CUSTOMER"]}><Checkout /></Guard>;
}
