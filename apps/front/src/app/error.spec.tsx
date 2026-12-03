// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import ErrorPage from "./error";

// Unit test of change 261203-1042. The names come from
// openspec/changes/261203-1042-error-screens/specs/front-error-ui/spec.md.

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Page error file", () => {
  it("Error of a page", () => {
    const retry = vi.fn();
    render(
      <ErrorPage
        error={new TypeError("data.map is not a function")}
        retry={retry}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(
      screen.getByRole("heading", { name: "Something went wrong." }),
    ).toBeDefined();
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
