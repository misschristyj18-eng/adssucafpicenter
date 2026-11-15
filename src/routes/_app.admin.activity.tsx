import { createFileRoute } from "@tanstack/react-router";
import { ActivityLog } from "@/components/pages/Admin";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/admin/activity")({
  head: () => seo("Activity Logs", "Recent actions in the system: who did what, and when."),
  component: Page,
});

function Page() {
  return <Guard roles={[]}><ActivityLog /></Guard>;
}
