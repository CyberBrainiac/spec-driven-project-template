import { logger } from "./logger";

// Unit tests of change 261201-1413. Names come from
// openspec/changes/261201-1413-api-error-log/specs/front-logging/spec.md.

beforeEach(() => {
  vi.spyOn(console, "debug").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("Logger levels", () => {
  it("Debug line in development", () => {
    vi.stubEnv("NODE_ENV", "development");

    logger.debug("[api] retry 1 of 3");

    expect(console.debug).toHaveBeenCalledWith("[api] retry 1 of 3");
  });

  it("No debug line in production", () => {
    vi.stubEnv("NODE_ENV", "production");

    logger.debug("[api] retry 1 of 3");
    logger.info("ready");

    expect(console.debug).not.toHaveBeenCalled();
    expect(console.info).not.toHaveBeenCalled();
  });

  it("Error line in production", () => {
    vi.stubEnv("NODE_ENV", "production");

    logger.error("[api] failed");

    expect(console.error).toHaveBeenCalledWith("[api] failed");
  });
});
