import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import * as connectorsApi from "@/features/datasets/api";
import { isSyncInFlight } from "@/features/datasets/sync";

/** One page of the Datasets list; refreshes itself while an import is running. */
export function datasetListQuery({ page = 1, search = "", type = "" } = {}) {
  return queryOptions({
    queryKey: ["connectors", "list", { page, search, type }],
    queryFn: () =>
      connectorsApi.list({
        page,
        limit: 25,
        ...(search ? { search } : {}),
        ...(type ? { type } : {}),
      }),
    // Keep the table (and the search box) on screen while the next page loads.
    placeholderData: keepPreviousData,
    refetchInterval: (query) =>
      query.state.data?.data.some((dataset) => isSyncInFlight(dataset)) ? 3000 : false,
  });
}
