import { Facebook, MapPin, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Official CAFPI / ADSSU pages and map locations. Always open in a new tab.
export const OFFICIAL_LINKS: { label: string; href: string; icon: LucideIcon }[] = [
  { label: "CAFPI on Facebook", href: "https://www.facebook.com/ADSSUCAFPI", icon: Facebook },
  { label: "ADSSU on Facebook", href: "https://www.facebook.com/ADSSUarise", icon: Facebook },
  { label: "ADSSU School Location", href: "https://maps.app.goo.gl/HqZNjC4Fb7hdoKVx5", icon: MapPin },
  { label: "Business Center Hub Location", href: "https://maps.app.goo.gl/6eaWGwdgERJ4XJA96", icon: MapPin },
];

// variant "footer" = light text on green; "card" = buttons on the white page
export default function OfficialLinks({ variant = "footer", className = "" }: { variant?: "footer" | "card"; className?: string }) {
  return (
    <ul className={cn(variant === "card" ? "grid gap-2 sm:grid-cols-2" : "space-y-1", className)}>
      {OFFICIAL_LINKS.map(({ label, href, icon: I }) => (
        <li key={href}>
          <a href={href} target="_blank" rel="noopener noreferrer"
            className={cn("flex items-center gap-2 transition", variant === "card"
              ? "rounded-xl border border-border bg-card px-3 py-2.5 text-sm font-medium text-forest hover:border-forest hover:bg-secondary"
              : "hover:text-gold")}>
            <span className={cn("inline-flex shrink-0 items-center justify-center rounded-full", variant === "card" ? "h-8 w-8 bg-forest text-on-brand" : "")}>
              <I size={variant === "card" ? 16 : 14} aria-hidden="true" />
            </span>
            {label}
          </a>
        </li>
      ))}
    </ul>
  );
}
