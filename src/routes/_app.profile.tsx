import { createFileRoute } from "@tanstack/react-router";
import Profile from "@/components/pages/Profile";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/profile")({
  head: () => seo("My Profile", "Update your contact details and password."),
  component: Page,
});

function Page() {
  return <Guard roles={["CUSTOMER", "MSME", "STAFF", "PROD_STAFF"]}><Profile /></Guard>;
}
