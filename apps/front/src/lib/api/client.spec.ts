import { ApiError } from "./api-error";
import { api } from "./client";

// Unit tests of change 261201-1412. Names come from
// openspec/changes/261201-1412-api-client/specs/api-client/spec.md.

const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function textResponse(
  status: number,
  text: string,
  contentType = "text/plain",
): Response {
  return new Response(text, {
    status,
    headers: { "Content-Type": contentType },
  });
}

/** An error response of the back app (`backend-error-handling.md` §4). */
function errorBody(
  status: number,
  fields: {
    message: string;
    errorCode: string;
    details?: unknown;
    debug?: unknown;
  },
) {
  return {
    success: false,
    data: null,
    statusCode: status,
    message: fields.message,
    ...(fields.details === undefined ? {} : { details: fields.details }),
    metadata: {
      timestamp: "2026-12-01T07:59:59.000Z",
      path: "/companies",
      errorCode: fields.errorCode,
      ...(fields.debug === undefined ? {} : { debug: fields.debug }),
    },
  };
}

/** A fetch that does not resolve. When its signal is aborted, it rejects with `signal.reason`. */
function waitingFetch(
  _input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  return new Promise((_resolve, reject) => {
    const signal = init?.signal;
    signal?.addEventListener("abort", () => reject(signal.reason), {
      once: true,
    });
  });
}

/** Gives the error of a call that must reject. */
async function rejection(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("The call did not reject.");
}

function requestOf(callIndex = 0): { url: string; init: RequestInit } {
  const [url, init] = fetchMock.mock.calls[callIndex];
  return { url: String(url), init: init ?? {} };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  vi.setSystemTime(new Date("2026-12-01T08:00:00.000Z"));
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("NEXT_PUBLIC_API_URL", "http://localhost:3000");
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("Request URL and headers", () => {
  beforeEach(() => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, { success: true, data: [], statusCode: 200 }),
    );
  });

  it("GET request with a query", async () => {
    await api.get("/vacancies", {
      query: { page: 2, tag: ["react", "node"], city: undefined },
    });

    const { url, init } = requestOf();
    expect(url).toBe(
      "http://localhost:3000/vacancies?page=2&tag=react&tag=node",
    );
    expect(init.method).toBe("GET");
    expect(new Headers(init.headers).get("Accept")).toBe("application/json");
    expect(init.body).toBeUndefined();
  });

  it("POST request with a body", async () => {
    await api.post("/companies", { name: "Acme" });

    const { url, init } = requestOf();
    expect(url).toBe("http://localhost:3000/companies");
    expect(init.method).toBe("POST");
    expect(init.body).toBe('{"name":"Acme"}');
    expect(new Headers(init.headers).get("Content-Type")).toBe(
      "application/json",
    );
  });

  it("Default base URL", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", undefined);

    await api.get("/vacancies");

    expect(requestOf().url).toBe("http://localhost:3000/vacancies");
  });

  it("Header of the call", async () => {
    await api.get("/vacancies", { headers: { Accept: "text/csv" } });

    expect(new Headers(requestOf().init.headers).get("Accept")).toBe(
      "text/csv",
    );
  });
});

describe("Data of a success response", () => {
  it("Data of a success response", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, {
        success: true,
        data: { id: 42, title: "Backend developer" },
        statusCode: 200,
      }),
    );

    await expect(api.get("/vacancies/42")).resolves.toEqual({
      id: 42,
      title: "Backend developer",
    });
  });

  it("Response with no content", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(api.delete("/vacancies/42")).resolves.toBeNull();
  });
});

