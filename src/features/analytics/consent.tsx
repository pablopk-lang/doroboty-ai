import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router";
import type { PostHog } from "posthog-js";
import { Button } from "@/components/ui/button";
import {
  posthogOptions,
  readAnalyticsConfig,
  readConsent,
  scrubHashQueries,
  writeConsent,
  type AnalyticsConfig,
  type Consent,
} from "./analytics";

const config = readAnalyticsConfig(import.meta.env);

function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function browserSessionStorage() {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

let loading: Promise<PostHog | null> | null = null;

/* posthog-js and its recorder are fetched from this site only after consent. */
function loadPostHog(settings: AnalyticsConfig) {
  loading ??= Promise.all([import("posthog-js"), import("posthog-js/dist/posthog-recorder")])
    .then(([{ default: posthog }]) => {
      posthog.init(settings.key, {
        ...posthogOptions(settings.host),
        before_send: (event) => (event ? scrubHashQueries(event) : event),
      });
      return posthog;
    })
    .catch(() => {
      loading = null;
      return null;
    });
  return loading;
}

function startAnalytics(settings: AnalyticsConfig) {
  void loadPostHog(settings).then((posthog) => {
    if (!posthog?.has_opted_out_capturing()) return;
    posthog.opt_in_capturing();
    posthog.startSessionRecording();
  });
}

function stopAnalytics() {
  void (loading ?? Promise.resolve(null)).then((posthog) => {
    if (posthog) {
      posthog.stopSessionRecording();
      // reset() clears consent state, so it has to run before opting out.
      posthog.reset(true);
      posthog.opt_out_capturing();
    }
    removePostHogStorage();
  });
}

/*
 * After withdrawal the identifier and session PostHog stored in this browser are removed.
 * The opt-out marker (__ph_opt_in_out_*) stays so a loaded instance keeps sending nothing.
 */
function removePostHogStorage() {
  for (const storage of [browserStorage(), browserSessionStorage()]) {
    if (!storage) continue;
    for (const key of Object.keys(storage)) if (key.startsWith("ph_")) storage.removeItem(key);
  }
}

interface ConsentContextValue {
  /** False when this build has no PostHog key: analytics are off and nothing is asked. */
  enabled: boolean;
  consent: Consent | null;
  choose: (consent: Consent) => void;
}

const ConsentContext = createContext<ConsentContextValue>({
  enabled: false,
  consent: null,
  choose: () => {},
});

export function AnalyticsConsentProvider({ children }: { children: ReactNode }) {
  const [consent, setConsent] = useState<Consent | null>(() =>
    config ? readConsent(browserStorage()) : null,
  );
  useEffect(() => {
    if (config && consent === "granted") startAnalytics(config);
  }, [consent]);
  const choose = useCallback((next: Consent) => {
    if (!config) return;
    writeConsent(browserStorage(), next);
    if (next === "denied") stopAnalytics();
    setConsent(next);
  }, []);
  return (
    <ConsentContext.Provider value={{ enabled: config !== null, consent, choose }}>
      {children}
    </ConsentContext.Provider>
  );
}

export function useAnalyticsConsent() {
  return useContext(ConsentContext);
}

export function ConsentBanner() {
  const { enabled, consent, choose } = useAnalyticsConsent();
  if (!enabled || consent !== null) return null;
  // The banner disappears after the answer, so focus moves to the page content.
  const answer = (next: Consent) => {
    choose(next);
    document.getElementById("main")?.focus({ preventScroll: true });
  };
  return (
    <section className="analytics-consent" aria-labelledby="analytics-consent-title">
      <div className="ct-notice">
        <div className="ct-notice__body">
          <h2 className="ct-label" id="analytics-consent-title">
            Analityka
          </h2>
          <p className="ct-two-tone">
            Czy możemy zbierać anonimowe odsłony, kliknięcia i zamaskowane nagranie sesji, żeby
            ulepszać prototyp?{" "}
            <span className="ct-ctx">
              Bez wpisanych treści. PostHog w UE. <Link to="/polityka-prywatnosci">Szczegóły</Link>
            </span>
          </p>
        </div>
        <div className="ct-actions">
          <Button variant="outline" onClick={() => answer("granted")}>
            Zgadzam się
          </Button>
          <Button variant="outline" onClick={() => answer("denied")}>
            Nie zgadzam się
          </Button>
        </div>
      </div>
    </section>
  );
}

/* Privacy page control: the choice can be changed as easily as it was made. */
export function ConsentControls() {
  const { enabled, consent, choose } = useAnalyticsConsent();
  if (!enabled) return <p className="ct-two-tone">W tej wersji strony analityka jest wyłączona.</p>;
  const status =
    consent === "granted"
      ? "Zgoda udzielona."
      : consent === "denied"
        ? "Brak zgody. Nic nie jest wysyłane."
        : "Nie wybrano. Do czasu wyboru nic nie jest wysyłane.";
  return (
    <div className="ct-actions analytics-consent__controls">
      <p role="status" className="ct-two-tone">
        {status}
      </p>
      {consent === "granted" ? (
        <Button variant="outline" onClick={() => choose("denied")}>
          Wycofaj zgodę
        </Button>
      ) : (
        <Button variant="outline" onClick={() => choose("granted")}>
          Zgadzam się
        </Button>
      )}
    </div>
  );
}
