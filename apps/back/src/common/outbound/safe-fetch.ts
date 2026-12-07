import { Logger } from '@nestjs/common';
import { lookup as dnsLookup } from 'node:dns/promises';
import { request as httpsRequest } from 'node:https';
import type { z } from 'zod';
import { isPrivateAddress } from './address-check.js';
import { ALLOWED_HOSTS } from './allowed-hosts.js';
import type { AllowedHost } from './allowed-hosts.js';
import { HostLimiter } from './host-limiter.js';
import { OutboundRequestError } from './outbound-request.error.js';

// The one way of the back app to call another server (SEC-08) (openspec change 261207-1140, OR2–OR8).

const MAX_TIMEOUT_MS = 10_000;
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const REDIRECTS = new Set([301, 302, 303, 307, 308]);

export interface SafeFetchOptions {
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: string;
  /** 10 000 or lower. */
  timeoutMs?: number;
  /** 5 MB or lower. */
  maxBytes?: number;
}

export interface SafeResponse {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  body: Buffer;
  /** The URL after the redirects. */
  url: string;
}

export interface ResolvedAddress {
  address: string;
  family: number;
}

/** Gives all addresses of a host. */
export type LookupFunction = (host: string) => Promise<ResolvedAddress[]>;

export interface TransportRequest {
  url: URL;
  /** The checked address: the socket connects to it (OR2). */
  address: string;
  family: number;
  method: string;
  headers: Record<string, string>;
  body?: string;
  signal: AbortSignal;
}

export interface TransportResponse {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  body: AsyncIterable<Uint8Array>;
}

/** Sends one request with no redirect. */
export type Transport = (
  request: TransportRequest,
) => Promise<TransportResponse>;

export interface SafeFetchDeps {
  hosts: readonly AllowedHost[];
  lookup: LookupFunction;
  transport: Transport;
}

const logger = new Logger('Outbound');

