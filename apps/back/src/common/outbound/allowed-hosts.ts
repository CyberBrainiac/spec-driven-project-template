// The one list of the hosts that the back app can call (openspec change 261207-1140, OR1).

export interface AllowedHost {
  /** The exact lower-case host name, with no wildcard, for example `api.jobs.example`. */
  host: string;
  /** The most requests to the host at one time. */
  maxConcurrent: number;
  /** The least time between two request starts, in ms. */
  minIntervalMs: number;
}

/** Each platform change adds its host here (SEC-08.1). */
export const ALLOWED_HOSTS: readonly AllowedHost[] = [];
