import { createFileRoute } from "@tanstack/react-router";
import Journey from "@/components/pages/Journey";
import { AdaptiveLayout } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/journey")({
  head: () => seo("Resource-to-Product Journey", "Follow each CAFPI product from local resource to finished pack."),
  component: Page,
});

function Page() {
  return <AdaptiveLayout><Journey /></AdaptiveLayout>;
}
