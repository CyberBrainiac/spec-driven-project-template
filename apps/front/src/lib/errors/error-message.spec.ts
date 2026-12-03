import { ApiError } from "@/lib/api";
import type { ErrorCode } from "@repo/shared";
import { getErrorMessage } from "./error-message";

// Unit tests of change 261203-1043. Names come from
// openspec/changes/261203-1043-error-messages/specs/front-error-ui/spec.md.

function apiError(status: number, code: ErrorCode, message: string): ApiError {
  return new ApiError({
    code,
    status,
    message,
    timestamp: "2026-12-03T08:00:00.000Z",
    method: "GET",
    location: "/vacancies/42",
  });
}

describe("Error message for the customer", () => {
  it("Message of a client error", () => {
    const error = apiError(404, "RESOURCE_NOT_FOUND", "Vacancy 42 not found");

    expect(getErrorMessage(error)).toBe("Vacancy 42 not found");
  });

  it("Message of a network error", () => {
    const error = apiError(
      0,
      "NETWORK_ERROR",
      "Cannot reach the server. Try again later.",
    );

    expect(getErrorMessage(error)).toBe(
      "Cannot reach the server. Try again later.",
    );
  });

  it("Message of a server error", () => {
    const error = apiError(
      503,
      "SERVICE_UNAVAILABLE",
      "Redis connection refused",
    );

    expect(getErrorMessage(error)).toBe(
      "The service is not available. Try again later.",
    );
  });

  it("Message of a bug", () => {
    expect(getErrorMessage(new TypeError("data.map is not a function"))).toBe(
      "Sorry, something bad happened. Try again.",
    );
    expect(getErrorMessage("boom")).toBe(
      "Sorry, something bad happened. Try again.",
    );
  });
});
