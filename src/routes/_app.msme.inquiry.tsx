import { createFileRoute } from "@tanstack/react-router";
import { SubmitInquiry } from "@/components/pages/Msme";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/msme/inquiry")({
  head: () => seo("Submit Inquiry", "Ask the Business Center or CAFPI about partnerships and requests."),
  component: Page,
});

function Page() {
  return <Guard roles={["MSME"]}><SubmitInquiry /></Guard>;
}
