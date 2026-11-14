import { cn } from "@/lib/utils";
import BrandLogo from "./BrandLogo";

// Shown on first load (2.5 seconds), then fades out.
export default function SplashScreen({ leaving }: { leaving: boolean }) {
  return (
    <div className={cn("fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6 bg-forest text-on-brand transition-opacity duration-500", leaving ? "pointer-events-none opacity-0" : "opacity-100")} role="status" aria-live="polite">
      <div className="relative flex items-center justify-center">
        <span className="absolute h-40 w-40 animate-ping rounded-full bg-on-brand/10" />
        <BrandLogo size="xl" className="relative animate-pulse" />
      </div>
      <div className="text-center">
        <p className="text-lg font-semibold">Loading ADSSU CAFPI...</p>
        <p className="mt-1 text-xs text-on-brand/70">Business Center Product Showcase and Ordering System</p>
      </div>
      <span className="h-8 w-8 animate-spin rounded-full border-4 border-on-brand/20 border-t-gold" aria-hidden="true" />
    </div>
  );
}