describe("Error response", () => {
  it("Business error response", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(404, {
        success: false,
        data: null,
        statusCode: 404,
        message: "Vacancy 42 not found",
        metadata: {
          timestamp: "2026-12-01T07:59:59.000Z",
          path: "/vacancies/42",
          errorCode: "RESOURCE_NOT_FOUND",
        },
      }),
    );

    const error = await rejection(
      api.get("/vacancies/42", { query: { lang: "en" } }),
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: "RESOURCE_NOT_FOUND",
      status: 404,
      message: "Vacancy 42 not found",
      retryable: false,
      method: "GET",
      location: "/vacancies/42",
      timestamp: "2026-12-01T07:59:59.000Z",
      type: "ApiError",
      source: "http",
    });
    expect(error).not.toHaveProperty("details");
    expect(error).not.toHaveProperty("cause");
  });

  it("Validation error response", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        400,
        errorBody(400, {
          message: "The request data is not valid.",
          details: { validation: ["name must be a string"] },
          errorCode: "VALIDATION_FAILED",
        }),
      ),
    );

    const error = await rejection(api.post("/companies", { name: 1 }));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: "VALIDATION_FAILED",
      status: 400,
      details: { validation: ["name must be a string"] },
    });
  });

  it("Error response with an unknown code", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        409,
        errorBody(409, { message: "Conflict", errorCode: "NO_SUCH_CODE" }),
      ),
    );

    const error = await rejection(api.post("/companies", { name: "Acme" }));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: "RESOURCE_ALREADY_EXISTS",
      status: 409,
    });
  });

  it("Debug fields of the back app", async () => {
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

    const error = await rejection(api.post("/companies", { name: "Acme" }));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: "EXTERNAL_API_ERROR",
      retryable: true,
    });
    expect((error as ApiError).cause).toEqual({
      type: "CustomException",
      message: "The job aggregator failed",
      stack: "CustomException: The job aggregator failed",
      cause: { type: "Error", message: "connect ECONNREFUSED 10.0.0.5:443" },
    });
  });
});

describe("Response that is not an API response", () => {
  it("Error page of a proxy", async () => {
    fetchMock.mockResolvedValue(
      textResponse(502, "<html><body>Bad Gateway</body></html>", "text/html"),
    );

    const error = await rejection(api.post("/companies", { name: "Acme" }));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: "EXTERNAL_API_ERROR",
      status: 502,
      message: "An external service failed. Try again later.",
      retryable: true,
    });
  });

  it("Service not available", async () => {
    fetchMock.mockResolvedValue(textResponse(503, "Service Unavailable"));

    const error = await rejection(api.post("/companies", { name: "Acme" }));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: "SERVICE_UNAVAILABLE",
      status: 503,
      message: "The service is not available. Try again later.",
      retryable: true,
    });
  });

  it("Error status with no code", async () => {
    fetchMock.mockResolvedValue(textResponse(405, "Method Not Allowed"));

    const error = await rejection(
      api.put("/vacancies/42", { title: "Backend developer" }),
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: "BAD_REQUEST",
      status: 405,
      message: "The request is not valid.",
    });
  });

  it("Success status with a wrong body", async () => {
    fetchMock.mockResolvedValue(
      textResponse(200, "<html><body>Vacancies</body></html>", "text/html"),
    );

    const error = await rejection(api.get("/vacancies"));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: "INTERNAL_SERVER_ERROR",
      status: 200,
      message: "Sorry, something bad happened. Try again.",
    });
  });
});

describe("Network error", () => {
  it("No connection to the server", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    const error = await rejection(api.post("/companies", { name: "Acme" }));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: "NETWORK_ERROR",
      status: 0,
      message: "Cannot reach the server. Try again later.",
      retryable: true,
    });
    expect((error as ApiError).cause).toEqual({
      type: "TypeError",
      message: "Failed to fetch",
    });
  });
});

describe("Timeout of an attempt", () => {
  it("Server does not answer in time", async () => {
    fetchMock.mockImplementation(waitingFetch);

    const result = rejection(api.post("/companies", { name: "Acme" }));
    await vi.advanceTimersByTimeAsync(30_000);
    const error = await result;

    expect(requestOf().init.signal?.aborted).toBe(true);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: "TIMEOUT",
      status: 0,
      message: "The request took too long. Try again later.",
      retryable: true,
    });
  });

  it("Time limit of the call", async () => {
    fetchMock.mockImplementation(waitingFetch);

    const result = rejection(
      api.post("/companies", { name: "Acme" }, { timeoutMs: 5000 }),
    );
    await vi.advanceTimersByTimeAsync(5000);
    const error = await result;

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: "TIMEOUT" });
  });
});

describe("Cancel by the caller", () => {
  it("Cancel during a request", async () => {
    fetchMock.mockImplementation(waitingFetch);
    const controller = new AbortController();

    const result = rejection(
      api.get("/vacancies", { signal: controller.signal }),
    );
    controller.abort();
    const error = await result;

    expect(error).toMatchObject({ name: "AbortError" });
    expect(error).not.toBeInstanceOf(ApiError);
  });

  it("Signal that is already aborted", async () => {
    const controller = new AbortController();
    controller.abort();

    const error = await rejection(
      api.get("/vacancies", { signal: controller.signal }),
    );

    expect(error).toMatchObject({ name: "AbortError" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
