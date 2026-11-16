import { supabase } from "@/integrations/supabase/client";
import type {
  Activity, AlertConfig, Announcement, AppUser, Batch, ChatContact, ChatMessage, Idea, Impact, Inquiry, Notification,
  Order, OrderStatus, OrderType, PaymentMethod, Product, Review, Role, SiteSettings, InquiryStatus, JourneyStep, Voucher,
} from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = any;

// Friendly error text for any backend error (database messages are already written for people)
export function friendly(error: any): string {
  if (!error) return "Something went wrong";
  const code = error.code as string | undefined;
  if (code === "23505") return "That record already exists";
  if (code === "23503") return "This record is linked to other data and cannot be changed this way";
  if (code === "23514" || code === "22P02") return "Please check the values you entered";
  if (code === "PGRST116") return "Record not found";
  return error.message || "Something went wrong";
}
export const errMsg = (e: unknown) => (e instanceof Error ? e.message : friendly(e));

async function run<T = any>(p: PromiseLike<{ data: any; error: any }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(friendly(error));
  return data as T;
}
const rpc = <T = any>(fn: string, args?: Row) => run<T>((supabase.rpc as any)(fn, args));

/* ---------- Mappers (database rows -> app objects) ---------- */
const mapStep = (s: Row): JourneyStep => ({ id: s.id, productId: s.product_id, stepNumber: s.step_number, title: s.title, description: s.description });
export const mapBatch = (b: Row): Batch => ({
  id: b.id, productId: b.product_id, batchCode: b.batch_code, mfgDate: b.mfg_date, expDate: b.exp_date, qrUrl: b.qr_url, quantity: b.quantity,
  isSpoiled: !!b.is_spoiled, spoiledAt: b.spoiled_at ?? null, spoiledQty: b.spoiled_qty ?? 0,
  product: b.product ? mapProduct(b.product) : undefined,
});
export function mapProduct(p: Row, popularity = 0, preorders = 0): Product {
  const batches = ((p.batches || []) as Row[]).map(mapBatch).filter((b) => !b.isSpoiled).sort((a, b) => +new Date(b.expDate) - +new Date(a.expDate)).slice(0, 1);
  return {
    id: p.id, name: p.name, description: p.description ?? "", price: Number(p.price), shelfLifeDays: p.shelf_life_days, imageUrl: p.image_url,
    category: p.category, status: p.status, stock: p.stock, sourceMaterial: p.source_material, sourceLocation: p.source_location,
    featured: !!p.featured, gallery: p.gallery || [],
    farmerSource: p.farmer_source ?? null, preorderGoal: p.preorder_goal ?? 100, preorders,
    steps: ((p.steps || []) as Row[]).map(mapStep).sort((a, b) => a.stepNumber - b.stepNumber),
    batches, reviews: p.reviews || [], popularity,
  };
}
const mapOrder = (o: Row): Order => ({
  id: o.id, customerId: o.customer_id, customerName: o.customer_name, productId: o.product_id, quantity: o.quantity, code: o.code,
  type: o.type, status: o.status, batchId: o.batch_id, createdAt: o.created_at, completedAt: o.completed_at,
  paymentMethod: o.payment_method === "GCash" ? "GCash" : "Cash", paymentStatus: o.payment_status === "Paid" ? "Paid" : "Pending",
  voucherCode: o.voucher_code ?? null, discountAmount: Number(o.discount_amount ?? 0),
  product: mapProduct(o.product || {}), batch: o.batch ? { batchCode: o.batch.batch_code } : null,
  customer: o.customer ? { name: o.customer.name, email: o.customer.email } : o.customer_name ? { name: o.customer_name, email: "" } : null,
});
const mapInquiry = (i: Row): Inquiry => ({
  id: i.id, msmeName: i.msme_name, email: i.email, message: i.message, status: i.status, type: i.type, productName: i.product_name,
  quantity: i.quantity, neededBy: i.needed_by, createdAt: i.created_at,
});

