import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import hero from "@/assets/hero-business-center.jpg.asset.json";
import BrandLogo from "./BrandLogo";
import Icon from "./Icon";

// Standalone page frame for Login and Register: centered card over the faded Business Center photo
export default function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-forest px-4 py-8">
      <div className="absolute inset-0 scale-105 bg-cover bg-center opacity-40 blur-[2px]" style={{ backgroundImage: `url(${hero.url})` }} />
      <div className="absolute inset-0 bg-gradient-to-b from-forest/75 to-forest/95" />
      <div className="relative w-full max-w-md rounded-2xl bg-card p-6 shadow-2xl md:p-8">
        <div className="mb-5 flex flex-col items-center text-center">
          <BrandLogo size="auth" className="shadow-md ring-2 ring-gold/60" />
          <h1 className="mt-4 text-2xl font-semibold text-foreground">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        {children}
        <Link to="/" className="mt-5 flex items-center justify-center gap-1 text-sm text-muted-foreground hover:text-forest"><Icon name="back" size={14} />Back to home</Link>
      </div>
    </div>
  );
}
