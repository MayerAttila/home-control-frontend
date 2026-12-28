import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { api } from "./platform";
import { request, type Reply } from "./features/media/library";

// A new cache on profile switches prevents displaying another account's data.
export function ServerState({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            retryDelay: 1000,
            staleTime: 10000,
            refetchOnReconnect: "always",
            refetchOnWindowFocus: true,
            gcTime: 300000,
          },
          mutations: { retry: false },
        },
      }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
export function useService<T extends { error?: string } = Reply>(
  action: "storage" | "overview" | "jetson",
  enabled: boolean,
  interval: number | false,
) {
  return useQuery<T, Error>({
    queryKey: ["library", action],
    enabled,
    refetchInterval: (q) => (q.state.error ? 30000 : interval),
    queryFn: async () => {
      const data =
        action === "jetson"
          ? await api.monitor.getStatus()
          : await request(action);
      if (data.error) throw Error(data.error);
      return data as T;
    },
  });
}
