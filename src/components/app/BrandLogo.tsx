import logo from "@/assets/cafpi-logo.png.asset.json";
import { cn } from "@/lib/utils";

// The official CAFPI logo. The image already has its own white disc and circular border,
// so it is shown raw (no background, ring or shadow wrapper) to avoid a "double circle".
const SIZES = {
  sm: "h-10 md:h-12 w-auto",
  footer: "w-16 h-16",
  receipt: "w-12 h-12",
  auth: "w-28 h-28 md:w-32 md:h-32 mx-auto",
  xl: "w-40 h-40 md:w-48 md:h-48 mx-auto",
};
export default function BrandLogo({ size = "sm", className = "" }: { size?: keyof typeof SIZES; className?: string }) {
  return <img src={logo.url} alt="CAFPI – Center of Agri-Food Processing and Innovation logo" width={512} height={512} className={cn(SIZES[size], "aspect-square shrink-0 object-contain rounded-full", className)} />;
}
