import { toClientErrorReport } from "./report-error";

// Unit test of change 261203-1041 on the Next server (environment `node`, no `window`).
// The name comes from openspec/changes/261203-1041-error-report/specs/front-logging/spec.md.

describe("Client error report", () => {
  it("Report on the Next server", () => {
    const report = toClientErrorReport(
      new TypeError("data.map is not a function"),
      "handled",
    );

    expect(report).not.toHaveProperty("path");
  });
});
