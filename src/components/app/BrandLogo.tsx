import logo from "@/assets/logo.png.asset.json";
import { cn } from "@/lib/utils";

// The official circular logo. Sits on a white disc so it stays visible on the green bars.
const SIZES = { sm: "h-9 sm:h-10 md:h-12", lg: "h-20", xl: "h-28 md:h-32" };
export default function BrandLogo({ size = "sm", className = "" }: { size?: keyof typeof SIZES; className?: string }) {
  return <img src={logo.url} alt="ADSSU CAFPI logo" className={cn(SIZES[size], "w-auto shrink-0 rounded-full bg-card object-contain p-0.5 shadow-sm", className)} />;
}
