// @vitest-environment jsdom
import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { api } from "@/lib/api";
import { waitingFetch } from "@/lib/api/test-utils";
import { getQueryClient, makeQueryClient } from "@/lib/query-client";
import { TestComponent } from "@/lib/query-test-utils";
import { Providers } from "./providers";

// Unit tests of change 261201-1415. Names come from
// openspec/changes/261201-1415-react-query/specs/query-cache/spec.md.

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("NEXT_PUBLIC_API_URL", "http://localhost:3000");
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  // Providers uses the one client of the browser: empty it for the next test.
  getQueryClient().clear();
  fetchMock.mockReset();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("Query provider", () => {
  it("Query inside the provider", async () => {
    render(
      <Providers>
        <TestComponent queryFn={async () => "Backend developer"} />
      </Providers>,
    );

    expect(await screen.findByText("Backend developer")).toBeDefined();
  });
});

describe("Cancel of an unused query", () => {
  it("Cancel when the component unmounts", async () => {
    fetchMock.mockImplementation(waitingFetch);
    const { unmount } = render(
      <QueryClientProvider client={makeQueryClient()}>
        <TestComponent
          queryFn={({ signal }) => api.get("/vacancies", { signal })}
        />
      </QueryClientProvider>,
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    unmount();
    // Give the API layer time to write a log entry, if it writes one.
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(fetchMock.mock.calls[0][1]?.signal?.aborted).toBe(true);
    expect(console.warn).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });
});
