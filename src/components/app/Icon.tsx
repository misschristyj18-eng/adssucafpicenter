import {
  House, ShoppingBag, ShoppingCart, Map, QrCode, Info, Leaf, ChartColumn, Search, ClipboardList, User, Users, ShieldCheck, Heart,
  Factory, Zap, DollarSign, Lightbulb, Sun, Globe, Menu, X, TriangleAlert, Clock, Package, Mail, Star, Lock, Check, Plus, Minus,
  ArrowLeft, Tag, Bell, Download, MapPin, Phone, Filter, Pencil, LayoutDashboard, LogOut, FileText, ClipboardCheck, MessageSquare,
  Store, Boxes, Receipt, Warehouse, Truck, MessageCircle, Activity, CircleCheck, type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

// One place that maps our icon names to lucide-react icons.
const MAP: Record<string, LucideIcon> = {
  home: House, dashboard: LayoutDashboard, shop: Store, bag: ShoppingBag, cart: ShoppingCart, journey: Map, qr: QrCode, info: Info, leaf: Leaf,
  chart: ChartColumn, search: Search, clipboard: ClipboardList, check: CircleCheck, clipcheck: ClipboardCheck, user: User, people: Users, shield: ShieldCheck,
  heart: Heart, factory: Factory, bolt: Zap, dollar: DollarSign, bulb: Lightbulb, sun: Sun, globe: Globe, menu: Menu, close: X,
  alert: TriangleAlert, clock: Clock, box: Package, mail: Mail, star: Star, lock: Lock, tick: Check, plus: Plus, minus: Minus,
  back: ArrowLeft, tag: Tag, bell: Bell, download: Download, pin: MapPin, phone: Phone, filter: Filter, edit: Pencil, logout: LogOut,
  report: FileText, chat: MessageCircle, activity: Activity, message: MessageSquare, store: Store, stock: Boxes, receipt: Receipt, warehouse: Warehouse, truck: Truck,
};

// circle=true gives the green circle with a white glyph; otherwise the icon inherits the text color.
export default function Icon({ name, size = 18, circle = false, className = "" }: { name: string; size?: number; circle?: boolean; className?: string }) {
  const Glyph = MAP[name] || Leaf;
  if (!circle) return <span className={cn("inline-flex shrink-0 items-center justify-center", className)}><Glyph size={size} strokeWidth={1.9} aria-hidden="true" /></span>;
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center rounded-full bg-forest text-on-brand", className)} style={{ width: size, height: size }}>
      <Glyph size={Math.round(size * 0.56)} strokeWidth={1.9} aria-hidden="true" />
    </span>
  );
}
