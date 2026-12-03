// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react";
import { setServerReachable } from "@/lib/connection-status";
import { ConnectionBanner } from "./connection-banner";

// Unit tests of change 261203-1044. Names come from
// openspec/changes/261203-1044-connection-banner/specs/front-error-ui/spec.md.

let online = true;

/** The browser changes `navigator.onLine`, then fires the event. */
function goOnline(value: boolean): void {
  online = value;
  window.dispatchEvent(new Event(value ? "online" : "offline"));
}

beforeEach(() => {
  online = true;
  vi.spyOn(navigator, "onLine", "get").mockImplementation(() => online);
  setServerReachable(true);
});

afterEach(() => {
  online = true;
  setServerReachable(true);
  vi.restoreAllMocks();
});

describe("Connection banner", () => {
  it("Banner when offline", () => {
    render(<ConnectionBanner />);

    act(() => goOnline(false));

    expect(screen.getByRole("status").textContent).toBe(
      "You are offline. Some data can be old.",
    );
  });

  it("Banner when the server does not answer", () => {
    render(<ConnectionBanner />);

    act(() => setServerReachable(false));

    expect(screen.getByRole("status").textContent).toBe(
      "Cannot reach the server. Try again later.",
    );
  });

  it("No banner when online", () => {
    online = false;
    render(<ConnectionBanner />);
    expect(screen.getByRole("status")).toBeDefined();

    act(() => goOnline(true));

    expect(screen.queryByRole("status")).toBeNull();
  });
});
