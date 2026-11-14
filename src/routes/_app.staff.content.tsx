import { createFileRoute } from "@tanstack/react-router";
import SiteContent from "@/components/pages/SiteContent";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/staff/content")({
  head: () => seo("Site Content", "Edit homepage contact details, about text and announcements."),
  component: Page,
});

function Page() {
  return <Guard roles={["STAFF"]}><SiteContent /></Guard>;
}
