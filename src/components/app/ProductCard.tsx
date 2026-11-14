import type { Product } from "@/lib/types";
import { ProductImg, peso, StatusTag } from "./ui";
import { cn } from "@/lib/utils";
import WishlistHeart from "./WishlistHeart";

export const avgRating = (reviews: { rating: number }[] = []) => (reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0);
export const canBuy = (p: Product) => p.status === "MARKET_READY" && p.stock > 0;

// Uniform product card. Pass `onAction` + `actionLabel` to show the main button.
export type Wish = { saved: boolean; toggle: () => void };
export default function ProductCard({ product: p, onView, onAction, actionLabel = "Add to Cart", secondaryLabel = "View / Pre-Order", wish }: {
  product: Product; onView: (p: Product) => void; onAction?: ((p: Product) => void) | undefined; actionLabel?: string | undefined; secondaryLabel?: string | undefined;
  wish?: Wish | undefined;
}) {
  return (
    <article className="lift flex h-full flex-col overflow-hidden rounded-xl bg-card shadow-sm ring-1 ring-border">
      <div className="relative shrink-0">
        <button type="button" onClick={() => onView(p)} className="block w-full" aria-label={`View ${p.name}`}>
          <ProductImg src={p.imageUrl} alt={p.name} className="h-48 w-full rounded-t-xl border-b border-border" />
        </button>
        {wish && <WishlistHeart saved={wish.saved} onToggle={wish.toggle} name={p.name} className="absolute right-2 top-2" />}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <StatusTag status={p.status} />
        <span className="text-xs text-muted-foreground">{p.category}</span>
        <button type="button" onClick={() => onView(p)} className="line-clamp-2 min-h-[2.75rem] text-left text-base font-medium leading-snug text-foreground hover:text-forest">{p.name}</button>
        <p className="line-clamp-2 min-h-[2.5rem] text-sm text-muted-foreground">{p.description}</p>
        <div className="mt-auto flex items-center justify-between gap-2">
          <p className="text-lg font-semibold text-forest">{peso(p.price)}</p>
          <p className={cn("text-xs", p.stock > 0 ? "text-muted-foreground" : "text-destructive")}>{p.stock > 0 ? `${p.stock} left` : "Sold out"}</p>
        </div>
        {onAction && (canBuy(p) || actionLabel !== "Add to Cart")
          ? <button type="button" className="btn-gold w-full" onClick={() => onAction(p)}>{actionLabel}</button>
          : <button type="button" className="btn-ghost w-full" onClick={() => onView(p)}>{secondaryLabel}</button>}
      </div>
    </article>
  );
}
