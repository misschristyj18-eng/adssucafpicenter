import { useState } from "react";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { errMsg, updateInquiryStatus } from "@/lib/api";
import type { Inquiry, InquiryStatus } from "@/lib/types";
import { Modal, Badge, Msg } from "./ui";

const STATUSES: InquiryStatus[] = ["PENDING", "REVIEWED", "REPLIED"];

// Full details of an inquiry or bulk quote request. Staff can change its status; MSME sees it read-only.
export default function InquiryDetailModal({ inquiry: i, canEdit, onClose, onChanged }: { inquiry: Inquiry; canEdit?: boolean; onClose: () => void; onChanged?: () => void }) {
  const [msg, setMsg] = useState({ text: "", error: false });
  const setStatus = async (status: InquiryStatus) => {
    try { await updateInquiryStatus(i.id, status); setMsg({ text: "Status updated", error: false }); onChanged?.(); } catch (x) { setMsg({ text: errMsg(x), error: true }); }
  };
  return (
    <Modal title={i.type === "BULK_ORDER" ? "Bulk order request" : "Inquiry"} onClose={onClose}>
      <div className="space-y-4">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div><dt className="text-xs text-muted-foreground">Business</dt><dd className="font-medium">{i.msmeName}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Sent</dt><dd>{fmtDateTime(i.createdAt)}</dd></div>
          <div className="col-span-2"><dt className="text-xs text-muted-foreground">Contact</dt><dd><a className="text-forest underline" href={`mailto:${i.email}`}>{i.email}</a></dd></div>
          {i.type === "BULK_ORDER" && <>
            <div><dt className="text-xs text-muted-foreground">Product</dt><dd>{i.productName}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Quantity</dt><dd>{i.quantity} packs</dd></div>
            {i.neededBy && <div className="col-span-2"><dt className="text-xs text-muted-foreground">Needed by</dt><dd>{fmtDate(i.neededBy)}</dd></div>}
          </>}
        </dl>
        <div><p className="mb-1 text-xs text-muted-foreground">Message</p><p className="whitespace-pre-wrap rounded-xl bg-muted p-3 text-sm">{i.message}</p></div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium">Status</span>
          {canEdit ? <select className="input w-auto! py-1.5!" value={i.status} onChange={(e) => setStatus(e.target.value as InquiryStatus)} aria-label="Inquiry status">{STATUSES.map((s) => <option key={s}>{s}</option>)}</select> : <Badge value={i.status} />}
        </div>
        <Msg {...msg} />
      </div>
    </Modal>
  );
}
