import { createFileRoute } from "@tanstack/react-router";
import Impact from "@/components/pages/Impact";
import { AdaptiveLayout } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/impact")({
  head: () => seo("Impact Dashboard", "How CAFPI turns local agricultural resources into market-ready food products."),
  component: Page,
});

function Page() {
  return <AdaptiveLayout><Impact /></AdaptiveLayout>;
}
