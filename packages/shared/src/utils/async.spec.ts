import { wait } from './async.js';

// Unit tests of change 261207-1437 (MH3). Names come from
// openspec/changes/261207-1437-move-helpers-to-shared/specs/shared-helpers/spec.md.

describe('Wait with a signal', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('Wait resolves after the time', async () => {
    let settled = false;
    const promise = wait(1000).then(() => {
      settled = true;
    });

    await vi.advanceTimersByTimeAsync(999);
    expect(settled).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    await promise;
    expect(settled).toBe(true);
  });

  it('Abort during the wait rejects', async () => {
    const controller = new AbortController();
    const result = wait(1000, controller.signal).catch(
      (error: unknown) => error,
    );

    await vi.advanceTimersByTimeAsync(500);
    controller.abort();

    expect(await result).toBe(controller.signal.reason);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('Aborted signal rejects at once', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(wait(1000, controller.signal)).rejects.toBe(
      controller.signal.reason,
    );
    expect(vi.getTimerCount()).toBe(0);
  });
});
