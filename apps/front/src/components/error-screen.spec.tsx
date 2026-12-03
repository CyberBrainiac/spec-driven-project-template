// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { ErrorScreen } from "./error-screen";

// Unit tests of change 261203-1042. Names come from
// openspec/changes/261203-1042-error-screens/specs/front-error-ui/spec.md.

/** "The test bug": a new error in each test. */
function testBug(): TypeError {
  return new TypeError("data.map is not a function");
}

/** "The test server error": an error of the Next server, as `error.tsx` gets it in production. */
function testServerError(): Error {
  return Object.assign(
    new Error("An error occurred in the Server Components render."),
    { digest: "2853510237" },
  );
}

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Error screen", () => {
  it("Screen of a bug", () => {
    render(<ErrorScreen error={testBug()} retry={vi.fn()} />);

    expect(
      screen.getByRole("heading", { name: "Something went wrong." }),
    ).toBeDefined();
    expect(screen.getByRole("button", { name: "Try again" })).toBeDefined();
    expect(
      screen
        .getByRole("link", { name: "Go to the home page" })
        .getAttribute("href"),
    ).toBe("/");
    expect(screen.queryByText(/data\.map is not a function/)).toBeNull();
    expect(screen.queryByText(/TypeError/)).toBeNull();
  });

  it("Try again", () => {
    const retry = vi.fn();
    render(<ErrorScreen error={testBug()} retry={retry} />);

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("Error ID of a Next server error", () => {
    render(<ErrorScreen error={testServerError()} retry={vi.fn()} />);

    expect(screen.getByText("Error ID: 2853510237")).toBeDefined();
    expect(
      screen.queryByText(/An error occurred in the Server Components render/),
    ).toBeNull();
  });
});

describe("Error screen report", () => {
  it("Report of a render error", () => {
    render(<ErrorScreen error={testBug()} retry={vi.fn()} />);

    expect(console.error).toHaveBeenCalledTimes(1);
    expect(vi.mocked(console.error).mock.calls[0][0]).toMatch(
      /^\[boundary\] TypeError: data\.map is not a function/,
    );
  });

  it("No second entry after a new render", () => {
    const bug = testBug();
    const { rerender } = render(<ErrorScreen error={bug} retry={vi.fn()} />);

    rerender(<ErrorScreen error={bug} retry={vi.fn()} />);

    expect(console.error).toHaveBeenCalledTimes(1);
  });
});
