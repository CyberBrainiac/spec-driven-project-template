import type { Test } from 'supertest';

/** Makes a supertest request look like a fetch from another site (SEC-01.12) (openspec change 261207-1138, CS5). */
export function crossSite(req: Test): Test {
  return req
    .set('Sec-Fetch-Site', 'cross-site')
    .set('Sec-Fetch-Mode', 'cors')
    .set('Origin', 'https://evil.example');
}
