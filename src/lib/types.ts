export type Role = "ADMIN" | "STAFF" | "PROD_STAFF" | "CUSTOMER" | "MSME";
export type ProductStatus = "MARKET_READY" | "PILOT" | "RESEARCH";
export type OrderType = "REGULAR" | "PRE_ORDER";
export type OrderStatus = "PENDING" | "PROCESSING" | "READY" | "COMPLETED";
export type PaymentMethod = "Cash" | "GCash";
export type PaymentStatus = "Pending" | "Paid";
export type InquiryStatus = "PENDING" | "REVIEWED" | "REPLIED";

export interface JourneyStep { id: number; productId: number; stepNumber: number; title: string; description: string }
export interface Batch { id: number; productId: number; batchCode: string; mfgDate: string; expDate: string; qrUrl: string | null; quantity: number;
  isSpoiled: boolean; spoiledAt: string | null; spoiledQty: number; product?: Product | undefined }
export interface Product {
  id: number; name: string; description: string; price: number; shelfLifeDays: number; imageUrl: string | null; category: string;
  status: ProductStatus; stock: number; sourceMaterial: string | null; sourceLocation: string | null; featured: boolean; gallery: string[];
  farmerSource: string | null; preorderGoal: number; preorders: number;
  steps: JourneyStep[]; batches: Batch[]; reviews: { rating: number }[]; popularity: number;
}
export interface Order {
  id: number; customerId: string; customerName: string; productId: number; quantity: number; code: string; type: OrderType; status: OrderStatus;
  batchId: number | null; createdAt: string; completedAt: string | null;
  paymentMethod: PaymentMethod; paymentStatus: PaymentStatus; voucherCode: string | null; discountAmount: number;
  product: Product; batch: { batchCode: string } | null; customer?: { name: string; email: string } | null;
}
export interface Inquiry {
  id: number; msmeName: string; email: string; message: string; status: InquiryStatus; type: "GENERAL" | "BULK_ORDER";
  productName: string | null; quantity: number | null; neededBy: string | null; createdAt: string;
}
export interface Notification { id: number; type: string; title: string; message: string; link: string | null; read: boolean; createdAt: string }
export interface Announcement { id: number; title: string; body: string; isDemo: boolean; createdAt: string }
export interface SiteSettings {
  address: string; phone: string; email: string; hours: string; about: string;
  // CAFPI program figures shown on the Impact page (whole numbers, kept as text for the form)
  impact_farmers: string; impact_msme: string; impact_raw_kg: string; impact_innovations: string;
}
export interface Idea { id: number; title: string; description: string; status: string; authorName: string; votes: number; createdAt: string }
export interface Review { id: number; productId: number; userId: string; rating: number; comment: string; reviewerName: string; createdAt: string }
export interface Profile { id: string; name: string; email: string; phone: string; address: string; role: Role }
export interface AlertConfig { daysBeforeExpiry: number; monitorProductIds: number[]; monitorBatchIds: number[] }
export interface ChatContact { id: string; name: string; role: Role; lastMessage: string | null; lastAt: string | null; unread: number }
export interface ChatMessage { id: number; senderId: string; receiverId: string; content: string; isRead: boolean; createdAt: string }
export interface Activity { id: number; userName: string; role: string; action: string; details: string; createdAt: string }
export interface AppUser { id: string; name: string; email: string; role: Role }
export interface Impact {
  products: number; batches: number; customers: number; ideas: number; orders: number; packs: number; marketReady: number;
  inDevelopment: number; localSources: number; sources: { sourceMaterial: string; sourceLocation: string }[]; top: { name: string; qty: number }[];
}
export interface Voucher { id: number; code: string; discountPercentage: number; isActive: boolean; createdAt: string }
