import { createFileRoute } from "@tanstack/react-router";
import { ExpiryAlertSettings } from "@/components/pages/Prod";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/prod/alerts")({
  head: () => seo("Expiry Alert Settings", "Choose how early to warn about expiring batches."),
  component: Page,
});

function Page() {
  return <Guard roles={["PROD_STAFF"]}><ExpiryAlertSettings /></Guard>;
}
