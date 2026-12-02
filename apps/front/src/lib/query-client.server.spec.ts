import { getQueryClient } from "./query-client";

// Unit test of change 261201-1415 in the environment `node` (no `window`).
// Names come from openspec/changes/261201-1415-react-query/specs/query-cache/spec.md.

describe("Query client of each side", () => {
  it("New client on the server", () => {
    expect(typeof window).toBe("undefined");

    expect(getQueryClient()).not.toBe(getQueryClient());
  });
});
