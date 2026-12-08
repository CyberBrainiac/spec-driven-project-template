import { Logger } from '@nestjs/common';
import { z } from 'zod';
import { OutboundRequestError } from './outbound-request.error.js';
import type { LookupFunction, Transport } from './safe-fetch.js';
import { createSafeFetch } from './safe-fetch.js';
import { fakeLookup, fakeTransport, HOSTS, response } from './test-utils.js';

// Unit tests of change 261207-1140. Names come from
// openspec/changes/261207-1140-back-outbound-requests/specs/outbound-requests/spec.md.

let logSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  logSpy = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
  vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** The reason of the OutboundRequestError of a rejected call. */
async function reasonOf(call: Promise<unknown>): Promise<string> {
  const error = await call.then(
    () => {
      throw new Error('The call did not fail');
    },
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(OutboundRequestError);
  return (error as OutboundRequestError).reason;
}

function make(
  transport: Transport = fakeTransport(),
  lookup: LookupFunction = fakeLookup(),
) {
  return createSafeFetch({ hosts: HOSTS, lookup, transport });
}

describe('Allowed hosts only', () => {
  it('Host outside the allowlist is refused (SEC-08.1)', async () => {
    const transport = fakeTransport();

    const reason = await reasonOf(
      make(transport).safeFetch('https://other.example/jobs'),
    );

    expect(reason).toBe('HOST_NOT_ALLOWED');
    expect(transport).not.toHaveBeenCalled();
  });

  it('Plain HTTP is refused (SEC-08.2)', async () => {
    const transport = fakeTransport();

    const reason = await reasonOf(
      make(transport).safeFetch('http://jobs.example/jobs'),
    );

    expect(reason).toBe('PROTOCOL_NOT_ALLOWED');
    expect(transport).not.toHaveBeenCalled();
  });
});

describe('No private address', () => {
  it.each([
    '127.0.0.1',
    '10.0.0.1',
    '172.16.0.1',
    '192.168.1.1',
    '169.254.169.254',
    '0.0.0.0',
    '::1',
    'fc00::1',
    'fe80::1',
    '::ffff:10.0.0.1',
  ])('Fetch to a private address is refused (SEC-08.2): %s', async (ip) => {
    const transport = fakeTransport();

    const reason = await reasonOf(
      make(transport, fakeLookup(ip)).safeFetch('https://jobs.example/jobs'),
    );

    expect(reason).toBe('PRIVATE_ADDRESS');
    expect(transport).not.toHaveBeenCalled();
  });

  it('Public address is accepted (SEC-08.2)', async () => {
    const transport = fakeTransport();

    const result = await make(transport).safeFetch('https://jobs.example/jobs');

    expect(result.status).toBe(200);
    // The socket connects to the checked address, not to a new DNS answer (OR2).
    expect(transport.mock.calls[0]?.[0]).toMatchObject({
      address: '93.184.216.34',
    });
  });
});

describe('Checked redirects', () => {
  it('Redirect to another host is refused (SEC-08.3)', async () => {
    const transport = fakeTransport(
      response(302, '', { location: 'https://internal.example/admin' }),
    );

    const reason = await reasonOf(
      make(transport).safeFetch('https://jobs.example/jobs'),
    );

    expect(reason).toBe('HOST_NOT_ALLOWED');
  });

  it('Redirect to a private address is refused (SEC-08.3)', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    const transport = fakeTransport(
      response(302, '', { location: 'https://jobs.example/next' }),
    );
    const lookup = vi
      .fn<LookupFunction>()
      .mockResolvedValueOnce([{ address: '93.184.216.34', family: 4 }])
      .mockResolvedValue([{ address: '10.0.0.1', family: 4 }]);

    const call = reasonOf(
      make(transport, lookup).safeFetch('https://jobs.example/jobs'),
    );
    await vi.advanceTimersByTimeAsync(1000);

    expect(await call).toBe('PRIVATE_ADDRESS');
    expect(transport).toHaveBeenCalledTimes(1);
  });

  it('Fourth redirect is refused (SEC-08.3)', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    const redirect = () =>
      response(302, '', { location: 'https://jobs.example/next' });
    const transport = fakeTransport(
      redirect(),
      redirect(),
      redirect(),
      redirect(),
    );

    const call = reasonOf(
      make(transport).safeFetch('https://jobs.example/jobs'),
    );
    await vi.advanceTimersByTimeAsync(4000);

    expect(await call).toBe('TOO_MANY_REDIRECTS');
    expect(transport).toHaveBeenCalledTimes(4);
  });
});

describe('Time and size limits', () => {
  it('Slow response stops at the timeout (SEC-08.4)', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    const transport = vi.fn<Transport>(() => new Promise(() => {}));

    const call = reasonOf(
      make(transport).safeFetch('https://jobs.example/jobs'),
    );
    await vi.advanceTimersByTimeAsync(10_000);

    expect(await call).toBe('TIMEOUT');
  });

  it('Large response is refused (SEC-08.4)', async () => {
    const transport = fakeTransport(response(200, 'a'.repeat(6 * 1024 * 1024)));

    const reason = await reasonOf(
      make(transport).safeFetch('https://jobs.example/jobs'),
    );

    expect(reason).toBe('RESPONSE_TOO_LARGE');
  });
});

describe('Checked response shape', () => {
  const schema = z.object({ title: z.string() });

  it('Response with a wrong shape is refused (SEC-08.5)', async () => {
    const transport = fakeTransport(response(200, '{"title":5}'));

    const reason = await reasonOf(
      make(transport).fetchJson('https://jobs.example/jobs', schema),
    );

    expect(reason).toBe('INVALID_RESPONSE');
  });

  it('Only the schema fields are returned (SEC-08.5)', async () => {
    const transport = fakeTransport(
      response(200, '{"title":"Developer","isAdmin":true}'),
    );

    const result = await make(transport).fetchJson(
      'https://jobs.example/jobs',
      schema,
    );

    expect(result).toEqual({ title: 'Developer' });
  });
});

describe('Log and rate limit of outbound requests', () => {
  it('Each request is logged without the query (SEC-08.8)', async () => {
    await make().safeFetch('https://jobs.example/jobs?token=abc');

    expect(logSpy).toHaveBeenCalledTimes(1);
    const text = String(logSpy.mock.calls[0]?.[0]);
    for (const part of ['GET', 'jobs.example', '/jobs', '200']) {
      expect(text).toContain(part);
    }
    expect(text).not.toContain('token=abc');
  });
});
