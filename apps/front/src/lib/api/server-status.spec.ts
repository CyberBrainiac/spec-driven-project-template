// @vitest-environment jsdom
import { getConnectionStatus, setServerReachable } from "../connection-status";
import { ApiError } from "./api-error";
import { api } from "./client";
import { errorBody, jsonResponse, rejection, waitingFetch } from "./test-utils";

// Unit tests of change 261203-1044. Names come from
// openspec/changes/261203-1044-connection-banner/specs/api-client/spec.md.

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  setServerReachable(true);
});

afterEach(() => {
  setServerReachable(true);
  fetchMock.mockReset();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("Server status of a call", () => {
  it("Network error sets the server unreachable", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    const error = await rejection(api.get("/vacancies", { retry: false }));

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).code).toBe("NETWORK_ERROR");
    expect(getConnectionStatus()).toBe("server-unreachable");
  });

  it("Error response sets the server reachable", async () => {
    setServerReachable(false);
    fetchMock.mockResolvedValue(
      jsonResponse(
        404,
        errorBody(404, {
          message: "Vacancy 42 not found",
          errorCode: "RESOURCE_NOT_FOUND",
        }),
      ),
    );

    await rejection(api.get("/vacancies/42"));

    expect(getConnectionStatus()).toBe("online");
  });

  it("Success sets the server reachable", async () => {
    setServerReachable(false);
    fetchMock.mockResolvedValue(
      jsonResponse(200, { success: true, data: [], statusCode: 200 }),
    );

    await api.get("/vacancies");

    expect(getConnectionStatus()).toBe("online");
  });

  it("Timeout keeps the server status", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    fetchMock.mockImplementation(waitingFetch);

    const result = rejection(
      api.get("/vacancies", { retry: false, timeoutMs: 1000 }),
    );
    await vi.advanceTimersByTimeAsync(1000);
    const error = await result;

    expect((error as ApiError).code).toBe("TIMEOUT");
    expect(getConnectionStatus()).toBe("online");
  });
});
