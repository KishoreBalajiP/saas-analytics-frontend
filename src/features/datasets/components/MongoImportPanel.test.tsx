import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/client";

const api = vi.hoisted(() => ({ discoverNewMongo: vi.fn(), importMongoCollections: vi.fn() }));
vi.mock("@/features/datasets/api", () => api);
vi.mock("@/components/common/AppLink", () => ({
  AppLink: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

import { MongoImportPanel } from "./MongoImportPanel";

const URI = "mongodb+srv://u:p@cluster.example.net";

function connect() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MongoImportPanel onBack={vi.fn()} onDone={vi.fn()} />
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByLabelText("Connection string"), { target: { value: URI } });
  fireEvent.click(screen.getByRole("button", { name: "Connect" }));
}

beforeEach(() => {
  vi.clearAllMocks();
  api.discoverNewMongo.mockResolvedValue({
    databases: ["crm", "shop"],
    databasesListed: true,
    database: "shop",
    collections: [
      { name: "customers", type: "collection" },
      { name: "orders", type: "collection" },
      { name: "sessions", type: "collection" },
    ],
  });
});

describe("MongoImportPanel", () => {
  it("selects every collection, and imports the ones left ticked", async () => {
    api.importMongoCollections.mockResolvedValue({
      created: [{ collection: "customers", connector: { _id: "c1", name: "customers" } }],
      failed: [{ collection: "orders", code: "QUOTA_EXCEEDED", message: "Plan limit reached" }],
    });
    connect();
    expect(await screen.findByText("3 of 3 selected")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: "sessions" }));
    fireEvent.click(screen.getByRole("button", { name: "Import 2 collections" }));
    await waitFor(() =>
      expect(api.importMongoCollections).toHaveBeenCalledWith({
        uri: URI,
        database: "shop",
        collections: ["customers", "orders"],
      }),
    );
    expect(await screen.findByText(/1 dataset is importing now/)).toBeInTheDocument();
    expect(screen.getByText("Plan limit reached")).toBeInTheDocument();
  });

  it("lists another database when it is chosen", async () => {
    connect();
    fireEvent.change(await screen.findByLabelText("Database"), { target: { value: "crm" } });
    await waitFor(() => expect(api.discoverNewMongo).toHaveBeenLastCalledWith(URI, "crm"));
  });

  it("explains a failed connection and lets the names be typed", async () => {
    api.discoverNewMongo.mockRejectedValue(new ApiError("Authentication failed.", 502));
    api.importMongoCollections.mockResolvedValue({ created: [], failed: [] });
    connect();
    expect(await screen.findByText("Authentication failed.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /names yourself/ }));
    fireEvent.change(screen.getByLabelText("Database"), { target: { value: "shop" } });
    fireEvent.change(screen.getByLabelText("Collections"), { target: { value: "orders, items" } });
    fireEvent.click(screen.getByRole("button", { name: "Import 2 collections" }));
    await waitFor(() =>
      expect(api.importMongoCollections).toHaveBeenCalledWith({
        uri: URI,
        database: "shop",
        collections: ["orders", "items"],
      }),
    );
  });
});
