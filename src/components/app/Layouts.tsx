import { useState, type ReactNode } from "react";
import { Navigate, useLocation } from "@tanstack/react-router";
import { homePath, useAuth } from "@/lib/auth";
import { canAccess } from "@/lib/rules";
import type { Role } from "@/lib/types";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import Footer from "./Footer";

// Dashboard layout: sidebar + top bar + minimal footer. The main area never scrolls sideways.
export function AppLayout({ children }: { children: ReactNode }) {
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  return (
    <div className="flex min-h-screen w-full">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar onMenu={() => setOpen(true)} />
        <main className="mx-auto w-full max-w-7xl flex-1 overflow-x-hidden px-4 py-4 md:px-8 md:py-8"><div key={loc.pathname}>{children}</div></main>
        <Footer minimal={!!user} />
      </div>
    </div>
  );
}

// Top-navbar layout for the landing page and shop (no sidebar)
export function PublicLayout({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return (
    <div className="flex min-h-screen w-full flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 overflow-x-hidden px-4 py-4 md:px-8 md:py-8">{children}</main>
      <Footer minimal={!!user} />
    </div>
  );
}

// Pages for everyone (Trace, Impact, Journey, Idea Wall): sidebar when logged in, top navbar for visitors
export function AdaptiveLayout({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return user ? <AppLayout>{children}</AppLayout> : <PublicLayout>{children}</PublicLayout>;
}

const Spinner = () => (
  <div className="flex min-h-[40vh] items-center justify-center" role="status" aria-label="Loading">
    <span className="h-8 w-8 animate-spin rounded-full border-4 border-forest/20 border-t-forest" />
  </div>
);

// Protected page: not logged in -> /login. Wrong role -> that user's own dashboard. ADMIN may open everything.
export function Guard({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (!canAccess(user.role, roles)) return <Navigate to={homePath(user.role) as "/"} replace />;
  return <>{children}</>;
}

// Visitors only (Home, Login, Register): logged-in users go straight to their dashboard
export function VisitorOnly({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (!loading && user) return <Navigate to={homePath(user.role) as "/"} replace />;
  return <>{children}</>;
}
