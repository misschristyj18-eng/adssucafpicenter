import { createFileRoute } from "@tanstack/react-router";
import { InquiryDesk } from "@/components/pages/Staff";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/staff/inquiries")({
  head: () => seo("Inquiry Desk", "MSME inquiries and bulk quote requests."),
  component: Page,
});

function Page() {
  return <Guard roles={["STAFF"]}><InquiryDesk /></Guard>;
}
