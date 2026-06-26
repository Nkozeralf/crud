import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { callAppsScript, API_ACTIONS } from "@/config/api";

export function useSales(month) {
  return useQuery({
    queryKey: ["sales", month],
    queryFn: () => callAppsScript(API_ACTIONS.LIST_SALES, { payload: { month } }),
    staleTime: 30 * 1000,
  });
}

export function useCreateSale() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sale) =>
      callAppsScript(API_ACTIONS.CREATE_SALE, { method: "POST", payload: sale }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["finance"] });
    },
  });
}

export function useVoidSale() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (saleId) =>
      callAppsScript(API_ACTIONS.VOID_SALE, { method: "POST", payload: { saleId } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["finance"] });
    },
  });
}
