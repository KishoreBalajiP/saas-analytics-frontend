import { MutationCache, QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";

import { ApiError } from "@/lib/api/client";
import { routeTree } from "./routeTree.gen";

export function createQueryClient() {
  const queryClient: QueryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // Going back to a page within this time shows it without a request.
        staleTime: 30_000,
        gcTime: 15 * 60_000,
        // A refusal (403, 404, 409…) will not change on retry: show it now.
        retry: (failures, error) =>
          failures < 2 &&
          !(error instanceof ApiError && error.statusCode >= 400 && error.statusCode < 500),
      },
    },
    // Any saved change may affect any cached page, so the next page that
    // opens checks with the server. Views refresh themselves explicitly.
    mutationCache: new MutationCache({
      onSuccess: () => void queryClient.invalidateQueries({ refetchType: "none" }),
    }),
  });
  return queryClient;
}

export const getRouter = () => {
  const router = createRouter({
    routeTree,
    context: { queryClient: createQueryClient() },
    scrollRestoration: true,
    // Load a page's code when the pointer reaches its link.
    defaultPreload: "intent",
    defaultPreloadDelay: 30,
    defaultPreloadStaleTime: 0,
  });

  return router;
};
