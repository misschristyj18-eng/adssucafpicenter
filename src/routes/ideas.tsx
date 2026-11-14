import { createFileRoute } from "@tanstack/react-router";
import Ideas from "@/components/pages/Ideas";
import { AdaptiveLayout } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/ideas")({
  head: () => seo("Idea Wall", "Suggest new CAFPI products and vote for community favorites."),
  component: Page,
});

function Page() {
  return <AdaptiveLayout><Ideas /></AdaptiveLayout>;
}
