import { useQuery } from "@tanstack/react-query";
import { api } from "@/src/api";

export function useApi<T = any>(path: string | null, key?: any[]) {
  return useQuery<T>({
    queryKey: key ?? [path],
    queryFn: () => api<T>(path as string),
    enabled: !!path,
  });
}
