import { createFileRoute } from "@tanstack/react-router";
import { StaffDashboard } from "@/components/pages/Staff";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/staff/")({
  head: () => seo("Business Center Dashboard", "Live sales, inventory and order activity."),
  component: Page,
});

function Page() {
  return <Guard roles={["STAFF"]}><StaffDashboard /></Guard>;
}