/* ---------- Catalog ---------- */
export async function getProducts(): Promise<Product[]> {
  const [rows, pop, pre] = await Promise.all([
    run<Row[]>(supabase.from("products").select("*, steps:journey_steps(*), batches(*), reviews(rating)").order("id")),
    rpc<{ product_id: number; qty: number }[]>("product_popularity"),
    rpc<{ product_id: number; qty: number }[]>("preorder_counts"),
  ]);
  const m = Object.fromEntries((pop || []).map((x) => [x.product_id, Number(x.qty)]));
  const pm = Object.fromEntries((pre || []).map((x) => [x.product_id, Number(x.qty)]));
  return rows.map((p) => mapProduct(p, m[p.id] || 0, pm[p.id] || 0));
}
export const saveProduct = (id: number | null, data: Row) => rpc<number>("save_product", { p_id: id, p: data });
export const deleteProduct = (id: number) => rpc("delete_product", { p_id: id });
export const addStep = async (productId: number, stepNumber: number, title: string, description: string) =>
  run(supabase.from("journey_steps").insert({ product_id: productId, step_number: stepNumber, title: title.trim(), description: description.trim() }));
export const deleteStep = (id: number) => run(supabase.from("journey_steps").delete().eq("id", id));
export const adjustStock = (productId: number, delta: number) => rpc("adjust_stock", { p_product_id: productId, p_delta: delta });

/* ---------- Batches & traceability ---------- */
export async function getBatches(): Promise<Batch[]> {
  const rows = await run<Row[]>(supabase.from("batches").select("*, product:products(*)").order("exp_date"));
  return rows.map(mapBatch);
}
export async function getBatchByCode(code: string): Promise<Batch> {
  const row = await run<Row | null>(
    supabase.from("batches").select("*, product:products(*, steps:journey_steps(*))").eq("batch_code", code.slice(0, 40)).maybeSingle(),
  );
  if (!row) throw new Error("Batch code not found");
  return mapBatch(row);
}
export const createBatch = (productId: number, mfgDate: string, quantity: number) =>
  rpc<string>("create_batch", { p_product_id: productId, p_mfg_date: mfgDate, p_quantity: quantity });
// Remove a near-expiry or expired batch from stock. Returns the packs removed.
export const logSpoiled = (batchId: number) => rpc<number>("log_spoiled", { p_batch_id: batchId });
export async function getExpiring(): Promise<Batch[]> {
  const rows = await rpc<Row[]>("expiring_batches");
  if (!rows?.length) return [];
  const full = await run<Row[]>(supabase.from("batches").select("*, product:products(*)").in("id", rows.map((r) => r.id)).order("exp_date"));
  return full.map(mapBatch);
}
export async function getAlertConfig(): Promise<AlertConfig> {
  const row = await run<Row | null>(supabase.from("alert_config").select("*").eq("id", 1).maybeSingle());
  return { daysBeforeExpiry: row?.days_before_expiry ?? 3, monitorProductIds: row?.monitor_product_ids ?? [], monitorBatchIds: row?.monitor_batch_ids ?? [] };
}
export const setAlertConfig = (days: number, productIds: number[], batchIds: number[]) =>
  rpc("set_alert_config", { p_days: days, p_product_ids: productIds, p_batch_ids: batchIds });

/* ---------- Orders ---------- */
const ORDER_SELECT = "*, product:products(*), batch:batches(batch_code)";
export async function getMyOrders(userId: string): Promise<Order[]> {
  return (await run<Row[]>(supabase.from("orders").select(ORDER_SELECT).eq("customer_id", userId).order("created_at", { ascending: false }))).map(mapOrder);
}
export async function getAllOrders(): Promise<Order[]> {
  return (await run<Row[]>(supabase.from("orders").select(`${ORDER_SELECT}, customer:profiles(name, email)`).order("created_at", { ascending: false }))).map(mapOrder);
}
export async function getPreOrders(): Promise<Order[]> {
  return (await run<Row[]>(supabase.from("orders").select("*, product:products(*)").eq("type", "PRE_ORDER").order("created_at", { ascending: false }))).map(mapOrder);
}
export const createOrder = (items: { productId: number; quantity: number }[], type: OrderType, paymentMethod: PaymentMethod = "Cash", voucherCode: string | null = null) =>
  rpc<string>("create_order", { p_items: items, p_type: type, p_payment_method: paymentMethod, p_voucher_code: voucherCode });
export const cancelOrder = (id: number) => rpc("cancel_order", { p_order_id: id });
export const updateOrderStatus = (id: number, status: OrderStatus) => rpc("update_order_status", { p_order_id: id, p_status: status });
export const completeByCode = (code: string) => rpc("complete_by_code", { p_code: code });
export const allocateOrder = (id: number, batchId: number | null) => rpc("allocate_order", { p_order_id: id, p_batch_id: batchId });

