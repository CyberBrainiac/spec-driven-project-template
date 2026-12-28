import { Injectable, Module } from '@nestjs/common';
import type { INestApplication, OnApplicationShutdown } from '@nestjs/common';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { App } from 'supertest/types.js';
import { ProbeController } from './helpers/probe.controller.js';
import { createTestApp } from './helpers/test-app.js';

// E2E test of change 261208-1518. Names come from
// openspec/changes/261208-1518-graceful-shutdown/specs/back-lifecycle/spec.md.

const shutdownSpy = vi.fn();

@Injectable()
class ShutdownProbe implements OnApplicationShutdown {
  onApplicationShutdown(): void {
    shutdownSpy();
  }
}

@Module({ providers: [ShutdownProbe] })
class ShutdownProbeModule {}

let app: INestApplication<App> | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
  shutdownSpy.mockReset();
});

/** Starts the app on a free port and gives its base URL. */
async function listen(server: INestApplication<App>): Promise<string> {
  await server.listen(0, '127.0.0.1');
  const { port } = server.getHttpServer().address() as AddressInfo;
  return `http://127.0.0.1:${port}`;
}

/**
 * Calls `onSent` when the server has sent a complete response. The server closes the connection
 * right after the response, so the client can see the response later than `app.close()` resolves.
 */
function onResponseSent(server: INestApplication<App>, onSent: () => void) {
  const httpServer = server.getHttpServer() as Server;
  httpServer.prependListener('request', (_req, res) => {
    res.once('finish', onSent);
  });
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('Shutdown signals', () => {
  it('App listens to SIGTERM and SIGINT', async () => {
    const term = process.listenerCount('SIGTERM');
    const int = process.listenerCount('SIGINT');
    const hup = process.listenerCount('SIGHUP');

    app = await createTestApp();

    expect(process.listenerCount('SIGTERM')).toBe(term + 1);
    expect(process.listenerCount('SIGINT')).toBe(int + 1);
    expect(process.listenerCount('SIGHUP')).toBe(hup);
  });

  it('Closed app removes the signal listeners', async () => {
    const term = process.listenerCount('SIGTERM');
    const closing = await createTestApp();
    expect(process.listenerCount('SIGTERM')).toBe(term + 1);

    await closing.close();

    expect(process.listenerCount('SIGTERM')).toBe(term);
  });
});

describe('Running requests end before the stop', () => {
  it('Running request ends during the stop', async () => {
    const closing = await createTestApp({ controllers: [ProbeController] });
    const url = await listen(closing);
    const events: string[] = [];
    onResponseSent(closing, () => events.push('response sent'));
    const response = fetch(`${url}/probe/slow`).then(async (res) => ({
      status: res.status,
      body: await res.json(),
    }));

    await wait(50);
    await closing.close();
    events.push('app closed');

    const { status, body } = await response;
    expect(status).toBe(200);
    expect(body).toEqual({
      success: true,
      data: { ok: true },
      statusCode: 200,
    });
    expect(events).toEqual(['response sent', 'app closed']);
  });

  it('New request after the stop is refused', async () => {
    const closing = await createTestApp();
    const url = await listen(closing);
    await closing.close();

    const error = await fetch(`${url}/`).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(TypeError);
    expect(
      (error as TypeError & { cause?: { code?: string } }).cause?.code,
    ).toBe('ECONNREFUSED');
  });
});

describe('Order of the shutdown hooks', () => {
  it('Shutdown hook runs after the running request', async () => {
    const closing = await createTestApp({
      controllers: [ProbeController],
      imports: [ShutdownProbeModule],
    });
    const url = await listen(closing);
    let spyCallsAtResponse = -1;
    onResponseSent(closing, () => {
      spyCallsAtResponse = shutdownSpy.mock.calls.length;
    });
    const response = fetch(`${url}/probe/slow`).then((res) => res.status);

    await wait(50);
    await closing.close();

    expect(await response).toBe(200);
    expect(spyCallsAtResponse).toBe(0);
    expect(shutdownSpy).toHaveBeenCalledTimes(1);
  });
});
