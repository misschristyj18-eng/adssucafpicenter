import { createFileRoute } from "@tanstack/react-router";
import ManageVouchers from "@/components/pages/Vouchers";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/staff/vouchers")({
  head: () => seo("Manage Vouchers", "Create promo codes and turn them on or off."),
  component: Page,
});

function Page() {
  return <Guard roles={["STAFF"]}><ManageVouchers /></Guard>;
}
