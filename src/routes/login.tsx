import { createFileRoute } from "@tanstack/react-router";
import Login from "@/components/pages/Login";
import { VisitorOnly } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>): { from?: string | undefined } => ({ from: typeof s["from"] === "string" ? s["from"] : undefined }),
  head: () => seo("Sign In", "Sign in to the ADSSU CAFPI Business Center ordering system."),
  component: Page,
});

function Page() {
  return <VisitorOnly><Login /></VisitorOnly>;
}
