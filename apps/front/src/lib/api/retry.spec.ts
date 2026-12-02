import { ApiError } from "./api-error";
import { api } from "./client";
import { errorBody, jsonResponse, rejection, waitingFetch } from "./test-utils";

// Unit tests of change 261201-1414. Names come from
// openspec/changes/261201-1414-api-retry/specs/api-client/spec.md.

const START = new Date("2026-12-01T08:00:00.000Z").getTime();
const fetchMock = vi.fn<typeof fetch>();
/** The fake time of each `fetch` call, in ms from the start of the test. */
let attemptStarts: number[] = [];

type Step = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

/** Each `fetch` call runs the next step. The last step repeats. */
function fetchSteps(...steps: Step[]): void {
  fetchMock.mockImplementation((input, init) => {
    const step = steps[Math.min(attemptStarts.length, steps.length - 1)];
    attemptStarts.push(Date.now() - START);
    return step(input, init);
  });
}

/** "A 503 response": the text body `Service Unavailable`, with an optional `Retry-After`. */
const unavailable =
  (retryAfter?: string): Step =>
  async () =>
    new Response("Service Unavailable", {
      status: 503,
      headers: {
        "Content-Type": "text/plain",
        ...(retryAfter === undefined ? {} : { "Retry-After": retryAfter }),
      },
    });

const tooManyRequests =
  (retryAfter: string): Step =>
  async () =>
    new Response(
      JSON.stringify(
        errorBody(429, {
          message: "Too many requests. Try again later.",
          errorCode: "TOO_MANY_REQUESTS",
        }),
      ),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Retry-After": retryAfter,
        },
      },
    );

const success =
  (status = 200): Step =>
  async () =>
    jsonResponse(status, { success: true, data: [], statusCode: status });

const networkError: Step = async () => {
  throw new TypeError("Failed to fetch");
};

