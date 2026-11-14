import { cn } from "@/lib/utils";
import BrandLogo from "./BrandLogo";

// Shown on first load; the root layout hides it after exactly 2.5 seconds, then it fades out.
export default function SplashScreen({ leaving }: { leaving: boolean }) {
  return (
    <div className={cn("fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6 bg-forest px-6 text-on-brand transition-opacity duration-500", leaving ? "pointer-events-none opacity-0" : "opacity-100")} role="status" aria-live="polite" aria-label="Loading ADSSU CAFPI">
      <div className="relative flex items-center justify-center">
        <span className="absolute h-40 w-40 animate-ping rounded-full bg-on-brand/10" />
        <BrandLogo size="xl" className="relative animate-pulse" />
      </div>
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-wide text-on-brand md:text-5xl">ADSSU CAFPI</h1>
        <p className="mt-2 text-base font-medium text-gold md:text-lg">From Local Farms to Your Table</p>
      </div>
      <span className="h-9 w-9 animate-spin rounded-full border-4 border-on-brand/20 border-t-gold" aria-hidden="true" />
    </div>
  );
}
