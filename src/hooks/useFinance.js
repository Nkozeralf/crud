import { useQuery } from "@tanstack/react-query";
import { callAppsScript, API_ACTIONS } from "@/config/api";

export function useFinanceSummary(period) {
  return useQuery({
    queryKey: ["finance", period],
    queryFn: () => callAppsScript(API_ACTIONS.GET_FINANCE_SUMMARY, { payload: { period } }),
    staleTime: 60 * 1000,
  });
}
