import { Logger } from '@nestjs/common';
import type { Transport } from './safe-fetch.js';
import { createSafeFetch } from './safe-fetch.js';
import { fakeLookup, HOSTS, response } from './test-utils.js';

// Unit test of change 261207-1140. Names come from
// openspec/changes/261207-1140-back-outbound-requests/specs/outbound-requests/spec.md.

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Log and rate limit of outbound requests', () => {
  it('Requests to one host wait for the limit (SEC-09.5)', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const starts: number[] = [];
    const ends: number[] = [];
    // Each request takes 300 ms.
    const transport = vi.fn<Transport>(async () => {
      starts.push(Date.now());
      await new Promise((resolve) => setTimeout(resolve, 300));
      ends.push(Date.now());
      return response(200, '{}');
    });
    const { safeFetch } = createSafeFetch({
      hosts: HOSTS,
      lookup: fakeLookup(),
      transport,
    });

    const both = Promise.all([
      safeFetch('https://jobs.example/a'),
      safeFetch('https://jobs.example/b'),
    ]);
    await vi.advanceTimersByTimeAsync(2000);
    await both;

    expect(starts).toHaveLength(2);
    expect(starts[1]).toBeGreaterThanOrEqual(ends[0]!);
    expect(starts[1]! - starts[0]!).toBeGreaterThanOrEqual(1000);
  });
});
