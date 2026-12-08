import {
  PHASE_DEVELOPMENT_SERVER,
  PHASE_PRODUCTION_BUILD,
  PHASE_PRODUCTION_SERVER,
} from "next/constants";
import config from "../../next.config";
import { FrontEnvError, parseFrontEnv } from "./env";

// Unit tests of change 261208-1523. Names come from
// openspec/changes/261208-1523-front-env-check/specs/front-config/spec.md.

const build = PHASE_PRODUCTION_BUILD;
const dev = PHASE_DEVELOPMENT_SERVER;
const start = PHASE_PRODUCTION_SERVER;

/** The error that `run` throws. */
function thrown(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  throw new Error("No error was thrown");
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Env check of the front app", () => {
  it("Build without the API URL stops (SEC-07.3)", () => {
    const error = thrown(() => parseFrontEnv({}, build));

    expect(error).toBeInstanceOf(FrontEnvError);
    expect((error as Error).message).toContain("NEXT_PUBLIC_API_URL");
  });

  it("Dev server gets the defaults", () => {
    expect(parseFrontEnv({}, dev)).toEqual({
      NEXT_PUBLIC_API_URL: "http://localhost:3000",
      CSP_MODE: "report-only",
    });
  });

  it("Valid values pass", () => {
    expect(
      parseFrontEnv(
        {
          NEXT_PUBLIC_API_URL: "https://api.example/v1",
          CSP_MODE: "enforce",
        },
        build,
      ),
    ).toEqual({
      NEXT_PUBLIC_API_URL: "https://api.example/v1",
      CSP_MODE: "enforce",
    });
  });

  it("Wrong API URL stops (SEC-07.3)", () => {
    const error = thrown(() =>
      parseFrontEnv({ NEXT_PUBLIC_API_URL: "localhost:3000" }, build),
    );

    expect(error).toBeInstanceOf(FrontEnvError);
    expect((error as Error).message).toContain("NEXT_PUBLIC_API_URL");
  });

  it("Wrong CSP mode stops (SEC-07.3)", () => {
    const error = thrown(() => parseFrontEnv({ CSP_MODE: "enforced" }, start));

    expect(error).toBeInstanceOf(FrontEnvError);
    expect((error as Error).message).toContain("CSP_MODE");
    expect((error as Error).message).not.toContain("enforced");
  });

  it("Start without the API URL passes", () => {
    const result = parseFrontEnv({}, start);

    expect(result).toMatchObject({ CSP_MODE: "report-only" });
  });
});

describe("Env check of each command", () => {
  it("Config of the build checks the env (SEC-07.3)", () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", undefined);

    const error = thrown(() => config(build));

    expect(error).toBeInstanceOf(FrontEnvError);
  });
});

// Unit tests of change 261208-1526. Names come from
// openspec/changes/261208-1526-docker-images/specs/front-config/spec.md.
describe("Standalone output switch", () => {
  it("Standalone switch gives the standalone output", () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://localhost:3000");
    vi.stubEnv("NEXT_STANDALONE", "true");

    const result = config(build);

    expect(result.output).toBe("standalone");
    expect(result.outputFileTracingRoot).toEqual(expect.any(String));
  });

  it("Wrong standalone switch stops (SEC-07.3)", () => {
    const error = thrown(() =>
      parseFrontEnv(
        {
          NEXT_PUBLIC_API_URL: "http://localhost:3000",
          NEXT_STANDALONE: "yes",
        },
        build,
      ),
    );

    expect(error).toBeInstanceOf(FrontEnvError);
    expect((error as Error).message).toContain("NEXT_STANDALONE");
  });
});
