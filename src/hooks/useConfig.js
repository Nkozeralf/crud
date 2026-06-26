import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { callAppsScript, API_ACTIONS } from "@/config/api";

export function useConfig() {
  return useQuery({
    queryKey: ["config"],
    queryFn: () => callAppsScript(API_ACTIONS.GET_CONFIG),
    staleTime: 5 * 60 * 1000,
  });
}

export function useSaveConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (brand) =>
      callAppsScript(API_ACTIONS.SAVE_CONFIG, { method: "POST", payload: brand }),
    onSuccess: (_, brand) => {
      queryClient.setQueryData(["config"], brand);
    },
  });
}
