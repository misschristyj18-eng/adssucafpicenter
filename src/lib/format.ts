import { format, isValid } from "date-fns";

export const peso = (n: number) =>
  `₱${Number(n).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const toDate = (d: string | number | Date | null | undefined) => (d == null ? null : new Date(d));
// "Nov 14, 2026"
export const fmtDate = (d: string | number | Date | null | undefined) => { const x = toDate(d); return x && isValid(x) ? format(x, "MMM d, yyyy") : "-"; };
// "Nov 14, 2026, 12:48 PM"
export const fmtDateTime = (d: string | number | Date | null | undefined) => { const x = toDate(d); return x && isValid(x) ? format(x, "MMM d, yyyy, h:mm a") : "-"; };

export const ago = (d: string) => {
  const m = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ago`;
  return fmtDate(d);
};

export const roleLabel = (role: string) => role.replace("_", " ");
const ROLE_NAME: Record<string, string> = { ADMIN: "Admin", STAFF: "Staff", PROD_STAFF: "Production", CUSTOMER: "Customer", MSME: "MSME" };
const title = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

// Activity log line in plain words, e.g. "updated Order ORD-1A2B3C to Completed"
export function describeActivity(action: string, details: string) {
  const d = details || "";
  const status = d.match(/^Order (.+) -> (\w+)$/);
  switch (action) {
    case "LOGIN": return "signed in";
    case "REGISTER": return `registered: ${d.replace(/^New (\w+) account$/, (_m, r: string) => `new ${title(r)} account`)}`;
    case "ORDER_PLACED": return `placed order ${d}`;
    case "ORDER_STATUS": return status ? `updated Order ${status[1]} to ${title(status[2]!)}` : `updated an order: ${d}`;
    case "ORDER_RELEASED": return `released an order at pickup (${d.replace("Pickup code ", "")})`;
    case "PRODUCT_CREATED": return `added new product "${d}"`;
    case "PRODUCT_UPDATED": return `updated ${d.replace("Product #", "product #")}`;
    case "PRODUCT_DELETED": return `deleted ${d.replace("Product #", "product #")}`;
    case "STOCK_ADJUSTED": return `adjusted stock: ${d}`;
    case "BATCH_CREATED": return `created batch ${d}`;
    case "BATCH_SPOILED": return `logged a spoiled batch: ${d}`;
    case "VOUCHER_CREATED": return `created promo code ${d}`;
    case "VOUCHER_UPDATED": return `changed promo code ${d}`;
    case "ROLE_CHANGED": return `changed a user's role: ${d}`;
    case "USER_CREATED": return `created user ${d}`;
    case "USER_DELETED": return `deleted user ${d}`;
    case "INQUIRY_STATUS": return `updated an inquiry: ${d}`;
    case "BULK_REQUEST": return `requested a bulk order: ${d}`;
    case "ANNOUNCEMENT_POSTED": return `posted announcement "${d}"`;
    case "SITE_CONTENT_EDITED": return "edited the website content";
    case "EXPIRY_SETTINGS": return `changed expiry alert settings: ${d}`;
    default: return `${title(action.replace(/_/g, " "))}${d ? `: ${d}` : ""}`;
  }
}
export const roleName = (role: string) => ROLE_NAME[role] || roleLabel(role);
