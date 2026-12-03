// @vitest-environment jsdom
import { getConnectionStatus, setServerReachable } from "./connection-status";

// Unit tests of change 261203-1044. Names come from
// openspec/changes/261203-1044-connection-banner/specs/front-error-ui/spec.md.

let online = true;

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

describe("Connection status", () => {
  it("Offline browser", () => {
    online = false;

    expect(getConnectionStatus()).toBe("offline");
  });

  it("Server does not answer", () => {
    setServerReachable(false);

    expect(getConnectionStatus()).toBe("server-unreachable");
  });

  it("Server answers again", () => {
    setServerReachable(false);

    setServerReachable(true);

    expect(getConnectionStatus()).toBe("online");
  });

  it("No server flag while offline", () => {
    online = false;

    setServerReachable(false);
    online = true;

    expect(getConnectionStatus()).toBe("online");
  });
});