/* ---------- Inquiries ---------- */
export async function getMyInquiries(userId: string): Promise<Inquiry[]> {
  return (await run<Row[]>(supabase.from("inquiries").select("*").eq("user_id", userId).order("created_at", { ascending: false }))).map(mapInquiry);
}
export async function getAllInquiries(): Promise<Inquiry[]> {
  return (await run<Row[]>(supabase.from("inquiries").select("*").order("created_at", { ascending: false }))).map(mapInquiry);
}
export const createInquiry = (msmeName: string, message: string) => rpc("create_inquiry", { p_msme_name: msmeName, p_message: message });
export const createBulkRequest = (f: { productId: number; quantity: number; msmeName: string; notes: string; neededBy: string }) =>
  rpc("create_bulk_request", { p_product_id: f.productId, p_quantity: f.quantity, p_msme_name: f.msmeName, p_notes: f.notes, p_needed_by: f.neededBy || null });
export const updateInquiryStatus = (id: number, status: InquiryStatus) => rpc("update_inquiry_status", { p_id: id, p_status: status });

/* ---------- Notifications ---------- */
export async function getNotifications(role: Role | undefined) {
  if (role && ["STAFF", "PROD_STAFF", "ADMIN"].includes(role)) await rpc("sync_expiry").catch(() => undefined);
  const { data, error, count } = await supabase.from("notifications").select("*", { count: "exact" }).order("created_at", { ascending: false }).limit(60);
  if (error) throw new Error(friendly(error));
  const items: Notification[] = (data || []).map((n: Row) => ({ id: n.id, type: n.type, title: n.title, message: n.message, link: n.link, read: n.read, createdAt: n.created_at }));
  void count;
  return { items, unread: await getUnreadCount() };
}
export async function getUnreadCount(): Promise<number> {
  const { count, error } = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("read", false);
  if (error) throw new Error(friendly(error));
  return count || 0;
}
export const markRead = (id: number) => run(supabase.from("notifications").update({ read: true }).eq("id", id));
export const markAllRead = (userId: string) => run(supabase.from("notifications").update({ read: true }).eq("user_id", userId).eq("read", false));

/* ---------- Site content ---------- */
export async function getSite(): Promise<{ settings: SiteSettings; announcements: Announcement[] }> {
  const [rows, ann] = await Promise.all([
    run<Row[]>(supabase.from("site_settings").select("*")),
    run<Row[]>(supabase.from("announcements").select("*").order("created_at", { ascending: false }).limit(6)),
  ]);
  const get = (k: string) => rows.find((r) => r.key === k)?.value || "";
  return {
    settings: {
      address: get("address"), phone: get("phone"), email: get("email"), hours: get("hours"), about: get("about"),
      impact_farmers: get("impact_farmers"), impact_msme: get("impact_msme"), impact_raw_kg: get("impact_raw_kg"), impact_innovations: get("impact_innovations"),
    },
    announcements: ann.map((a) => ({ id: a.id, title: a.title, body: a.body, isDemo: a.is_demo, createdAt: a.created_at })),
  };
}
export const saveSite = (s: SiteSettings) => rpc("save_site", { p: s });
export const addAnnouncement = (title: string, body: string) => rpc("add_announcement", { p_title: title, p_body: body });
export const deleteAnnouncement = (id: number) => rpc("delete_announcement", { p_id: id });

/* ---------- Impact ---------- */
export const getImpact = () => rpc<Impact>("get_impact");

/* ---------- Reviews ---------- */
export async function getReviews(productId: number): Promise<Review[]> {
  const rows = await run<Row[]>(supabase.from("reviews").select("*").eq("product_id", productId).order("created_at", { ascending: false }));
  return rows.map((r) => ({ id: r.id, productId: r.product_id, userId: r.user_id, rating: r.rating, comment: r.comment, reviewerName: r.reviewer_name, createdAt: r.created_at }));
}
export async function getMyReviews(userId: string) {
  const rows = await run<Row[]>(supabase.from("reviews").select("product_id, rating, comment").eq("user_id", userId));
  return rows.map((r) => ({ productId: r.product_id as number, rating: r.rating as number, comment: r.comment as string }));
}
export const addReview = (productId: number, rating: number, comment: string) => rpc("add_review", { p_product_id: productId, p_rating: rating, p_comment: comment });

/* ---------- Idea wall ---------- */
export async function getIdeas(): Promise<Idea[]> {
  const rows = await rpc<Row[]>("list_ideas");
  return (rows || []).map((i) => ({ id: i.id, title: i.title, description: i.description, status: i.status, authorName: i.author_name, votes: Number(i.votes), createdAt: i.created_at }));
}
export async function getMyVotes(userId: string): Promise<number[]> {
  return (await run<Row[]>(supabase.from("idea_votes").select("idea_id").eq("user_id", userId))).map((v) => v.idea_id);
}
export const addIdea = (title: string, description: string) => rpc("add_idea", { p_title: title, p_description: description });
export const toggleVote = (id: number) => rpc<boolean>("toggle_vote", { p_idea_id: id });
export const setIdeaStatus = (id: number, status: string) => rpc("set_idea_status", { p_id: id, p_status: status });

