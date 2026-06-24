/**
 * Crash reporting (feature 126). Uses the same Sentry DSN as the web app.
 * Lazily required so the bundle still runs before the native module is linked.
 */
export const SENTRY_DSN =
  'https://398af6280daf23af3b86c5fa1b3ab8ec@o4511528687501312.ingest.us.sentry.io/4511528689991680';

let Sentry: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  Sentry = require('@sentry/react-native');
} catch {}

export function initSentry() {
  if (Sentry?.init) {
    Sentry.init({ dsn: SENTRY_DSN, tracesSampleRate: 0.2, enableAutoSessionTracking: true });
  }
}

/** Wrap the root component for automatic error capture (identity if unavailable). */
export function wrapSentry<T>(App: T): T {
  return Sentry?.wrap ? Sentry.wrap(App as any) : App;
}

export function captureException(err: unknown) {
  if (Sentry?.captureException) Sentry.captureException(err);
}
