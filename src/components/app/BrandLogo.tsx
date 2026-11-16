import logo from "@/assets/cafpi-logo.png.asset.json";
import { cn } from "@/lib/utils";

// The official CAFPI circular logo. Sits on a white disc so it stays visible on the green bars.
const SIZES = { sm: "h-10 md:h-12 w-auto", auth: "h-24 w-24", lg: "h-20 w-auto", xl: "h-28 md:h-32 w-auto" };
export default function BrandLogo({ size = "sm", className = "" }: { size?: keyof typeof SIZES; className?: string }) {
  return <img src={logo.url} alt="CAFPI – Center of Agri-Food Processing and Innovation logo" width={512} height={512} className={cn(SIZES[size], "aspect-square shrink-0 rounded-full bg-card object-contain shadow-sm", className)} />;
}
