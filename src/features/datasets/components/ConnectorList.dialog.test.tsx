import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, it, vi } from "vitest";

const list = vi.hoisted(() => vi.fn());

vi.mock("@/components/common/AppLink", () => ({
  AppLink: ({ to, children }: { to: string; children?: React.ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}));
vi.mock("@/features/datasets/api", () => ({ list, remove: vi.fn(), listTypes: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({
  useTenantSession: () => ({
    permissions: ["connectors.view", "connectors.create"],
    hasPermission: () => true,
  }),
}));
vi.mock("@/features/datasets/components/CreateConnectorDialog", () => ({
  CreateConnectorDialog: () => {
    const [imported, setImported] = useState(false);
    return <button onClick={() => setImported(true)}>{imported ? "Result" : "Import"}</button>;
  },
}));

import { ConnectorList } from "./ConnectorList";

it("keeps the dialog's result when the first dataset fills the empty list", async () => {
  list.mockResolvedValue({ data: [], meta: { page: 1, limit: 25, total: 0, pages: 0 } });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ConnectorList />
    </QueryClientProvider>,
  );
  await screen.findByText("No datasets yet");
  await userEvent.click(screen.getByRole("button", { name: "Import" }));

  list.mockResolvedValue({
    data: [{ _id: "c1", name: "orders", type: "mongodb", status: "active" }],
    meta: { page: 1, limit: 25, total: 1, pages: 1 },
  });
  await act(() => client.invalidateQueries());

  expect(await screen.findByText("orders")).toBeVisible();
  expect(screen.getByRole("button", { name: "Result" })).toBeVisible();
});
