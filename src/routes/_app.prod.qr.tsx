import { createFileRoute } from "@tanstack/react-router";
import { QRGenerator } from "@/components/pages/Prod";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/prod/qr")({
  head: () => seo("Batches & QR Labels", "Create batches and print their QR labels."),
  component: Page,
});

function Page() {
  return <Guard roles={["PROD_STAFF"]}><QRGenerator /></Guard>;
}
