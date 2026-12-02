// @vitest-environment jsdom
import {
  QueryClientProvider,
  useMutation,
  type QueryClient,
} from "@tanstack/react-query";
import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { ApiError } from "./api/api-error";
import { getQueryClient, makeQueryClient } from "./query-client";
import { TestComponent } from "./query-test-utils";

// Unit tests of change 261201-1415. Names come from
// openspec/changes/261201-1415-react-query/specs/query-cache/spec.md.

const START = new Date("2026-12-01T08:00:00.000Z").getTime();
let client: QueryClient;

function inProvider(children: ReactNode) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

/** `count` test components with the same key. The keys keep the first one mounted. */
function testComponents(count: number, queryFn: () => Promise<unknown>) {
  return Array.from({ length: count }, (_, index) => (
    <TestComponent key={index} queryFn={queryFn} />
  ));
}

function serviceUnavailable(): ApiError {
  return new ApiError({
    code: "SERVICE_UNAVAILABLE",
    status: 503,
    message: "The service is not available. Try again later.",
    timestamp: "2026-12-01T08:00:00.000Z",
    method: "GET",
    location: "/vacancies",
  });
}

beforeEach(() => {
  // Only the clock is fake: React Query reads `Date.now()` for the age of the data.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(START);
  client = makeQueryClient();
});

afterEach(() => {
  client.clear();
  vi.useRealTimers();
});

describe("Query client defaults", () => {
  it("No retry of a query", async () => {
    const queryFn = vi.fn().mockRejectedValue(serviceUnavailable());

    render(inProvider(<TestComponent queryFn={queryFn} />));

    expect(
      await screen.findByText("The service is not available. Try again later."),
    ).toBeDefined();
    expect(queryFn).toHaveBeenCalledTimes(1);
  });

  it("No retry of a mutation", async () => {
    const mutationFn = vi.fn().mockRejectedValue(serviceUnavailable());
    const { result } = renderHook(() => useMutation({ mutationFn }), {
      wrapper: ({ children }) => inProvider(children),
    });

    act(() => result.current.mutate(undefined));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(mutationFn).toHaveBeenCalledTimes(1);
  });

  it("Fresh data for 60 seconds", async () => {
    const queryFn = vi.fn().mockResolvedValue("Backend developer");
    const { rerender } = render(inProvider(testComponents(1, queryFn)));
    await screen.findByText("Backend developer");

    vi.setSystemTime(START + 30_000);
    rerender(inProvider(testComponents(2, queryFn)));
    await act(async () => {});

    expect(screen.getAllByText("Backend developer")).toHaveLength(2);
    expect(queryFn).toHaveBeenCalledTimes(1);
  });

  it("Old data after 60 seconds", async () => {
    const queryFn = vi.fn().mockResolvedValue("Backend developer");
    const { rerender } = render(inProvider(testComponents(1, queryFn)));
    await screen.findByText("Backend developer");

    vi.setSystemTime(START + 61_000);
    rerender(inProvider(testComponents(2, queryFn)));

    expect(screen.getAllByText("Backend developer")).toHaveLength(2);
    await waitFor(() => expect(queryFn).toHaveBeenCalledTimes(2));
  });
});

describe("Query client of each side", () => {
  it("Same client in the browser", () => {
    expect(getQueryClient()).toBe(getQueryClient());
  });
});
