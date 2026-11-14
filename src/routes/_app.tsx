import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppLayout } from "@/components/app/Layouts";

// Dashboard pages share the sidebar layout. Each page checks the user's role itself.
export const Route = createFileRoute("/_app")({
  component: () => <AppLayout><Outlet /></AppLayout>,
});
