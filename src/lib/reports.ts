import type { Analytics, Range } from "./analytics";
import type { Batch, Product } from "./types";
import { fmtDate } from "./format";
import { isLow } from "./rules";

// Report files are built in the browser (PDF and Excel), same content as the original server reports.
const peso = (n: number) => `PHP ${Number(n).toFixed(2)}`;
const title = (range: Range) => `${{ daily: "Daily", weekly: "Weekly", monthly: "Monthly" }[range]} Sales Report`;
const GREEN: [number, number, number] = [10, 92, 54];

function save(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function salesPdf(a: Analytics, range: Range) {
  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  doc.setTextColor(...GREEN); doc.setFontSize(18); doc.text("ADSSU Business Center - CAFPI Harvest Hub", 40, 50);
  doc.setTextColor(51); doc.setFontSize(13); doc.text(title(range), 40, 70);
  doc.setFontSize(9); doc.setTextColor(102); doc.text(`Generated ${new Date().toLocaleString("en-PH")}  |  Prototype report; may include demo records`, 40, 86);
  const head = { fillColor: GREEN, textColor: 255 } as const;
  let y = 100;
  const table = (heading: string, columns: string[], body: (string | number)[][]) => {
    doc.setTextColor(...GREEN); doc.setFontSize(12); doc.text(heading, 40, y + 16);
    autoTable(doc, { startY: y + 22, head: [columns], body, headStyles: head, styles: { fontSize: 9 }, margin: { left: 40, right: 40 } });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  };
  const s = a.summary;
  table("Summary", ["Metric", "Value"], [["Total completed sales", peso(s.totalSales)], ["Sales today", peso(s.today)], ["Sales this week", peso(s.thisWeek)], ["Sales this month", peso(s.thisMonth)], ["Pending orders", s.pendingOrders], ["Inventory value", peso(s.inventoryValue)]]);
  table(`Sales by period (${range})`, ["Period", "Orders", "Sales"], a[range].map((r) => [r.label, r.orders, peso(r.sales)]));
  table("Best sellers", ["Product", "Packs", "Revenue"], a.best.map((r) => [r.name, r.qty, peso(r.revenue)]));
  table("Inventory overview", ["Product", "Status", "Stock", "Value"], a.inventory.map((r) => [r.name, r.status.replace("_", " "), r.stock, peso(r.value)]));
  table("Recent transactions", ["Code", "Customer", "Product", "Amount"], a.recent.map((r) => [r.code, r.customer, r.product, peso(r.amount)]));
  save(doc.output("blob"), `sales-report-${range}.pdf`);
}

export async function salesExcel(a: Analytics, range: Range) {
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  const sheet = (cols: string[], rows: (string | number)[][]) => [
    cols.map((c) => ({ value: c, fontWeight: "bold" as const, color: "#FFFFFF", backgroundColor: "#0A5C36" })),
    ...rows.map((r) => r.map((v) => ({ value: v }))),
  ];
  const s = a.summary;
  const data = [
    sheet(["Metric", "Value"], [["Report", title(range)], ["Generated", new Date().toLocaleString("en-PH")], ["Total completed sales (PHP)", s.totalSales], ["Sales today (PHP)", s.today], ["Sales this week (PHP)", s.thisWeek], ["Sales this month (PHP)", s.thisMonth], ["Pending orders", s.pendingOrders], ["Inventory value (PHP)", s.inventoryValue], ["Note", "Prototype data may include demo records"]]),
    sheet(["Period", "Orders", "Sales (PHP)"], a[range].map((r) => [r.label, r.orders, r.sales])),
    sheet(["Product", "Packs sold", "Revenue (PHP)"], a.best.map((r) => [r.name, r.qty, r.revenue])),
    sheet(["Product", "Status", "Stock", "Price (PHP)", "Value (PHP)"], a.inventory.map((r) => [r.name, r.status, r.stock, r.price, r.value])),
    sheet(["Code", "Customer", "Product", "Qty", "Amount (PHP)", "Status"], a.recent.map((r) => [r.code, r.customer, r.product, r.quantity, r.amount, r.status])),
  ];
  const names = ["Summary", "Sales", "Best Sellers", "Inventory", "Recent Transactions"];
  const widths = [[32, 20], [16, 10, 16], [34, 12, 16], [34, 16, 10, 12, 14], [14, 24, 30, 8, 14, 14]];
  const blob = await writeXlsxFile(
    data.map((d, i) => ({ data: d, sheet: names[i], columns: (widths[i] || []).map((width) => ({ width })), stickyRowsCount: 1 })) as never,
  ).toBlob();
  save(blob, `sales-report-${range}.xlsx`);
}

export async function catalogPdf(products: Product[]) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  doc.setTextColor(...GREEN); doc.setFontSize(20); doc.text("ADSSU CAFPI Business Center", 40, 50);
  doc.setTextColor(51); doc.setFontSize(13); doc.text("Product Catalog", 40, 70);
  doc.setFontSize(8); doc.setTextColor(102);
  doc.text(doc.splitTextToSize(`Generated ${new Date().toLocaleDateString("en-PH")}  |  Regular retail prices. For bulk pricing, send a Bulk Order Request in the system.  |  Prototype data`, 515), 40, 86);
  let y = 110; let cat = "";
  const sorted = [...products].sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
  for (const p of sorted) {
    if (y > 760) { doc.addPage(); y = 50; }
    if (p.category !== cat) { cat = p.category; y += 8; doc.setTextColor(...GREEN); doc.setFontSize(13); doc.text(cat, 40, y); y += 18; }
    const status = p.status === "MARKET_READY" ? (p.stock > 0 ? "Available" : "Sold out - pre-order") : p.status === "PILOT" ? "Pilot batch - pre-order" : "Under research";
    doc.setTextColor(17); doc.setFontSize(11); doc.text(`${p.name}  -  ${peso(p.price)}`, 40, y); y += 13;
    doc.setTextColor(85); doc.setFontSize(9);
    doc.text(`${status}  |  Shelf life: ${p.shelfLifeDays} days${p.sourceMaterial ? `  |  Local source: ${p.sourceMaterial}` : ""}`, 40, y); y += 12;
    if (p.description) { const lines = doc.splitTextToSize(p.description.replace(" (SAMPLE DATA)", ""), 500); doc.text(lines, 40, y); y += lines.length * 11; }
    y += 10;
  }
  save(doc.output("blob"), "cafpi-product-catalog.pdf");
}

