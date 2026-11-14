import { createFileRoute } from "@tanstack/react-router";
import { ManageUsers } from "@/components/pages/Admin";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/admin/users")({
  head: () => seo("User Management", "Create staff accounts, change roles or remove users."),
  component: Page,
});

function Page() {
  return <Guard roles={[]}><ManageUsers /></Guard>;
}
