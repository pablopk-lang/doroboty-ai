import { usePostHog } from "@posthog/react";
import { PageTitle } from "./shell";
export function CasePage() {
  const posthog = usePostHog();
  return (
    <>
      <PageTitle>Materiały case study</PageTitle>
      <section className="ct-panel prototype-form app-form" aria-labelledby="case-baseline">
        <div className="ct-rule">
          <h2 className="ct-label" id="case-baseline">
            <span className="ct-ix">01</span> Etap początkowy
          </h2>
        </div>
        <p className="ct-two-tone">
          Zespół chce zwiększyć liczbę ukończonych aplikacji.{" "}
          <span className="ct-ctx">
            Sprawdź, gdzie użytkownicy rezygnują i co dzieje się po wysłaniu zgłoszenia.
          </span>
        </p>
        <p>
          Dane historyczne są osobnym materiałem dydaktycznym. Twoje działania w prototypie nie
          zmieniają tych wyników.
        </p>
        <div className="ct-actions">
          <a
            className="ct-btn ct-btn--primary"
            href={`${import.meta.env.BASE_URL}case/baseline.csv`}
            download
            onClick={() => posthog?.capture("case_baseline_downloaded")}
          >
            <span>Pobierz dane etapu początkowego</span>
            <span aria-hidden="true">↓</span>
          </a>
        </div>
      </section>
    </>
  );
}
