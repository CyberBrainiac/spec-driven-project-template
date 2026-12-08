import { Logger } from '@nestjs/common';
import type { AppError } from '@repo/shared';
import { isDevelopment, isJsonLog } from '../environment.js';

// The one logger of the errors (openspec change 261124-0853, EH10).

export type ErrorLogger = (error: AppError) => void;

const logger = new Logger('AppError');

/** True: the level is `error`. False: the level is `warn`. */
function isErrorLevel(error: AppError): boolean {
  return (
    error.status >= 500 ||
    (error.inner ?? []).some((e) => e.status >= 500) ||
    error.source !== 'http'
  );
}

/** Changes each line break to the 2 characters `\n`, so a user value cannot make a fake log line. */
function oneLine(text: string): string {
  return text.replace(/[\r\n]/g, '\\n');
}

/** The first line, then one line for each inner error. */
function formatLines(
  error: AppError,
  errorLevel: boolean,
  development: boolean,
): string[] {
  const inner = error.inner ?? [];
  // `user=` makes the warn lines a security event log (openspec change 261207-1137, AG8).
  // `req=` is the request ID (openspec change 261208-1521, RQ4).
  let first = `${error.status} ${error.code} ${error.source} ${error.location ?? '-'} user=${error.userId ?? '-'} req=${error.requestId ?? '-'} "${error.message}"`;
  if (inner.length > 0) first += ` inner=${inner.length}`;
  if (errorLevel) {
    first += ` type=${error.type}`;
    // In development, the stack goes to Logger.error() as the second argument.
    if (error.stack && !development) first += ` stack="${error.stack}"`;
    if (error.cause) {
      first += ` cause="${error.cause.type}: ${error.cause.message}"`;
    }
  }
  const lines = [
    first,
    ...inner.map(
      (e, i) =>
        `inner ${i + 1}/${inner.length}: ${e.status} ${e.code} ${e.type} "${e.message}"`,
    ),
  ];
  return development ? lines : lines.map(oneLine);
}

/**
 * The JSON entry of an AppError: the fields of the text line only (SEC-10.6)
 * (openspec change 261208-1522, JL4).
 */
function jsonEntry(
  error: AppError,
  errorLevel: boolean,
): Record<string, unknown> {
  const entry: Record<string, unknown> = {
    status: error.status,
    code: error.code,
    source: error.source,
    location: error.location,
    userId: error.userId,
    requestId: error.requestId,
    message: error.message,
  };
  if (errorLevel) {
    entry.type = error.type;
    entry.stack = error.stack;
    entry.cause = error.cause;
  }
  if (error.inner && error.inner.length > 0) {
    entry.inner = error.inner.map((e) => ({
      status: e.status,
      code: e.code,
      type: e.type,
      message: e.message,
    }));
  }
  // A field with no value is absent.
  for (const key of Object.keys(entry)) {
    if (entry[key] === undefined) delete entry[key];
  }
  return entry;
}

/** Writes the log lines of an AppError. It never throws. */
export const logError: ErrorLogger = (error) => {
  let lines: string[] = [];
  try {
    const development = isDevelopment();
    const errorLevel = isErrorLevel(error);
    if (isJsonLog()) {
      // One entry for each AppError, with an object as the message (JL3).
      const entry = jsonEntry(error, errorLevel);
      if (errorLevel) logger.error(entry);
      else logger.warn(entry);
      return;
    }
    lines = formatLines(error, errorLevel, development);
    lines.forEach((line, i) => {
      if (!errorLevel) logger.warn(line);
      else if (i === 0 && development && error.stack) {
        logger.error(line, error.stack);
      } else logger.error(line);
    });
  } catch {
    writeToConsole(lines, error);
  }
};

/** The last way to write the error when the NestJS Logger fails. */
function writeToConsole(lines: string[], error: AppError): void {
  try {
    console.error(
      lines.length > 0 ? lines.join('\n') : `${error.status} ${error.code}`,
    );
  } catch {
    // Nothing more can write the error.
  }
}
