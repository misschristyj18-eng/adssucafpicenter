import { createFileRoute } from "@tanstack/react-router";
import { MyWishlist } from "@/components/pages/Customer";
import { Guard } from "@/components/app/Layouts";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_app/customer/wishlist")({
  head: () => seo("My Wishlist", "Products you saved for later. Move them to your cart when you are ready."),
  component: Page,
});

function Page() {
  return <Guard roles={["CUSTOMER"]}><MyWishlist /></Guard>;
}
