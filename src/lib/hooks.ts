import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { getAllOrders, getPendingInquiryCount, getProducts } from "./api";
import { getAnalytics } from "./analytics";

export const useProducts = () => useQuery({ queryKey: ["products"], queryFn: getProducts });

// Staff and Admin dashboards: every number comes from the database
export function useAnalytics() {
  const orders = useQuery({ queryKey: ["orders", "all"], queryFn: getAllOrders });
  const products = useProducts();
  const inquiries = useQuery({ queryKey: ["inquiries", "pending-count"], queryFn: getPendingInquiryCount });
  const data = useMemo(
    () => (orders.data && products.data ? getAnalytics(orders.data, products.data, inquiries.data ?? 0) : null),
    [orders.data, products.data, inquiries.data],
  );
  const error = orders.error || products.error || inquiries.error;
  return { data, error: error ? (error as Error).message : "" };
}
