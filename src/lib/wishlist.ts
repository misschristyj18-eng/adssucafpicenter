import { useQuery, useQueryClient } from "@tanstack/react-query";
import { addToWishlist, getWishlistIds, removeFromWishlist } from "./api";
import { useAuth } from "./auth";

// Saved products for the signed-in customer. Other roles and visitors have no wishlist.
export function useWishlist() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const enabled = user?.role === "CUSTOMER";
  const key = ["wishlist", user?.id];
  const q = useQuery({ queryKey: key, queryFn: () => getWishlistIds(user!.id), enabled });
  const ids = q.data || [];
  const toggle = async (productId: number) => {
    if (!user || !enabled) return;
    const saved = ids.includes(productId);
    qc.setQueryData<number[]>(key, saved ? ids.filter((x) => x !== productId) : [...ids, productId]);
    try { await (saved ? removeFromWishlist(user.id, productId) : addToWishlist(user.id, productId)); }
    finally { qc.invalidateQueries({ queryKey: key }); }
  };
  return { enabled, ids, has: (id: number) => ids.includes(id), toggle, isLoading: enabled && q.isLoading };
}