// CSV text: values with commas, quotes or line breaks are quoted.
// Text starting with = + - @ (or tab/CR) gets a leading ' so spreadsheets never run it as a formula.
const csvCell = (v: string | number) => {
  if (typeof v === "number") return String(v);
  let t = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
  return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};
export const toCsv = (rows: (string | number)[][]) => rows.map((r) => r.map(csvCell).join(",")).join("\r\n");

// Production report: every batch with its state, then current stock per product
export function productionCsv(batches: Batch[], products: Product[], warnDays: number, now = Date.now()) {
  const state = (b: Batch) => {
    if (b.isSpoiled) return "Spoiled";
    const t = new Date(b.expDate).getTime();
    return t < now ? "Expired" : t <= now + warnDays * 864e5 ? "Near expiry" : "Fresh";
  };
  const rows: (string | number)[][] = [
    ["ADSSU CAFPI Production Report", `Generated ${fmtDate(now)}`],
    [],
    ["BATCHES"],
    ["Batch code", "Product", "Packs produced", "Manufactured", "Best before", "Status", "Packs spoiled"],
    ...batches.map((b) => [b.batchCode, b.product?.name || `Product #${b.productId}`, b.quantity, fmtDate(b.mfgDate), fmtDate(b.expDate), state(b), b.isSpoiled ? b.spoiledQty : 0]),
    [],
    ["CURRENT STOCK"],
    ["Product", "Category", "Status", "Stock (packs)", "Low stock"],
    ...[...products].sort((a, b) => a.name.localeCompare(b.name)).map((p) => [p.name, p.category, p.status.replace("_", " "), p.stock, isLow(p) ? "Yes" : "No"]),
  ];
  // BOM so Excel opens the file as UTF-8
  save(new Blob(["\uFEFF" + toCsv(rows)], { type: "text/csv;charset=utf-8" }), `cafpi-production-report-${new Date(now).toISOString().slice(0, 10)}.csv`);
}