/* ---------- Admin ---------- */
export async function getUsers(): Promise<AppUser[]> {
  return ((await rpc<Row[]>("list_users")) || []).map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role }));
}
export const setUserRole = (id: string, role: Role) => rpc("set_user_role", { p_user_id: id, p_role: role });
export async function getActivity(q: string, limit = 150): Promise<Activity[]> {
  let query = supabase.from("activity").select("*").order("created_at", { ascending: false }).limit(Math.min(300, Math.max(10, limit)));
  const term = q.trim().slice(0, 60).replace(/[,()%]/g, " ");
  if (term) query = query.or(`action.ilike.%${term}%,user_name.ilike.%${term}%,details.ilike.%${term}%`);
  return (await run<Row[]>(query)).map((a) => ({ id: a.id, userName: a.user_name, role: a.role, action: a.action, details: a.details, createdAt: a.created_at }));
}
export interface Stats { users: number; products: number; orders: number; pendingOrders: number; preOrders: number; pendingInquiries: number; batches: number }
export const getStats = () => rpc<Stats>("get_stats");
export async function getPendingInquiryCount(): Promise<number> {
  const { count, error } = await supabase.from("inquiries").select("id", { count: "exact", head: true }).eq("status", "PENDING");
  if (error) throw new Error(friendly(error));
  return count || 0;
}

/* ---------- Internal chat ---------- */
export async function getContacts(): Promise<ChatContact[]> {
  return ((await rpc<Row[]>("chat_contacts")) || []).map((c) => ({ id: c.id, name: c.name, role: c.role, lastMessage: c.last_message, lastAt: c.last_at, unread: Number(c.unread) }));
}
const mapMsg = (m: Row): ChatMessage => ({ id: m.id, senderId: m.sender_id, receiverId: m.receiver_id, content: m.content, isRead: m.is_read, createdAt: m.created_at });
export async function getThread(me: string, other: string): Promise<ChatMessage[]> {
  await rpc("mark_thread_read", { p_other: other });
  const rows = await run<Row[]>(
    supabase.from("messages").select("*").or(`and(sender_id.eq.${me},receiver_id.eq.${other}),and(sender_id.eq.${other},receiver_id.eq.${me})`).order("created_at").limit(300),
  );
  return rows.map(mapMsg);
}
export const sendMessage = async (receiver: string, content: string) => mapMsg(await rpc<Row>("send_message", { p_receiver: receiver, p_content: content }));
export async function getUnreadMessages(me: string): Promise<number> {
  const { count, error } = await supabase.from("messages").select("id", { count: "exact", head: true }).eq("receiver_id", me).eq("is_read", false);
  if (error) throw new Error(friendly(error));
  return count || 0;
}

/* ---------- Promo codes (vouchers) ---------- */
export async function getVouchers(): Promise<Voucher[]> {
  const rows = await run<Row[]>(supabase.from("vouchers").select("*").order("created_at", { ascending: false }));
  return rows.map((v) => ({ id: v.id, code: v.code, discountPercentage: v.discount_percentage, isActive: v.is_active, createdAt: v.created_at }));
}
export const saveVoucher = (code: string, percent: number) => rpc<number>("save_voucher", { p_code: code, p_percent: percent });
export const setVoucherActive = (id: number, active: boolean) => rpc("set_voucher_active", { p_id: id, p_active: active });
export const checkVoucher = (code: string) => rpc<{ code: string; percent: number }>("check_voucher", { p_code: code });

/* ---------- Wishlist ---------- */
export async function getWishlistIds(userId: string): Promise<number[]> {
  return (await run<Row[]>(supabase.from("wishlist").select("product_id").eq("user_id", userId))).map((w) => w.product_id as number);
}
export async function addToWishlist(userId: string, productId: number) {
  const { error } = await supabase.from("wishlist").insert({ user_id: userId, product_id: productId });
  if (error && error.code !== "23505") throw new Error(friendly(error)); // already saved is fine
}
export const removeFromWishlist = (userId: string, productId: number) =>
  run(supabase.from("wishlist").delete().eq("user_id", userId).eq("product_id", productId));
