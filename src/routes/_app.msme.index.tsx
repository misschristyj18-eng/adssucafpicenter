import { createFileRoute } from "@tanstack/react-router";
import { MSMEDashboard } from "@/components/pages/Msme";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/msme/")({
  validateSearch: (s: Record<string, unknown>): { status?: string | undefined } => ({ status: typeof s["status"] === "string" ? s["status"] : undefined }),
  head: () => seo("My Inquiries", "Status of your inquiries and bulk order requests."),
  component: Page,
});

function Page() {
  return <Guard roles={["MSME"]}><MSMEDashboard /></Guard>;
}
