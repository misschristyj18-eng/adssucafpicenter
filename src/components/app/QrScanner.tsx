import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera } from "lucide-react";
import { Modal } from "@/components/app/ui";
import { batchCodeFromScan } from "@/lib/rules";

export const CAMERA_ERROR = "Camera access denied or unavailable. Please type the batch code manually.";
const READER_ID = "cafpi-qr-reader";

// Camera QR scanner in a pop-up. The scanning library touches the browser, so it is loaded only after the pop-up opens.
export default function QrScanner({ onScan, onClose, onError }: { onScan: (code: string) => void; onClose: () => void; onError: (msg: string) => void }) {
  const [starting, setStarting] = useState(true);
  const [hint, setHint] = useState("");
  const done = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let scanner: import("html5-qrcode").Html5Qrcode | null = null;
    let running = false;
    const stop = async () => {
      if (!scanner || !running) return;
      running = false;
      try { await scanner.stop(); scanner.clear(); } catch { /* already stopped */ }
    };

    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) { onError(CAMERA_ERROR); return; }
      const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import("html5-qrcode");
      if (cancelled) return;
      scanner = new Html5Qrcode(READER_ID, { formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE], verbose: false });
      try {
        await scanner.start(
          { facingMode: "environment" }, // back camera on phones; laptops fall back to their only camera
          { fps: 10 }, // scan the whole camera view so a label held anywhere is read
          async (text) => {
            if (done.current) return;
            const code = batchCodeFromScan(text);
            if (!code) { setHint("That QR code is not a CAFPI batch label. Try another one."); return; }
            done.current = true;
            await stop();
            onScan(code);
          },
          () => {},
        );
        running = true;
        if (cancelled) await stop();
        else setStarting(false);
      } catch {
        if (!cancelled) onError(CAMERA_ERROR);
      }
    })().catch(() => { if (!cancelled) onError(CAMERA_ERROR); });

    return () => { cancelled = true; void stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Portal to <body>: the page wrapper animates, which would trap a fixed pop-up inside it.
  return createPortal(
    <Modal title={<span className="inline-flex items-center gap-2"><Camera size={20} />Scan QR code</span>} onClose={onClose}>
      <p className="mb-3 text-sm text-muted-foreground">Point your camera at the QR code on the package.</p>
      <div className="relative mx-auto min-h-56 w-full max-w-sm overflow-hidden rounded-xl bg-secondary">
        <div id={READER_ID} className="w-full [&_video]:block [&_video]:w-full!" />
        {starting && <p className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-muted-foreground">Starting camera...</p>}
      </div>
      {hint && <p className="mt-3 text-center text-sm text-warning" role="status">{hint}</p>}
      <button type="button" className="btn-ghost mt-4 w-full" onClick={onClose}>Cancel and type the code</button>
    </Modal>,
    document.body,
  );
}
