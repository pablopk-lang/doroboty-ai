import { describe, expect, it } from "vitest";
import {
  CONSENT_KEY,
  DEFAULT_POSTHOG_HOST,
  posthogOptions,
  readAnalyticsConfig,
  readConsent,
  scrubHashQueries,
  stripHashQuery,
  writeConsent,
} from "./analytics";

function memory(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
}

describe("analytics configuration", () => {
  it("is off without a project key, so no banner or requests appear", () => {
    expect(readAnalyticsConfig({})).toBeNull();
    expect(readAnalyticsConfig({ VITE_POSTHOG_KEY: "" })).toBeNull();
    expect(readAnalyticsConfig({ VITE_POSTHOG_KEY: "not-a-key" })).toBeNull();
  });
  it("defaults to the EU host and accepts only an https override", () => {
    expect(readAnalyticsConfig({ VITE_POSTHOG_KEY: " phc_abc123 " })).toEqual({
      key: "phc_abc123",
      host: DEFAULT_POSTHOG_HOST,
    });
    expect(
      readAnalyticsConfig({
        VITE_POSTHOG_KEY: "phc_abc123",
        VITE_POSTHOG_HOST: "https://eu.i.posthog.com/",
      })?.host,
    ).toBe("https://eu.i.posthog.com");
    expect(
      readAnalyticsConfig({
        VITE_POSTHOG_KEY: "phc_abc123",
        VITE_POSTHOG_HOST: "http://insecure.example",
      })?.host,
    ).toBe(DEFAULT_POSTHOG_HOST);
  });
});

describe("analytics consent", () => {
  it("starts undecided and keeps only a valid saved choice", () => {
    expect(readConsent(memory())).toBeNull();
    expect(readConsent(null)).toBeNull();
    expect(readConsent(memory({ [CONSENT_KEY]: "yes" }))).toBeNull();
    const storage = memory();
    expect(writeConsent(storage, "granted")).toBe(true);
    expect(readConsent(storage)).toBe("granted");
    expect(writeConsent(storage, "denied")).toBe(true);
    expect(readConsent(storage)).toBe("denied");
  });
  it("reports a choice that could not be saved", () => {
    const failing = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(readConsent(failing)).toBeNull();
    expect(writeConsent(failing, "granted")).toBe(false);
    expect(writeConsent(null, "granted")).toBe(false);
  });
});

describe("analytics privacy", () => {
  it("removes typed search and filter text from hash routes", () => {
    expect(stripHashQuery("https://example.test/#/oferty?q=Anna%20Kowalska&page=2")).toBe(
      "https://example.test/#/oferty",
    );
    expect(stripHashQuery("https://example.test/#/app/kandydaci/abc")).toBe(
      "https://example.test/#/app/kandydaci/abc",
    );
    expect(
      scrubHashQueries({
        properties: {
          $current_url: "https://example.test/#/app/kandydaci?q=igor",
          $elements_chain: 'a:attr__href="#/oferty?q=junior"nth-child="1"',
          list: ["#/app/screening?filtr=zaproszony", 3, null],
        },
      }),
    ).toEqual({
      properties: {
        $current_url: "https://example.test/#/app/kandydaci",
        $elements_chain: 'a:attr__href="#/oferty"nth-child="1"',
        list: ["#/app/screening", 3, null],
      },
    });
  });
  it("keeps the event timestamp and other non-plain objects intact", () => {
    const timestamp = new Date("2026-12-04T19:23:44.081Z");
    const bytes = new Uint8Array([1, 2, 3]);
    const event = scrubHashQueries({
      event: "$pageview",
      timestamp,
      properties: { $current_url: "https://example.test/#/oferty?q=x", bytes },
    });
    expect(event.timestamp).toBe(timestamp);
    expect(event.properties.bytes).toBe(bytes);
    expect(JSON.parse(JSON.stringify(event)).timestamp).toBe("2026-12-04T19:23:44.081Z");
    expect(event.properties.$current_url).toBe("https://example.test/#/oferty");
  });
  it("captures clicks without text and records sessions fully masked", () => {
    const options = posthogOptions(DEFAULT_POSTHOG_HOST);
    expect(options.api_host).toBe("https://eu.i.posthog.com");
    expect(options.persistence).toBe("localStorage");
    expect(options.opt_out_persistence_by_default).toBe(true);
    expect(options.autocapture.dom_event_allowlist).toEqual(["click"]);
    expect(options.autocapture.capture_copied_text).toBe(false);
    expect(options.autocapture.element_attribute_ignorelist).toContain("aria-label");
    expect(options.mask_all_text).toBe(true);
    expect(options.capture_pageview).toBe("history_change");
    expect(options.session_recording.maskAllInputs).toBe(true);
    expect(options.session_recording.maskTextSelector).toBe("*");
    expect(options.session_recording.recordBody).toBe(false);
    expect(options.enable_recording_console_log).toBe(false);
    expect(options.disable_external_dependency_loading).toBe(true);
  });
});
