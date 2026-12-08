import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import * as dashboardsApi from "@/features/dashboards/api";

/** One page of the Dashboards list. */
export function dashboardListQuery(page = 1) {
  return queryOptions({
    queryKey: ["dashboards", "list", { page, limit: 20 }],
    queryFn: () => dashboardsApi.list({ page, limit: 20 }),
    placeholderData: keepPreviousData,
  });
}
