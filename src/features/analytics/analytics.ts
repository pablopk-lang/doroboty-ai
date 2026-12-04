import { z } from "zod";

/*
 * Product analytics (FEATURES SYS-03). PostHog EU Cloud, loaded only after the visitor agrees
 * in the consent banner. Without VITE_POSTHOG_KEY (local dev, CI, Vercel previews) analytics
 * are off: no banner, no library, no requests.
 */

export const CONSENT_KEY = "doroboty.analytics-consent.v1";
export const DEFAULT_POSTHOG_HOST = "https://eu.i.posthog.com";
export const POSTHOG_UI_HOST = "https://eu.posthog.com";

export type Consent = "granted" | "denied";
export interface AnalyticsConfig {
  key: string;
  host: string;
}

const envSchema = z.object({
  VITE_POSTHOG_KEY: z
    .string()
    .trim()
    .regex(/^phc_[A-Za-z0-9]+$/)
    .optional()
    .catch(undefined),
  VITE_POSTHOG_HOST: z
    .string()
    .trim()
    .pipe(z.url({ protocol: /^https$/ }))
    .optional()
    .catch(undefined),
});

/** Returns null when analytics are not configured for this build. */
export function readAnalyticsConfig(env: Record<string, unknown>): AnalyticsConfig | null {
  const parsed = envSchema.parse(env);
  if (!parsed.VITE_POSTHOG_KEY) return null;
  return {
    key: parsed.VITE_POSTHOG_KEY,
    host: (parsed.VITE_POSTHOG_HOST ?? DEFAULT_POSTHOG_HOST).replace(/\/+$/, ""),
  };
}

interface ConsentStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function readConsent(storage: ConsentStorage | null): Consent | null {
  try {
    const value = storage?.getItem(CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

/** Returns false when the choice could not be saved (it then lasts for this page only). */
export function writeConsent(storage: ConsentStorage | null, consent: Consent): boolean {
  try {
    if (!storage) return false;
    storage.setItem(CONSENT_KEY, consent);
    return true;
  } catch {
    return false;
  }
}

/*
 * Search and filter text lives in the query part of hash routes (for example #/oferty?q=...).
 * It is typed by the visitor, so it is removed from every string PostHog would send,
 * including URLs, element hrefs and session replay metadata. The route path stays.
 */
const HASH_QUERY = /(#\/[^?#"'\s;]*)\?[^#"'\s;]*/g;

export function stripHashQuery(value: string): string {
  return value.replace(HASH_QUERY, "$1");
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object") return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/* Copies only strings, arrays and plain objects; Dates and other objects are kept as they are
   (PostHog sends the event timestamp as a Date). */
export function scrubHashQueries<T>(value: T): T {
  if (typeof value === "string") return stripHashQuery(value) as T;
  if (Array.isArray(value)) return value.map((item) => scrubHashQueries(item)) as T;
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) out[key] = scrubHashQueries(item);
    return out as T;
  }
  return value;
}

/** Attributes that can carry names or typed text; never sent with click events. */
export const IGNORED_ATTRIBUTES = [
  "aria-label",
  "aria-description",
  "title",
  "alt",
  "placeholder",
  "value",
  "data-value",
  "download",
];

/** Init options for posthog-js. Kept here (pure) so tests can check the privacy settings. */
export function posthogOptions(host: string) {
  return {
    api_host: host,
    ui_host: POSTHOG_UI_HOST,
    defaults: "2026-08-30" as const,
    person_profiles: "identified_only" as const,
    // A random identifier in localStorage after consent; no cookies.
    persistence: "localStorage" as const,
    // After withdrawal PostHog keeps nothing in the browser except its opt-out marker.
    opt_out_persistence_by_default: true,
    capture_pageview: "history_change" as const,
    capture_pageleave: false,
    // Clicks only, without element text or identifying attributes.
    autocapture: {
      dom_event_allowlist: ["click" as const],
      capture_copied_text: false,
      element_attribute_ignorelist: IGNORED_ATTRIBUTES,
    },
    mask_all_text: true,
    mask_personal_data_properties: true,
    rageclick: false,
    capture_dead_clicks: false,
    capture_heatmaps: false,
    capture_exceptions: false,
    capture_performance: false,
    disable_surveys: true,
    disable_web_experiments: true,
    advanced_disable_feature_flags: true,
    // The recorder (posthog-recorder: rrweb plus the replay logic) is bundled with the app,
    // so no script is fetched from PostHog's CDN.
    disable_external_dependency_loading: true,
    // Session replay with full masking: every input and every text node, no media.
    disable_session_recording: false,
    enable_recording_console_log: false,
    session_recording: {
      maskAllInputs: true,
      maskTextSelector: "*",
      blockSelector: "img, svg image, video, audio, canvas, iframe, object, embed",
      recordHeaders: false,
      recordBody: false,
      recordCrossOriginIframes: false,
    },
  };
}
