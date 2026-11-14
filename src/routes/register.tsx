import { createFileRoute } from "@tanstack/react-router";
import Register from "@/components/pages/Register";
import { VisitorOnly } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/register")({
  validateSearch: (s: Record<string, unknown>): { from?: string | undefined } => ({ from: typeof s["from"] === "string" ? s["from"] : undefined }),
  head: () => seo("Create an Account", "Register as a customer or MSME partner of the ADSSU CAFPI Business Center."),
  component: Page,
});

function Page() {
  return <VisitorOnly><Register /></VisitorOnly>;
}
