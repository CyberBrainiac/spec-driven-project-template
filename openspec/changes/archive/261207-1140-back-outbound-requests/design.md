# Design — 261207-1140 Back app: outbound requests

The rules are in [`docs/security.md`](../../../docs/security.md) §8 and §9. This file gives the decisions (§1) and the shapes of the code (§2).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Reason                                                                                                                                                                                                                                  |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OR1 | `ALLOWED_HOSTS` in `apps/back/src/common/outbound/allowed-hosts.ts` is a list of `{ host, maxConcurrent, minIntervalMs }`. The host is an exact lower-case name, with no wildcard. The list is empty now. Each platform change adds its host.                                                                                                                                                                                                                                          | One file shows each server that the back app can reach (SEC-08.1). An exact name cannot match a host of an attacker.                                                                                                                    |
| OR2 | `safeFetch()` resolves all addresses of the host with `lookup`, and refuses the call when one address is a private address (§2.1). The transport gets the checked address. The default transport uses `node:https` with a `lookup` function that gives only this address, so the socket connects to the checked address.                                                                                                                                                               | The check and the connection use the same address, so a DNS answer that changes between the two (DNS rebinding) cannot reach an internal host (SEC-08.2). No new package.                                                               |
| OR3 | `safeFetch()` sends with no automatic redirect. For a `301`, `302`, `303`, `307` or `308` with `Location`, it checks the new URL with OR1 and OR2 and sends again. The fourth redirect gives an error.                                                                                                                                                                                                                                                                                 | An allowed host can redirect to an internal address (SEC-08.3).                                                                                                                                                                         |
| OR4 | The default time limit of a call is 10 seconds, with all redirects (`AbortSignal.timeout`). The default size limit of a response body is 5 MB. The caller can make both limits lower, not higher.                                                                                                                                                                                                                                                                                      | A slow or huge response must not block the app or fill its memory (SEC-08.4).                                                                                                                                                           |
| OR5 | `fetchJson(url, schema, options)` calls `safeFetch()`, parses the body as JSON and checks it with the `zod` schema. It returns the parsed value, which has only the schema fields. A parse or schema error gives an error, and the caller gets no data.                                                                                                                                                                                                                                | A platform can change its format or send hostile data (SEC-08.5). `zod` removes the fields that the schema does not declare.                                                                                                            |
| OR6 | Each sent request writes one line with the NestJS `Logger` (context `Outbound`): method, host, path with no query string, status (or the error reason), and time in milliseconds.                                                                                                                                                                                                                                                                                                      | The log shows an attack or a broken platform (SEC-08.8). The query string and the headers can have tokens (SEC-10.6).                                                                                                                   |
| OR7 | `HostLimiter` keeps a queue for each host. It starts at most `maxConcurrent` requests of the host at one time, and waits `minIntervalMs` between two starts.                                                                                                                                                                                                                                                                                                                           | Protects the back app, and the platform does not block it (SEC-09.5).                                                                                                                                                                   |
| OR8 | Each refusal throws `OutboundRequestError`, a `CustomException` with the code `EXTERNAL_API_ERROR` and the field `reason` (not `details`, which goes into the error response). The message has the reason for the log. The reasons are: `PROTOCOL_NOT_ALLOWED`, `HOST_NOT_ALLOWED`, `PRIVATE_ADDRESS`, `TOO_MANY_REDIRECTS`, `TIMEOUT`, `RESPONSE_TOO_LARGE` or `INVALID_RESPONSE`. `createSafeFetch({ hosts, lookup, transport })` makes the functions with fakes for the unit tests. | The global exception filter already turns a `CustomException` into a safe error response. A reason tells the cause in the log. The client does not get it, so it cannot map the internal network (SEC-10.1). The tests need no network. |

## 2. Shapes

### 2.1 Private addresses (OR2)

`address-check.ts` builds one `net.BlockList`. `isPrivateAddress(ip)` is `true` for each address in these ranges, and for an IPv4-mapped IPv6 address (`::ffff:a.b.c.d`) of an IPv4 range:

| Family | Ranges                                                                                                                                       |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| IPv4   | `0.0.0.0/8`, `10.0.0.0/8`, `100.64.0.0/10`, `127.0.0.0/8`, `169.254.0.0/16`, `172.16.0.0/12`, `192.168.0.0/16`, `224.0.0.0/4`, `240.0.0.0/4` |
| IPv6   | `::/128`, `::1/128`, `fc00::/7`, `fe80::/10`, `ff00::/8`                                                                                     |

### 2.2 Functions (OR2–OR5, OR8)

```ts
// apps/back/src/common/outbound/safe-fetch.ts
export interface SafeFetchOptions {
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: string;
  /** Lower than 10 000 only. */
  timeoutMs?: number;
  /** Lower than 5 MB only. */
  maxBytes?: number;
}

export interface SafeResponse {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  body: Buffer;
  /** The URL after the redirects. */
  url: string;
}

export function createSafeFetch(deps: {
  hosts: readonly AllowedHost[];
  lookup: LookupFunction;      // default: dns.lookup with { all: true }
  transport: Transport;        // default: https.request
}): {
  safeFetch(url: string, options?: SafeFetchOptions): Promise<SafeResponse>;
  fetchJson<T>(url: string, schema: z.ZodType<T>, options?: SafeFetchOptions): Promise<T>;
};

export const { safeFetch, fetchJson } = createSafeFetch({ hosts: ALLOWED_HOSTS, lookup: dnsLookup, transport: httpsRequest });
```

The steps of one call:

1. Parse the URL. The protocol MUST be `https:` (`PROTOCOL_NOT_ALLOWED`).
2. The host MUST be in `ALLOWED_HOSTS` (`HOST_NOT_ALLOWED`).
3. Wait for a place in the `HostLimiter` queue of the host.
4. Send with the checked `lookup` (`PRIVATE_ADDRESS`) and the time limit (`TIMEOUT`).
5. Read the body, and stop when it is over the size limit (`RESPONSE_TOO_LARGE`).
6. For a redirect, go to step 1 with the new URL (`TOO_MANY_REDIRECTS` after 3).
7. Write the log line of OR6.
