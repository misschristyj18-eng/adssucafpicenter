import { createFileRoute } from "@tanstack/react-router";
import { OrderSuccess } from "@/components/pages/Checkout";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/customer/success/$code")({
  head: () => seo("Order Placed", "Your pickup code and payment details."),
  component: Page,
});

function Page() {
  const { code } = Route.useParams();
  return <Guard roles={["CUSTOMER"]}><OrderSuccess code={code} /></Guard>;
}
