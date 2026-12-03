// @vitest-environment jsdom
import { installGlobalErrorListeners } from "./global-listeners";

// Unit tests of change 261203-1041. Names come from
// openspec/changes/261203-1041-error-report/specs/front-logging/spec.md.

let removeListeners: (() => void) | undefined;

function dispatchError(error: unknown): void {
  window.dispatchEvent(
    new ErrorEvent("error", { error, message: `Uncaught ${String(error)}` }),
  );
}

/** jsdom has no `PromiseRejectionEvent`. */
function dispatchRejection(reason: unknown): void {
  window.dispatchEvent(
    Object.assign(new Event("unhandledrejection"), { reason }),
  );
}

beforeEach(() => {
  window.history.pushState({}, "", "/vacancies?page=2#top");
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  removeListeners?.();
  removeListeners = undefined;
  vi.restoreAllMocks();
});

describe("Global error listeners", () => {
  it("Throw that no code catches", () => {
    removeListeners = installGlobalErrorListeners();

    dispatchError(new TypeError("data.map is not a function"));

    expect(console.error).toHaveBeenCalledWith(
      "[window.error] TypeError: data.map is not a function on /vacancies",
      expect.objectContaining({ source: "window.error", name: "TypeError" }),
    );
  });

  it("Promise with no catch", () => {
    removeListeners = installGlobalErrorListeners();

    dispatchRejection(new Error("Copy failed"));

    expect(console.error).toHaveBeenCalledWith(
      "[unhandledrejection] Error: Copy failed on /vacancies",
      expect.objectContaining({ source: "unhandledrejection", name: "Error" }),
    );
  });

  it("Listeners installed one time", () => {
    removeListeners = installGlobalErrorListeners();
    installGlobalErrorListeners();

    dispatchError("boom");

    expect(console.error).toHaveBeenCalledTimes(1);
  });

  it("Listeners start with the page", async () => {
    vi.resetModules();
    await import("@/instrumentation-client");
    // The same module instance as the import above: it gives the remover of its listeners.
    const listeners = await import("./global-listeners");
    removeListeners = listeners.installGlobalErrorListeners();

    dispatchError(new TypeError("data.map is not a function"));

    expect(console.error).toHaveBeenCalledWith(
      "[window.error] TypeError: data.map is not a function on /vacancies",
      expect.objectContaining({ source: "window.error" }),
    );
  });
});