/** Makes `safeFetch()` and `fetchJson()` with the given hosts, lookup and transport (OR8). */
export function createSafeFetch(deps: SafeFetchDeps) {
  const limiter = new HostLimiter();

  /** The allowed host of a URL, or an error (OR1). */
  function checkUrl(url: URL): AllowedHost {
    if (url.protocol !== 'https:') {
      throw new OutboundRequestError('PROTOCOL_NOT_ALLOWED', url.origin);
    }
    const allowed = deps.hosts.find((h) => h.host === url.hostname);
    if (!allowed) throw new OutboundRequestError('HOST_NOT_ALLOWED', url.host);
    return allowed;
  }

  /** The first address of a host, when no address of the host is private (OR2). */
  async function checkAddress(url: URL): Promise<ResolvedAddress> {
    const addresses = await deps.lookup(url.hostname);
    const first = addresses[0];
    if (!first || addresses.some((a) => isPrivateAddress(a.address))) {
      throw new OutboundRequestError('PRIVATE_ADDRESS', url.host);
    }
    return first;
  }

  /** Reads the body, and stops over the size limit (OR4). */
  async function readBody(
    response: TransportResponse,
    url: URL,
    maxBytes: number,
  ): Promise<Buffer> {
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of response.body) {
      size += chunk.byteLength;
      if (size > maxBytes) {
        throw new OutboundRequestError('RESPONSE_TOO_LARGE', url.host);
      }
      chunks.push(Buffer.from(chunk));
    }
    return Buffer.concat(chunks);
  }

  /** Sends one request through the limiter of its host, and writes its log line (OR6, OR7). */
  async function sendOne(
    url: URL,
    allowed: AllowedHost,
    options: SafeFetchOptions,
    signal: AbortSignal,
    maxBytes: number,
  ): Promise<SafeResponse> {
    const method = options.method ?? 'GET';
    return limiter.run(allowed, async () => {
      const started = Date.now();
      const line = (result: string) =>
        `${method} ${url.host} ${url.pathname} ${result} ${Date.now() - started}ms`;
      try {
        const { address, family } = await checkAddress(url);
        const response = await deps.transport({
          url,
          address,
          family,
          method,
          headers: options.headers ?? {},
          body: options.body,
          signal,
        });
        const body = REDIRECTS.has(response.status)
          ? Buffer.alloc(0)
          : await readBody(response, url, maxBytes);
        logger.log(line(String(response.status)));
        return {
          status: response.status,
          headers: response.headers,
          body,
          url: url.href,
        };
      } catch (error) {
        const reason =
          error instanceof OutboundRequestError ? error.reason : 'NETWORK';
        logger.warn(line(reason));
        throw error;
      }
    });
  }

  /** Sends a request to an allowed host over HTTPS, with the checks of SEC-08. */
  async function safeFetch(
    target: string,
    options: SafeFetchOptions = {},
  ): Promise<SafeResponse> {
    let url = new URL(target);
    let allowed = checkUrl(url);
    const timeoutMs = Math.min(
      options.timeoutMs ?? MAX_TIMEOUT_MS,
      MAX_TIMEOUT_MS,
    );
    const maxBytes = Math.min(options.maxBytes ?? MAX_BYTES, MAX_BYTES);

    // The time limit covers all redirects (OR4). A fake timer can move it in the tests.
    const controller = new AbortController();
    let rejectTimeout: (error: unknown) => void = () => {};
    const timedOut = new Promise<never>((_resolve, reject) => {
      rejectTimeout = reject;
    });
    const timer = setTimeout(() => {
      const error = new OutboundRequestError('TIMEOUT', url.host);
      controller.abort(error);
      rejectTimeout(error);
    }, timeoutMs);

    try {
      for (let redirects = 0; ; redirects++) {
        const response = await Promise.race([
          sendOne(url, allowed, options, controller.signal, maxBytes),
          timedOut,
        ]);
        const location = response.headers.location;
        if (!REDIRECTS.has(response.status) || typeof location !== 'string') {
          return response;
        }
        if (redirects >= MAX_REDIRECTS) {
          throw new OutboundRequestError('TOO_MANY_REDIRECTS', url.host);
        }
        // Each redirect is a new outbound request with all checks (OR3).
        url = new URL(location, url);
        allowed = checkUrl(url);
      }
    } finally {
      clearTimeout(timer);
    }
  }

  /** Sends with safeFetch(), and gives only the fields of the schema (SEC-08.5) (OR5). */
  async function fetchJson<T>(
    target: string,
    schema: z.ZodType<T>,
    options: SafeFetchOptions = {},
  ): Promise<T> {
    const response = await safeFetch(target, options);
    let json: unknown;
    try {
      json = JSON.parse(response.body.toString('utf8'));
    } catch (error) {
      throw new OutboundRequestError('INVALID_RESPONSE', response.url, error);
    }
    const result = schema.safeParse(json);
    if (!result.success) {
      throw new OutboundRequestError('INVALID_RESPONSE', response.url);
    }
    return result.data;
  }

  return { safeFetch, fetchJson };
}

/** Gives all addresses of a host with the DNS of the system. */
const systemLookup: LookupFunction = (host) =>
  dnsLookup(host, { all: true, verbatim: true });

/** Sends with node:https to the checked address, with the host name for TLS (OR2). */
const httpsTransport: Transport = (req) =>
  new Promise<TransportResponse>((resolve, reject) => {
    const request = httpsRequest(
      req.url,
      {
        method: req.method,
        headers: req.headers,
        signal: req.signal,
        servername: req.url.hostname,
        // The socket connects only to the address that checkAddress() checked.
        lookup: (_host, options, callback) => {
          if ((options as { all?: boolean }).all) {
            callback(null, [{ address: req.address, family: req.family }]);
          } else callback(null, req.address, req.family);
        },
      },
      (response) =>
        resolve({
          status: response.statusCode ?? 0,
          headers: response.headers,
          body: response,
        }),
    );
    request.on('error', reject);
    request.end(req.body);
  });

export const { safeFetch, fetchJson } = createSafeFetch({
  hosts: ALLOWED_HOSTS,
  lookup: systemLookup,
  transport: httpsTransport,
});
