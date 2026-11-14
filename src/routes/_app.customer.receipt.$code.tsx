import { createFileRoute } from "@tanstack/react-router";
import { Receipt } from "@/components/pages/Customer";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/customer/receipt/$code")({
  head: () => seo("Order Receipt", "Printable receipt for your ADSSU CAFPI order."),
  component: Page,
});

function Page() {
  const { code } = Route.useParams();
  return <Guard roles={["CUSTOMER"]}><Receipt code={code} /></Guard>;
}
