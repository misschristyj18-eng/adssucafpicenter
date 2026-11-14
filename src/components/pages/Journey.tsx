import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useProducts } from "@/lib/hooks";
import Icon from "@/components/app/Icon";
import JourneyTimeline from "@/components/app/JourneyTimeline";
import { Page, ProductImg, StatusTag, Empty, Loading } from "@/components/app/ui";

// Public: see how local resources become each product
export default function Journey() {
  const { data: products, isLoading } = useProducts();
  const [sel, setSel] = useState<number | null>(null);
  useEffect(() => { if (products && sel === null) setSel(products.find((p) => p.steps.length)?.id || products[0]?.id || null); }, [products, sel]);
  const p = products?.find((x) => x.id === sel);
  return (
    <Page back icon="journey" title="Resource-to-Product Journey" subtitle="Follow each product from local resource to finished pack.">
      {isLoading ? <Loading /> : !products?.length ? <Empty text="No products yet." /> : (
        <>
          <div className="flex flex-wrap gap-2">
            {products.map((x) => <button key={x.id} onClick={() => setSel(x.id)} className={x.id === sel ? "pill-active" : "pill"}>{x.name}</button>)}
          </div>
          {p && (
            <div className="grid gap-4 md:grid-cols-3">
              <div className="card space-y-3">
                <ProductImg src={p.imageUrl} alt={p.name} className="h-48 w-full rounded-xl border border-border" />
                <h2 className="text-base font-semibold text-forest">{p.name}</h2><StatusTag status={p.status} />
                {p.sourceMaterial && <p className="flex items-start gap-2 text-sm text-success"><Icon name="leaf" circle size={26} /><span><b>Local source:</b> {p.sourceMaterial}<br />{p.sourceLocation}</span></p>}
                <Link to="/shop" search={{ product: p.id }} className="btn-gold w-full">View in shop</Link>
              </div>
              <div className="card md:col-span-2"><h3 className="mb-3 text-sm font-semibold text-forest">Journey steps</h3><JourneyTimeline steps={p.steps} /></div>
            </div>
          )}
        </>
      )}
    </Page>
  );
}
