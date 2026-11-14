import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";

// Heart toggle to save a product to the wishlist
export default function WishlistHeart({ saved, onToggle, name, className = "" }: { saved: boolean; onToggle: () => void; name: string; className?: string }) {
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); onToggle(); }} aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`} title={saved ? "Saved to wishlist" : "Save to wishlist"}
      className={cn("inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-card shadow-sm transition hover:scale-105", saved ? "text-destructive" : "text-muted-foreground hover:text-destructive", className)}>
      <Heart size={18} strokeWidth={2} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
    </button>
  );
}
