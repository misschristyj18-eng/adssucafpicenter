import { createFileRoute } from "@tanstack/react-router";
import Home from "@/components/pages/Home";
import { PublicLayout, VisitorOnly } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => seo("From local farms to your table", "Shop locally sourced CAFPI snacks and food products from Agusan del Sur State University, with every batch traceable to local farmers."),
  component: Page,
});

function Page() {
  return <VisitorOnly><PublicLayout><Home /></PublicLayout></VisitorOnly>;
}
