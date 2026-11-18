import { useEffect, useState } from "react";
import { fmtDate } from "@/lib/format";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getBatchByCode } from "@/lib/api";
import { useProducts } from "@/lib/hooks";
import JourneyTimeline from "@/components/app/JourneyTimeline";
import FreshnessCountdown from "@/components/app/FreshnessCountdown";
import { Page, ProductImg, Msg, Banner, Loading, peso } from "@/components/app/ui";
import Icon from "@/components/app/Icon";
import { Camera } from "lucide-react";
import QrScanner from "@/components/app/QrScanner";

// Public page: the QR code on the package opens /trace/CODE
export default function Trace({ code }: { code?: string }) {
  const nav = useNavigate();
  const [input, setInput] = useState(code || "");
  const [scanning, setScanning] = useState(false);
  const [camError, setCamError] = useState("");
  useEffect(() => setInput(code || ""), [code]);
  const trace = (value: string) => { const v = value.trim(); if (v) { setCamError(""); nav({ to: "/trace/$batchCode", params: { batchCode: v } }); } };
  const onScan = (scanned: string) => { setScanning(false); setInput(scanned); trace(scanned); };
  const onCamError = (msg: string) => { setScanning(false); setCamError(msg); };
  const { data: products = [] } = useProducts();
  const recs = [...products].filter((p) => p.status === "MARKET_READY").sort((a, b) => b.popularity - a.popularity).slice(0, 3);
  const { data: batch, error, isLoading } = useQuery({ queryKey: ["batch", code], queryFn: () => getBatchByCode(code!), enabled: !!code, retry: false });

  return (
    <Page back icon="qr" title="Trace a Batch" subtitle="Scan the QR code on the package with your camera, or type the batch code below.">
      <Banner><Icon name="qr" size={18} className="shrink-0" /><span>Scan to see how your food was made.</span></Banner>
      <form className="card flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); trace(input); }}>
        <div className="flex min-w-0 flex-1 gap-2">
          <input className="input min-w-0" placeholder="e.g. CCM-DEMO-001" value={input} onChange={(e) => setInput(e.target.value)} aria-label="Batch code" maxLength={40} />
          <button className="btn-gold shrink-0">Trace</button>
        </div>
        <button type="button" className="btn-green shrink-0 py-2.5 sm:py-2" onClick={() => { setCamError(""); setScanning(true); }}><Camera size={18} />Scan QR</button>
      </form>
      <Msg text={camError} error />
      {scanning && <QrScanner onScan={onScan} onClose={() => setScanning(false)} onError={onCamError} />}
      <Msg text={error ? (error as Error).message : ""} error />
      {!!code && isLoading && <Loading text="Looking up this batch..." />}
      {batch?.product && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="card space-y-3">
            <div className="flex gap-3">
              <ProductImg src={batch.product.imageUrl} alt={batch.product.name} className="h-24 w-24 shrink-0 rounded-lg border border-border p-1" />
              <div>
                <h2 className="text-base font-semibold text-forest">{batch.product.name}</h2>
                <p className="text-xs text-muted-foreground">Batch code: <b>{batch.batchCode}</b></p>
                <p className="text-xs text-muted-foreground">Manufactured: {fmtDate(batch.mfgDate)}</p>
                {batch.isSpoiled && <p className="mt-1 rounded bg-danger-soft px-2 py-1 text-xs font-medium text-danger">This batch was removed from sale on {fmtDate(batch.spoiledAt)}. Please do not consume it.</p>}
                <p className="text-xs text-muted-foreground">Producer: ADSSU – CAFPI</p>
              </div>
            </div>
            <FreshnessCountdown expDate={batch.expDate} mfgDate={batch.mfgDate} />
          </div>
          <div className="card">
            <h3 className="mb-3 text-sm font-semibold text-forest">From Local Resource to Product</h3>
            <JourneyTimeline steps={batch.product.steps} />
          </div>
        </div>
      )}
      {recs.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="text-lg font-semibold text-forest">Recommendations</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 md:gap-6">
            {recs.map((p) => (
              <Link key={p.id} to="/shop" search={{ product: p.id }} className="card lift overflow-hidden p-0!">
                <ProductImg src={p.imageUrl} alt={p.name} className="h-48 w-full border-b border-border" />
                <div className="space-y-1 p-4"><p className="text-base font-medium leading-snug">{p.name}</p><p className="text-lg font-semibold text-forest">{peso(p.price)}</p></div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </Page>
  );
}
