import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getReviews } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";
import Icon from "./Icon";
import JourneyTimeline from "./JourneyTimeline";
import FreshnessCountdown from "./FreshnessCountdown";
import { avgRating, canBuy } from "./ProductCard";
import { ProductImg, peso, Stars, StatusTag, Modal } from "./ui";

function Reviews({ product }: { product: Product }) {
  const { user } = useAuth();
  const { data: list = [] } = useQuery({ queryKey: ["reviews", product.id], queryFn: () => getReviews(product.id) });
  return (
    <div className="space-y-2">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-forest"><Icon name="star" circle size={26} />Reviews ({list.length})</h3>
      {list.map((r) => <div key={r.id} className="rounded-lg bg-muted p-2 text-xs"><div className="flex items-center justify-between"><b>{r.reviewerName}</b><Stars value={r.rating} size={12} /></div><p className="text-muted-foreground">{r.comment}</p></div>)}
      {user?.role === "CUSTOMER" && <p className="rounded-lg bg-muted p-2 text-xs text-muted-foreground">Bought this product? Leave your review from <Link className="text-forest underline" to="/customer/history">Order History</Link> once your order is completed.</p>}
    </div>
  );
}

export type ShopMode = "guest" | "customer" | "msme" | "other";

// mode decides which main button is shown
export default function ProductModal({ product, all, mode, onClose, onOpen, onAdd, onLogin }: {
  product: Product; all: Product[]; mode: ShopMode; onClose: () => void; onOpen: (p: Product) => void; onAdd: (p: Product) => void; onLogin: () => void;
}) {
  const batch = product.batches?.[0];
  const images = [product.imageUrl, ...(product.gallery || [])].filter(Boolean) as string[];
  const [img, setImg] = useState(0);
  useEffect(() => setImg(0), [product.id]);
  const related = [...all.filter((p) => p.id !== product.id && p.category === product.category), ...all.filter((p) => p.id !== product.id && p.category !== product.category)].slice(0, 3);

  let action = null;
  if (mode === "msme") action = <Link to="/msme/bulk" search={{ product: product.id }} className="btn-gold w-full">Request bulk quote</Link>;
  else if (mode === "guest" && !canBuy(product)) action = <button className="btn-green w-full" onClick={onLogin}>Log in to pre-order</button>;
  else if (mode === "guest" || (mode === "customer" && canBuy(product))) action = <button className="btn-gold w-full" onClick={() => onAdd(product)}>Add to Cart</button>;
  else if (mode === "customer") action = <Link to="/customer/preorder" search={{ product: product.id }} className="btn-green w-full">Pre-Order (next batch)</Link>;

  return (
    <Modal title={product.name} onClose={onClose} wide>
      <div className="mb-3 flex flex-wrap items-center gap-2"><StatusTag status={product.status} /><Stars value={avgRating(product.reviews)} /><span className="text-xs text-muted-foreground">{product.popularity} packs ordered</span></div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <ProductImg src={images[img] ?? null} alt={product.name} className="h-56 w-full rounded-xl" />
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {images.map((src, i) => <button key={src} onClick={() => setImg(i)} className={cn("shrink-0 overflow-hidden rounded-lg border-2", i === img ? "border-gold" : "border-transparent")} aria-label={`Photo ${i + 1}`}><ProductImg src={src} alt="" className="h-14 w-14" /></button>)}
            </div>
          )}
          <p className="text-sm text-muted-foreground">{product.description}</p>
          {product.sourceMaterial && (
            <div className="flex items-start gap-2 rounded-lg bg-success-soft p-2 text-xs text-success"><Icon name="leaf" circle size={26} /><p><b>Local source:</b> {product.sourceMaterial}<br />{product.sourceLocation}</p></div>
          )}
          <p className="text-lg font-semibold">{peso(product.price)} <span className="text-xs font-normal text-muted-foreground">· {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}</span></p>
          {action}
          {batch && <><p className="text-xs font-medium text-muted-foreground">Latest batch {batch.batchCode}</p><FreshnessCountdown expDate={batch.expDate} mfgDate={batch.mfgDate} /><Link className="text-xs text-forest underline" to="/trace/$batchCode" params={{ batchCode: batch.batchCode }}>Open traceability page</Link></>}
        </div>
        <div className="space-y-5">
          <div><h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-forest"><Icon name="leaf" circle size={26} />Resource-to-Product Journey</h3><JourneyTimeline steps={product.steps} /></div>
          <Reviews product={product} />
        </div>
      </div>
      {related.length > 0 && (
        <div className="mt-5 border-t border-border pt-4">
          <h3 className="mb-2 text-sm font-semibold text-forest">Related products</h3>
          <div className="grid grid-cols-3 gap-2">
            {related.map((p) => <button key={p.id} onClick={() => onOpen(p)} className="overflow-hidden rounded-lg border border-border text-left transition hover:border-gold"><ProductImg src={p.imageUrl} alt={p.name} className="h-20 w-full" /><p className="truncate p-1.5 text-xs font-medium">{p.name}</p></button>)}
          </div>
        </div>
      )}
    </Modal>
  );
}
