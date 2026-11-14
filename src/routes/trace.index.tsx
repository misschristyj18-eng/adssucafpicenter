import { createFileRoute } from "@tanstack/react-router";
import Trace from "@/components/pages/Trace";
import { AdaptiveLayout } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/trace/")({
  head: () => seo("Trace a Batch", "Enter a batch code or scan the QR label to see where your CAFPI product came from and how fresh it is."),
  component: Page,
});

function Page() {
  return <AdaptiveLayout><Trace /></AdaptiveLayout>;
}
