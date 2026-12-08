import type { AllowedHost } from './allowed-hosts.js';

interface HostState {
  active: number;
  lastStart: number;
  queue: (() => void)[];
  timer?: ReturnType<typeof setTimeout>;
}

/**
 * Starts at most `maxConcurrent` requests of a host at one time, and waits `minIntervalMs`
 * between two starts (SEC-09.5) (openspec change 261207-1140, OR7).
 */
export class HostLimiter {
  private readonly states = new Map<string, HostState>();

  /** Runs `task` when the host has a free place. */
  async run<T>(limits: AllowedHost, task: () => Promise<T>): Promise<T> {
    const state = this.stateOf(limits.host);
    await new Promise<void>((resolve) => {
      state.queue.push(resolve);
      this.next(limits, state);
    });
    try {
      return await task();
    } finally {
      state.active -= 1;
      this.next(limits, state);
    }
  }

  private stateOf(host: string): HostState {
    let state = this.states.get(host);
    if (!state) {
      state = { active: 0, lastStart: -Infinity, queue: [] };
      this.states.set(host, state);
    }
    return state;
  }

  /** Starts the first waiting task when the limits allow it. */
  private next(limits: AllowedHost, state: HostState): void {
    if (state.timer || state.queue.length === 0) return;
    if (state.active >= limits.maxConcurrent) return;
    const waitMs = state.lastStart + limits.minIntervalMs - Date.now();
    if (waitMs > 0) {
      state.timer = setTimeout(() => {
        state.timer = undefined;
        this.next(limits, state);
      }, waitMs);
      return;
    }
    state.active += 1;
    state.lastStart = Date.now();
    state.queue.shift()?.();
    this.next(limits, state);
  }
}
