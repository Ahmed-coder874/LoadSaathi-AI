import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

export function useApiQuery(key, serverFn, params = undefined, options = {}) {
  const call = useServerFn(serverFn);
  return useQuery({
    queryKey: Array.isArray(key) ? key : [key],
    queryFn: () => call({ data: params ?? {} }),
    ...options,
  });
}

export function useApiMutation(serverFn, { invalidate = [], success, onDone } = {}) {
  const call = useServerFn(serverFn);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => call({ data: payload ?? {} }),
    onSuccess: (result) => {
      invalidate.forEach((key) => queryClient.invalidateQueries({ queryKey: Array.isArray(key) ? key : [key] }));
      if (success) toast.success(success);
      if (onDone) onDone(result);
    },
    onError: (error) => {
      toast.error(error?.message || "Something went wrong. Please try again.");
    },
  });
}