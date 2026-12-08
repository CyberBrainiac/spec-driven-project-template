import { ApiError } from "./api-error";
import { api } from "./client";
import { errorBody, jsonResponse, rejection, waitingFetch } from "./test-utils";

// Unit tests of change 261201-1413. Names come from
// openspec/specs/api-client/spec.md.

const fetchMock = vi.fn<typeof fetch>();

/** A fetch that resolves with the response after `ms` milliseconds. */
function fetchAfter(ms: number, response: Response): typeof fetch {
  return () =>
    new Promise((resolve) => {
      setTimeout(() => resolve(response), ms);
    });
}

/** The arguments of the one call of a console method. */
function argsOf(method: "warn" | "error"): unknown[] {
  const spy = vi.mocked(console[method]);
  expect(spy).toHaveBeenCalledTimes(1);
  return spy.mock.calls[0];
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  vi.setSystemTime(new Date("2026-12-01T08:00:00.000Z"));
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("NEXT_PUBLIC_API_URL", "http://localhost:3000");
  vi.spyOn(console, "debug").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  fetchMock.mockReset();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("Log of a failed call", () => {
  it("Log of a client error", async () => {
    fetchMock.mockImplementation(
      fetchAfter(
        120,
        jsonResponse(
          404,
          errorBody(404, {
            message: "Vacancy 42 not found",
            errorCode: "RESOURCE_NOT_FOUND",
          }),
        ),
      ),
    );

    const result = rejection(
      api.get("/vacancies/42", { query: { lang: "en" } }),
    );
    await vi.advanceTimersByTimeAsync(120);
    await result;

    const [line, entry] = argsOf("warn");
    expect(line).toBe(
      '[api] GET /vacancies/42 → 404 RESOURCE_NOT_FOUND "Vacancy 42 not found" (1 attempt, 120 ms)',
    );
    expect(entry).toMatchObject({
      code: "RESOURCE_NOT_FOUND",
      status: 404,
      method: "GET",
      location: "/vacancies/42",
      attempts: 1,
      durationMs: 120,
    });
    expect(entry).not.toBeInstanceOf(Error);
    expect(entry).not.toHaveProperty("details");
    expect(entry).not.toHaveProperty("cause");
    expect(console.error).not.toHaveBeenCalled();
  });

  // Change 261208-1521.
  it("Log with the request ID", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        404,
        errorBody(404, {
          message: "Vacancy 42 not found",
          errorCode: "RESOURCE_NOT_FOUND",
          requestId: "edge-7f3a9c21",
        }),
      ),
    );

    const error = await rejection(api.get("/vacancies/42"));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ requestId: "edge-7f3a9c21" });
    const [, entry] = argsOf("warn");
    expect(entry).toMatchObject({ requestId: "edge-7f3a9c21" });
  });

  it("Log of a server error", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        500,
        errorBody(500, {
          message: "Sorry, something bad happened. Try again.",
          errorCode: "INTERNAL_SERVER_ERROR",
        }),
      ),
    );

    await rejection(api.get("/vacancies"));

    const [line] = argsOf("error");
    expect(line).toMatch(
      /^\[api\] GET \/vacancies → 500 INTERNAL_SERVER_ERROR/,
    );
  });

  it("Log of a network error", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await rejection(api.post("/companies", { name: "Acme" }));

    const [line, entry] = argsOf("error");
    expect(line).toBe(
      '[api] POST /companies → NETWORK_ERROR "Cannot reach the server. Try again later." (1 attempt, 0 ms)',
    );
    expect(entry).toMatchObject({
      status: 0,
      cause: { type: "TypeError", message: "Failed to fetch" },
    });
  });

  it("Log with the debug fields", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        502,
        errorBody(502, {
          message: "The job aggregator failed",
          errorCode: "EXTERNAL_API_ERROR",
          debug: {
            exceptionType: "CustomException",
            stackTrace: "CustomException: The job aggregator failed",
            cause: {
              type: "Error",
              message: "connect ECONNREFUSED 10.0.0.5:443",
            },
          },
        }),
      ),
    );

    await rejection(api.post("/companies", { name: "Acme" }));

    const [, entry] = argsOf("error");
    expect(entry).toMatchObject({
      cause: { stack: "CustomException: The job aggregator failed" },
    });
  });

  it("No log for a success", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, { success: true, data: [], statusCode: 200 }),
    );

    await api.get("/vacancies");

    expect(console.warn).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("No log for a cancel", async () => {
    fetchMock.mockImplementation(waitingFetch);
    const controller = new AbortController();

    const result = rejection(
      api.get("/vacancies", { signal: controller.signal }),
    );
    controller.abort();
    const error = await result;

    expect(error).toMatchObject({ name: "AbortError" });
    expect(console.warn).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });
});

describe("Log without secrets", () => {
  it("Query, headers and body not in the log", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        400,
        errorBody(400, {
          message: "The request data is not valid.",
          errorCode: "VALIDATION_FAILED",
        }),
      ),
    );

    await rejection(
      api.post(
        "/companies",
        { name: "Acme", email: "hr@acme.example" },
        { query: { token: "abc123" }, headers: { "X-Api-Key": "secret-key" } },
      ),
    );

    const logged = JSON.stringify(argsOf("warn"));
    expect(logged).not.toContain("abc123");
    expect(logged).not.toContain("secret-key");
    expect(logged).not.toContain("hr@acme.example");
  });
});

describe("Safe log", () => {
  it("Console that throws", async () => {
    vi.mocked(console.warn).mockImplementation(() => {
      throw new Error("console broken");
    });
    fetchMock.mockResolvedValue(
      jsonResponse(
        404,
        errorBody(404, {
          message: "Vacancy 42 not found",
          errorCode: "RESOURCE_NOT_FOUND",
        }),
      ),
    );

    const error = await rejection(api.get("/vacancies/42"));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: "RESOURCE_NOT_FOUND" });
  });
});
