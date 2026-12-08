// Helpers for the unit tests of the API layer (shared data of openspec change 261201-1412).

export function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export function textResponse(
  status: number,
  text: string,
  contentType = "text/plain",
): Response {
  return new Response(text, {
    status,
    headers: { "Content-Type": contentType },
  });
}

/** An error response of the back app (`backend-error-handling.md` §4). */
export function errorBody(
  status: number,
  fields: {
    message: string;
    errorCode: string;
    details?: unknown;
    debug?: unknown;
    requestId?: string;
  },
) {
  return {
    success: false,
    data: null,
    statusCode: status,
    message: fields.message,
    ...(fields.details === undefined ? {} : { details: fields.details }),
    metadata: {
      timestamp: "2026-12-01T07:59:59.000Z",
      path: "/companies",
      errorCode: fields.errorCode,
      ...(fields.debug === undefined ? {} : { debug: fields.debug }),
      ...(fields.requestId === undefined
        ? {}
        : { requestId: fields.requestId }),
    },
  };
}

/** A fetch that does not resolve. When its signal is aborted, it rejects with `signal.reason`. */
export function waitingFetch(
  _input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  return new Promise((_resolve, reject) => {
    const signal = init?.signal;
    signal?.addEventListener("abort", () => reject(signal.reason), {
      once: true,
    });
  });
}

/** Gives the error of a call that must reject. */
export async function rejection(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("The call did not reject.");
}
