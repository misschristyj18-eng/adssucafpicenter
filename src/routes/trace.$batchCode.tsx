import { createFileRoute } from "@tanstack/react-router";
import Trace from "@/components/pages/Trace";
import { AdaptiveLayout } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/trace/$batchCode")({
  head: ({ params }) => seo(`Batch ${params.batchCode}`, `Traceability and freshness details for CAFPI batch ${params.batchCode}.`),
  component: Page,
});

function Page() {
  const { batchCode } = Route.useParams();
  return <AdaptiveLayout><Trace code={batchCode} /></AdaptiveLayout>;
}
