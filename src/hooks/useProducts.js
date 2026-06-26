import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { callAppsScript, API_ACTIONS } from "@/config/api";

export const SIZES = ["Única", "S", "M", "L", "XL", "XXL"];

export function useProducts() {
  return useQuery({
    queryKey: ["products"],
    queryFn: () => callAppsScript(API_ACTIONS.LIST_PRODUCTS),
    staleTime: 60 * 1000,
  });
}

export function useAdjustStock() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, size, delta, reason }) =>
      callAppsScript(API_ACTIONS.ADJUST_STOCK, {
        method: "POST",
        payload: { productId, size, delta, reason },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products"] }),
  });
}
