import type { AllowedHost } from './allowed-hosts.js';
import type {
  LookupFunction,
  Transport,
  TransportRequest,
  TransportResponse,
} from './safe-fetch.js';

// Fakes of the outbound unit tests (openspec change 261207-1140, OR8).

export const HOSTS: readonly AllowedHost[] = [
  { host: 'jobs.example', maxConcurrent: 1, minIntervalMs: 1000 },
];

/** A lookup that gives `address` for each host. */
export function fakeLookup(address = '93.184.216.34'): LookupFunction {
  return vi.fn<LookupFunction>(() =>
    Promise.resolve([{ address, family: address.includes(':') ? 6 : 4 }]),
  );
}

/** A transport response with a text body. */
export function response(
  status: number,
  body = '',
  headers: Record<string, string> = {},
): TransportResponse {
  return {
    status,
    headers,
    body: (async function* () {
      yield Buffer.from(body);
    })(),
  };
}

/** A transport that gives `200 {"title":"Developer"}`, or the responses of `responses` in order. */
export function fakeTransport(...responses: TransportResponse[]) {
  return vi.fn<Transport>((_request: TransportRequest) =>
    Promise.resolve(
      responses.shift() ?? response(200, '{"title":"Developer"}'),
    ),
  );
}
