import { createFileRoute } from "@tanstack/react-router";
import Messages from "@/components/pages/Messages";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/messages")({
  head: () => seo("Messages", "Internal chat for Business Center staff, CAFPI production and MSME partners."),
  component: Page,
});

function Page() {
  return <Guard roles={["STAFF", "PROD_STAFF", "MSME"]}><Messages /></Guard>;
}
