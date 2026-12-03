import { getConnectionStatus, setServerReachable } from "./connection-status";

// Unit test of change 261203-1044 on the Next server (environment `node`, no `window`).
// The name comes from openspec/changes/261203-1044-connection-banner/specs/front-error-ui/spec.md.

describe("Connection status", () => {
  it("Status on the Next server", () => {
    setServerReachable(false);

    expect(getConnectionStatus()).toBe("online");
  });
});
