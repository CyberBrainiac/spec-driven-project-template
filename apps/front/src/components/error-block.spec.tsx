// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { ApiError } from "@/lib/api";
import { ErrorBlock } from "./error-block";

// Unit tests of change 261203-1043. Names come from
// openspec/changes/261203-1043-error-messages/specs/front-error-ui/spec.md.

/** "The not found error" of the shared data. */
function notFoundError(): ApiError {
  return new ApiError({
    code: "RESOURCE_NOT_FOUND",
    status: 404,
    message: "Vacancy 42 not found",
    timestamp: "2026-12-03T08:00:00.000Z",
    method: "GET",
    location: "/vacancies/42",
  });
}

describe("Error block", () => {
  it("Block of a failed query", () => {
    const onRetry = vi.fn();
    render(<ErrorBlock error={notFoundError()} onRetry={onRetry} />);

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(screen.getByRole("alert").textContent).toContain(
      "Vacancy 42 not found",
    );
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("Block with no retry", () => {
    render(<ErrorBlock error={notFoundError()} />);

    expect(screen.getByRole("alert").textContent).toContain(
      "Vacancy 42 not found",
    );
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("Block of a bug", () => {
    render(<ErrorBlock error={new TypeError("data.map is not a function")} />);

    expect(screen.getByRole("alert").textContent).toContain(
      "Sorry, something bad happened. Try again.",
    );
    expect(screen.queryByText(/data\.map is not a function/)).toBeNull();
  });
});
