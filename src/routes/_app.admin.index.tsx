import { createFileRoute } from "@tanstack/react-router";
import { AdminDashboard } from "@/components/pages/Admin";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/admin/")({
  head: () => seo("Administrator Dashboard", "System overview, users and activity history."),
  component: Page,
});

function Page() {
  return <Guard roles={[]}><AdminDashboard /></Guard>;
}