beforeEach(() => {
  attemptStarts = [];
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  vi.setSystemTime(START);
  vi.stubGlobal("fetch", fetchMock);
  // The tests run as in the browser.
  vi.stubGlobal("window", {});
  vi.stubEnv("NEXT_PUBLIC_API_URL", "http://localhost:3000");
  vi.spyOn(Math, "random").mockReturnValue(0);
  vi.spyOn(console, "debug").mockImplementation(() => {});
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

describe("Retry of a retryable error", () => {
  it("Retry after a network error", async () => {
    fetchSteps(networkError, networkError, success());

    const result = api.get("/vacancies");
    await vi.advanceTimersByTimeAsync(3000);

    await expect(result).resolves.toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("Last retry fails", async () => {
    fetchSteps(unavailable());

    const result = rejection(api.get("/vacancies"));
    await vi.advanceTimersByTimeAsync(7000);
    const error = await result;

    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: "SERVICE_UNAVAILABLE" });
  });

  it("No retry of a client error", async () => {
    fetchSteps(async () =>
      jsonResponse(
        404,
        errorBody(404, {
          message: "Vacancy 42 not found",
          errorCode: "RESOURCE_NOT_FOUND",
        }),
      ),
    );

    await rejection(api.get("/vacancies/42"));

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("No retry of an internal server error", async () => {
    fetchSteps(async () =>
      jsonResponse(
        500,
        errorBody(500, {
          message: "Sorry, something bad happened. Try again.",
          errorCode: "INTERNAL_SERVER_ERROR",
        }),
      ),
    );

    await rejection(api.get("/vacancies"));

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("Retry after a timeout", async () => {
    fetchSteps(waitingFetch, success());

    const result = api.get("/vacancies");
    await vi.advanceTimersByTimeAsync(30_000);
    await vi.advanceTimersByTimeAsync(1000);

    await expect(result).resolves.toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("Retry count of a method", () => {
  it("No retry of a POST", async () => {
    fetchSteps(unavailable());

    await rejection(api.post("/companies", { name: "Acme" }));

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("Retry of a POST on request", async () => {
    fetchSteps(unavailable(), success(201));

    const result = api.post("/companies", { name: "Acme" }, { retry: true });
    await vi.advanceTimersByTimeAsync(1000);
    await result;

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("Retry turned off", async () => {
    fetchSteps(unavailable());

    await rejection(api.get("/vacancies", { retry: false }));

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("Own retry count", async () => {
    fetchSteps(unavailable());

    const result = rejection(api.get("/vacancies", { retry: 1 }));
    await vi.advanceTimersByTimeAsync(7000);
    await result;

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("Wait before a retry", () => {
  it("Waits grow", async () => {
    fetchSteps(unavailable());

    const result = rejection(api.get("/vacancies"));
    await vi.advanceTimersByTimeAsync(7000);
    await result;

    expect(attemptStarts).toEqual([0, 1000, 3000, 7000]);
  });

  it("Random part of the wait", async () => {
    vi.mocked(Math.random).mockReturnValue(0.5);
    fetchSteps(unavailable(), success());

    const result = api.get("/vacancies");
    await vi.advanceTimersByTimeAsync(1125);
    await result;

    expect(attemptStarts).toEqual([0, 1125]);
  });
});

describe("Wait of Retry-After", () => {
  it("Retry-After in seconds", async () => {
    fetchSteps(tooManyRequests("30"), success());

    const result = api.get("/vacancies");
    await vi.advanceTimersByTimeAsync(30_000);
    await result;

    expect(attemptStarts).toEqual([0, 30_000]);
  });

  it("Retry-After as a date", async () => {
    fetchSteps(unavailable("Tue, 01 Dec 2026 08:00:05 GMT"), success());

    const result = api.get("/vacancies");
    await vi.advanceTimersByTimeAsync(5000);
    await result;

    expect(attemptStarts).toEqual([0, 5000]);
  });

  it("Long Retry-After in the browser", async () => {
    fetchSteps(unavailable("3600"), success());

    const result = api.get("/vacancies");
    await vi.advanceTimersByTimeAsync(3_600_000);
    await result;

    expect(attemptStarts).toEqual([0, 3_600_000]);
  });

  it("Long Retry-After on the server", async () => {
    vi.stubGlobal("window", undefined);
    fetchSteps(tooManyRequests("30"), success());

    const error = await rejection(api.get("/vacancies"));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: "TOO_MANY_REQUESTS",
      retryAfterMs: 30_000,
    });
  });

  it("Short Retry-After on the server", async () => {
    vi.stubGlobal("window", undefined);
    fetchSteps(unavailable("5"), success());

    const result = api.get("/vacancies");
    await vi.advanceTimersByTimeAsync(5000);
    await result;

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(attemptStarts).toEqual([0, 5000]);
  });

  it("Retry-After that is not valid", async () => {
    fetchSteps(unavailable("soon"), success());

    const result = api.get("/vacancies");
    await vi.advanceTimersByTimeAsync(1000);
    await result;

    expect(attemptStarts).toEqual([0, 1000]);
  });
});

describe("Cancel during a wait", () => {
  it("Cancel during a wait", async () => {
    fetchSteps(unavailable(), success());
    const controller = new AbortController();

    const result = rejection(
      api.get("/vacancies", { signal: controller.signal }),
    );
    await vi.advanceTimersByTimeAsync(500);
    controller.abort();
    await vi.advanceTimersByTimeAsync(1000);
    const error = await result;

    expect(error).toMatchObject({ name: "AbortError" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(console.warn).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });
});

describe("Log of a retried call", () => {
  it("One log entry after the retries", async () => {
    fetchSteps(unavailable());

    const result = rejection(api.get("/vacancies"));
    await vi.advanceTimersByTimeAsync(7000);
    await result;

    expect(console.error).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledWith(
      '[api] GET /vacancies → 503 SERVICE_UNAVAILABLE "The service is not available. Try again later." (4 attempts, 7000 ms)',
      expect.any(Object),
    );
  });

  it("Debug line for each retry", async () => {
    vi.stubEnv("NODE_ENV", "development");
    fetchSteps(networkError, success());

    const result = api.get("/vacancies");
    await vi.advanceTimersByTimeAsync(1000);
    await result;

    expect(console.debug).toHaveBeenCalledTimes(1);
    expect(console.debug).toHaveBeenCalledWith(
      "[api] GET /vacancies → NETWORK_ERROR, retry 1 of 3 in 1000 ms",
    );
    expect(console.warn).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });
});
