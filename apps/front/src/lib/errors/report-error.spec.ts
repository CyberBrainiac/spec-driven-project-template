// @vitest-environment jsdom
import { api, ApiError } from "@/lib/api";
import { errorBody, jsonResponse, rejection } from "@/lib/api/test-utils";
import {
  markErrorReported,
  reportClientError,
  toClientErrorReport,
} from "@/lib/errors";

// Unit tests of change 261203-1041. Names come from
// openspec/changes/261203-1041-error-report/specs/front-logging/spec.md.

/** "The test bug": a new error in each test. */
function testBug(): TypeError {
  return new TypeError("data.map is not a function");
}

/** "The test API error" of the shared data. */
function testApiError(): ApiError {
  return new ApiError({
    code: "RESOURCE_NOT_FOUND",
    status: 404,
    message: "Vacancy 42 not found",
    timestamp: "2026-12-03T08:00:00.000Z",
    method: "GET",
    location: "/vacancies/42",
  });
}

/** An error of the Next server, as `error.tsx` gets it in production. */
function serverError(): Error {
  return Object.assign(
    new Error("An error occurred in the Server Components render."),
    { digest: "2853510237" },
  );
}

beforeEach(() => {
  window.history.pushState({}, "", "/vacancies?page=2#top");
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Client error report", () => {
  it("Report of an Error", () => {
    const report = toClientErrorReport(testBug(), "window.error");

    expect(report).toMatchObject({
      source: "window.error",
      name: "TypeError",
      message: "data.map is not a function",
      path: "/vacancies",
    });
    expect(typeof report.stack).toBe("string");
    expect(new Date(report.time).toISOString()).toBe(report.time);
    expect(report).not.toHaveProperty("api");
    expect(report).not.toHaveProperty("digest");
  });

  it("Report of a value that is not an Error", () => {
    const report = toClientErrorReport("boom", "unhandledrejection");

    expect(report).toMatchObject({ name: "UnknownError", message: "boom" });
    expect(report).not.toHaveProperty("stack");
  });

  it("Report of an API error", () => {
    const report = toClientErrorReport(testApiError(), "boundary");

    expect(report).toMatchObject({
      name: "ApiError",
      message: "Vacancy 42 not found",
    });
    expect(report.api).toEqual({
      method: "GET",
      location: "/vacancies/42",
      status: 404,
      code: "RESOURCE_NOT_FOUND",
    });
  });

  it("Report with a digest", () => {
    const report = toClientErrorReport(serverError(), "boundary");

    expect(report.digest).toBe("2853510237");
  });
});

describe("Entry of a front error", () => {
  it("Entry of an uncaught error", () => {
    reportClientError(testBug(), "window.error");

    expect(console.error).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledWith(
      "[window.error] TypeError: data.map is not a function on /vacancies",
      expect.objectContaining({
        source: "window.error",
        name: "TypeError",
        message: "data.map is not a function",
        path: "/vacancies",
      }),
    );
  });

  it("Entry of a handled error", () => {
    reportClientError(
      new DOMException("Write permission denied.", "NotAllowedError"),
      "handled",
    );

    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(
      "[handled] NotAllowedError: Write permission denied. on /vacancies",
      expect.objectContaining({ source: "handled", name: "NotAllowedError" }),
    );
    expect(console.error).not.toHaveBeenCalled();
  });

  it("Entry with a digest", () => {
    reportClientError(serverError(), "boundary");

    expect(console.error).toHaveBeenCalledWith(
      "[boundary] Error: An error occurred in the Server Components render. (digest 2853510237) on /vacancies",
      expect.objectContaining({ source: "boundary", digest: "2853510237" }),
    );
  });
});

describe("One entry for each error", () => {
  it("Same error reported 2 times", () => {
    const bug = testBug();

    reportClientError(bug, "query");
    reportClientError(bug, "boundary");

    expect(console.error).toHaveBeenCalledTimes(1);
  });

  it("Failed call that reaches an error boundary", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(
        jsonResponse(
          404,
          errorBody(404, {
            message: "Vacancy 42 not found",
            errorCode: "RESOURCE_NOT_FOUND",
          }),
        ),
      ),
    );

    const error = await rejection(api.get("/vacancies/42"));
    reportClientError(error, "boundary");

    expect(error).toBeInstanceOf(ApiError);
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.error).not.toHaveBeenCalled();
  });

  it("New error with the same text", () => {
    reportClientError(testBug(), "window.error");
    reportClientError(testBug(), "window.error");

    expect(console.error).toHaveBeenCalledTimes(2);
  });
});

describe("No entry for a cancel or noise", () => {
  it("No entry for a cancel", () => {
    reportClientError(
      new DOMException("The operation was aborted.", "AbortError"),
      "unhandledrejection",
    );

    expect(console.warn).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("No entry for noise", () => {
    const fromExtension = new Error("Cannot read the page");
    fromExtension.stack =
      "Error: Cannot read the page\n    at chrome-extension://abc/content.js:1:1";

    reportClientError(
      new Error(
        "ResizeObserver loop completed with undelivered notifications.",
      ),
      "window.error",
    );
    reportClientError("Script error.", "window.error");
    reportClientError(fromExtension, "window.error");

    expect(console.error).not.toHaveBeenCalled();
  });
});

describe("Safe report", () => {
  it("Console failure", () => {
    vi.mocked(console.error).mockImplementation(() => {
      throw new Error("The console is broken.");
    });

    expect(() => reportClientError(testBug(), "window.error")).not.toThrow();
  });

  it("Value with no text", () => {
    expect(() =>
      reportClientError(Object.create(null), "unhandledrejection"),
    ).not.toThrow();
    expect(() => markErrorReported(Object.create(null))).not.toThrow();
  });
});
