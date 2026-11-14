import { createFileRoute } from "@tanstack/react-router";
import { VerifyPickup } from "@/components/pages/Staff";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/staff/pickup")({
  head: () => seo("Verify Pickup", "Check pickup codes and release orders."),
  component: Page,
});

function Page() {
  return <Guard roles={["STAFF"]}><VerifyPickup /></Guard>;
}
