import { usePostHog } from "@posthog/react";
import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import {
  currentPerson,
  nextStages,
  stageLabels,
  type Application,
  type Contribution,
  type Stage,
} from "@/features/prototype/model";
import { usePrototype } from "@/features/prototype/store";
import { NotFound } from "@/features/prototype/shell";
import { pl } from "@/lib/plural";
import "./screening.css";

/*
 * Screening view with the contribution card (P1, AIPH3 Q3.3), in the app-wide "Ciepły terminal"
 * design system (src/app/ct, applied on <html class="ct">).
 * Decisions reuse the domain stage machine (EMP-09); the card itself is prepared scenario data.
 */

const pad = (n: number) => String(n).padStart(2, "0");
const date = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`;
};
export { pl };
const fragment = (t: string) => (/^[a-ząćęłńóśźż]/.test(t.trim()) ? `…${t.trim()}` : t.trim());

type Decision = { tone: "invite" | "hold" | "reject" | "neutral"; label: string } | null;
export function decisionOf(stage: Stage): Decision {
  switch (stage) {
    case "submitted":
      return null;
    case "reviewed":
      return { tone: "hold", label: "wstrzymany" };
    case "interview_invited":
      return { tone: "invite", label: "zaproszony" };
    case "first_conversation_held":
      return { tone: "invite", label: "po rozmowie" };
    case "continued":
      return { tone: "invite", label: "kolejny etap" };
    case "hired":
      return { tone: "invite", label: "zatrudniony" };
    case "rejected":
      return { tone: "reject", label: "odrzucony" };
    case "withdrawn":
      return { tone: "neutral", label: "wycofał zgłoszenie" };
  }
}

/** Buttons for the current stage. "Zaproś" from a new application records review + invitation. */
export function actionsFor(stage: Stage): { label: string; path: Stage[]; primary?: boolean }[] {
  if (stage === "submitted")
    return [
      { label: "Zaproś na rozmowę", path: ["reviewed", "interview_invited"], primary: true },
      { label: "Wstrzymaj", path: ["reviewed"] },
      { label: "Odrzuć", path: ["rejected"] },
    ];
  if (stage === "reviewed")
    return [
      { label: "Zaproś na rozmowę", path: ["interview_invited"], primary: true },
      { label: "Odrzuć", path: ["rejected"] },
    ];
  return nextStages[stage].map((next, index) => ({
    label: stageLabels[next],
    path: [next],
    primary: index === 0 && next !== "rejected",
  }));
}

function ContributionChip({ contribution }: { contribution?: Contribution }) {
  if (!contribution) return <span className="ct-chip">brak karty</span>;
  if (contribution.status === "described")
    return <span className="ct-chip ct-chip--signal">wkład opisany</span>;
  if (contribution.status === "unclear")
    return <span className="ct-chip ct-chip--unclear">wkład niejasny</span>;
  return <span className="ct-chip">brak deklaracji</span>;
}
function DecisionChip({ stage, pending = false }: { stage: Stage; pending?: boolean }) {
  const decision = decisionOf(stage);
  if (!decision) return pending ? <span className="ct-chip">do decyzji</span> : null;
  const tone = decision.tone === "neutral" ? "" : ` ct-chip--${decision.tone}`;
  return <span className={`ct-chip${tone}`}>{decision.label}</span>;
}
function Score({ score }: { score: number }) {
  return (
    <span className="ct-score">
      Match {score} <span className="ct-score__note">(pomocniczo)</span>
    </span>
  );
}

function useCompanyApplications() {
  const { state } = usePrototype();
  const person = currentPerson(state)!;
  const company = state.companies.find((x) => x.id === person.companyId);
  const applications = state.applications
    .filter((x) => x.companyId === person.companyId)
    .sort((a, b) => a.events[0].at.localeCompare(b.events[0].at));
  return { company, applications };
}

/** Metric tiles double as list filters (v1.36); the choice lives in the URL so the detail view keeps it. */
type Filter = "all" | "described" | "unclear" | "decided";
const filterParam: Record<Exclude<Filter, "all">, string> = {
  described: "opisany",
  unclear: "niejasny",
  decided: "decyzje",
};
const matches = (a: Application, filter: Filter) =>
  filter === "all" ||
  (filter === "described" && a.contribution?.status === "described") ||
  (filter === "unclear" && a.contribution?.status !== "described") ||
  (filter === "decided" && a.stage !== "submitted");

function useFilter() {
  const [params, setParams] = useSearchParams();
  const value = params.get("filtr");
  const filter: Filter =
    (Object.keys(filterParam) as Exclude<Filter, "all">[]).find((k) => filterParam[k] === value) ??
    "all";
  const setFilter = (next: Filter) =>
    setParams(next === "all" ? {} : { filtr: filterParam[next] }, { replace: true });
  const search = filter === "all" ? "" : `?filtr=${filterParam[filter]}`;
  return { filter, setFilter, search };
}

function Scope({ children }: { children: ReactNode }) {
  return <div className="screening">{children}</div>;
}

function Rows({
  applications,
  currentId,
  compact = false,
  search = "",
}: {
  applications: Application[];
  currentId?: string;
  compact?: boolean;
  search?: string;
}) {
  return (
    <ul className="ct-list">
      {applications.map((a, index) => (
        <li key={a.id}>
          <Link
            className="ct-row"
            to={`/app/screening/${a.id}${search}`}
            aria-current={a.id === currentId ? "page" : undefined}
          >
            <span className="ct-label">{pad(index + 1)} /</span>
            <div>
              <h3 className="ct-row__title">{a.candidateName}</h3>
              <p className="ct-row__meta ct-two-tone">
                {a.contribution ? `${a.contribution.area}. ` : ""}
                {compact ? (
                  !a.contribution && <span className="ct-ctx">wysłane {date(a.events[0].at)}</span>
                ) : (
                  <span className="ct-ctx">
                    {a.jobTitle} · wysłane {date(a.events[0].at)}
                  </span>
                )}
              </p>
            </div>
            <div className="ct-row__side">
              <ContributionChip contribution={a.contribution} />
              {decisionOf(a.stage) ? <DecisionChip stage={a.stage} /> : <Score score={a.score} />}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ScreeningList() {
  const { company, applications } = useCompanyApplications();
  const { filter, setFilter, search } = useFilter();
  const visible = applications.filter((a) => matches(a, filter));
  const n = applications.length;
  const described = applications.filter((a) => a.contribution?.status === "described").length;
  const decided = applications.filter((a) => a.stage !== "submitted").length;
  const waiting = n - decided;
  return (
    <Scope>
      <div className="ct-page__title">
        <div>
          <h1>Screening zgłoszeń</h1>
          <p className="ct-two-tone">
            {company?.name}.{" "}
            <span className="ct-ctx">
              {waiting} {pl(waiting, "zgłoszenie czeka", "zgłoszenia czekają", "zgłoszeń czeka")} na
              decyzję.
            </span>
          </p>
        </div>
      </div>
      <div className="ct-metrics ct-metrics--filter" role="group" aria-label="Filtruj zgłoszenia">
        {(
          [
            ["all", n, pl(n, "zgłoszenie", "zgłoszenia", "zgłoszeń")],
            ["described", described, "wkład opisany"],
            ["unclear", n - described, "wkład niejasny lub brak"],
            ["decided", decided, pl(decided, "decyzja", "decyzje", "decyzji")],
          ] as const
        ).map(([key, count, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => setFilter(filter === key ? "all" : key)}
          >
            <b>{count}</b>
            <span className="ct-label">{label}</span>
          </button>
        ))}
      </div>
      <div className="ct-rule screening-gap">
        <h2 className="ct-label">
          <span className="ct-ix">01</span> Zgłoszenia
        </h2>
      </div>
      {visible.length ? (
        <Rows applications={visible} search={search} />
      ) : n ? (
        <div className="ct-empty">
          <span className="ct-label">Brak zgłoszeń w tym filtrze</span>
          <p>
            <button type="button" className="ct-btn" onClick={() => setFilter("all")}>
              <span>Pokaż wszystkie</span>
            </button>
          </p>
        </div>
      ) : (
        <div className="ct-empty">
          <span className="ct-label">Brak zgłoszeń</span>
          <p>Gdy kandydaci zaaplikują na Twoje oferty, zobaczysz ich tutaj.</p>
        </div>
      )}
      <p className="screening-note ct-two-tone">
        <span className="ct-ctx">
          Prototyp: karta wkładu to przygotowana symulacja z odpowiedzi kandydata, nie wynik modelu
          AI. Match Score jest stały dla scenariusza.
        </span>
      </p>
    </Scope>
  );
}

/** The answer sentence that contains a quote, with the quote highlighted. */
function Claim({
  answer,
  quote,
  highlight,
}: {
  answer: string;
  quote: string;
  highlight: boolean;
}) {
  const sentences = answer.match(/[^.]+\.?/g)?.map((s) => s.trim()) ?? [answer];
  const core = quote.replace(/\.$/, "");
  const sentence = sentences.find((s) => s.includes(core)) ?? quote;
  const start = sentence.indexOf(core);
  return (
    <p className="ct-claim">
      <q>
        {highlight && start >= 0 ? (
          <>
            {sentence.slice(0, start)}
            <mark>{core}</mark>
            {sentence.slice(start + core.length)}
          </>
        ) : (
          sentence
        )}
      </q>
    </p>
  );
}

function Step({
  n,
  title,
  aside,
  children,
}: {
  n: string;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="ct-step" aria-labelledby={`step-${n}`}>
      <div className="ct-step__head">
        <span className="ct-step__n" aria-hidden="true">
          {n}
        </span>
        <h3 className="ct-step__title" id={`step-${n}`}>
          {title}
        </h3>
        {aside && <span className="ct-step__aside">{aside}</span>}
      </div>
      <div className="ct-step__body">{children}</div>
    </section>
  );
}

function ContributionSteps({ application }: { application: Application }) {
  const c = application.contribution;
  const fullAnswer = (
    <details className="screening-gap">
      <summary className="ct-label screening-summary">Pełna odpowiedź kandydata</summary>
      <blockquote className="ct-quote screening-gap">{application.answer}</blockquote>
    </details>
  );
  if (!c)
    return (
      <Step n="01" title="Co zrobił sam" aside={<b>brak karty</b>}>
        <div className="ct-empty">
          <span className="ct-label">Brak karty wkładu</span>
          <p>
            Karta jest przygotowana tylko dla zgłoszeń ze scenariusza (symulacja). Przeczytaj pełną
            odpowiedź poniżej.
          </p>
        </div>
        {fullAnswer}
      </Step>
    );
  return (
    <>
      <Step
        n="01"
        title="Co zrobił sam"
        aside={
          <>
            źródło: <b>odpowiedź kandydata</b>
          </>
        }
      >
        {c.status === "described" &&
          c.own.map((quote) => (
            <Claim key={quote} answer={application.answer} quote={quote} highlight />
          ))}
        {c.status === "unclear" && (
          <>
            <div className="ct-empty">
              <span className="ct-label">Wkład niejasny</span>
              <p>
                Kandydat pisze o udziale, ale nie nazywa części, którą wykonał sam. Fragment o
                własnej pracy poniżej, bez podświetlenia.
              </p>
            </div>
            {c.own.map((quote) => (
              <div className="screening-gap" key={quote}>
                <Claim answer={application.answer} quote={quote} highlight={false} />
              </div>
            ))}
          </>
        )}
        {c.status === "missing" && (
          <div className="ct-empty">
            <span className="ct-label">Brak deklaracji wkładu</span>
            <p>Kandydat nie opisał, co zrobił sam. Pełna odpowiedź poniżej.</p>
          </div>
        )}
        <div className="ct-cells">
          <div className="ct-cell">
            <span className="ct-label">Obszar</span>
            <span className="ct-cell__value">{c.area}</span>
          </div>
          <div className="ct-cell">
            <span className="ct-label">Oferta</span>
            <span className="ct-cell__value">{application.jobTitle}</span>
          </div>
        </div>
        {fullAnswer}
      </Step>
      <Step n="02" title="Co zrobił zespół">
        {c.team.length ? (
          <p className="ct-two-tone">
            {c.team.map(fragment).join(" ")} <span className="ct-ctx">Słowa kandydata.</span>
          </p>
        ) : (
          <p className="ct-two-tone">
            <span className="ct-ctx">Kandydat nie opisał roli zespołu.</span>
          </p>
        )}
      </Step>
      <Step n="03" title="Jaki był wynik">
        {c.result.length ? (
          <p className="ct-two-tone">
            {c.result.map(fragment).join(" ")} <span className="ct-ctx">Słowa kandydata.</span>
          </p>
        ) : (
          <p className="ct-two-tone">
            <span className="ct-ctx">Wynik: nie podano. Kandydat nie opisał efektu pracy.</span>
          </p>
        )}
      </Step>
    </>
  );
}

function DecisionStep({ application }: { application: Application }) {
  const { run } = usePrototype();
  const posthog = usePostHog();
  const [note, setNote] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const statusRef = useRef<HTMLParagraphElement>(null);
  const pendingFocus = useRef(false);
  const actions = actionsFor(application.stage);
  const decision = decisionOf(application.stage);

  useLayoutEffect(() => {
    if (pendingFocus.current) {
      statusRef.current?.focus();
      pendingFocus.current = false;
    }
  }, [application.stage]);

  function apply(path: Stage[]) {
    for (const [index, stage] of path.entries()) {
      const ok = run({
        type: "stage",
        applicationId: application.id,
        stage,
        note: index === path.length - 1 ? note : "",
      });
      if (!ok) return;
    }
    const after = decisionOf(path.at(-1)!);
    posthog?.capture("application_stage_changed", {
      application_id: application.id,
      from_stage: application.stage,
      to_stage: path.at(-1),
      transition_count: path.length,
    });
    setNote("");
    setAnnouncement(`Zapisano: ${after?.label ?? stageLabels[path.at(-1)!]}.`);
    pendingFocus.current = true;
  }

  return (
    <Step n="04" title="Decyzja">
      <div className="screening-stack">
        {actions.length > 0 && (
          <>
            <label className="ct-field">
              <span>Notatka (opcjonalnie, widzi ją tylko pracodawca)</span>
              <textarea
                className="ct-textarea"
                maxLength={12000}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Dlaczego zapraszasz, wstrzymujesz albo odrzucasz…"
              />
            </label>
            <div className="ct-actions" role="group" aria-label="Decyzja">
              {actions.map((action) => (
                <button
                  key={action.label}
                  type="button"
                  className={`ct-btn${action.primary ? " ct-btn--primary" : ""}`}
                  onClick={() => apply(action.path)}
                >
                  <span>{action.label}</span>
                  {action.primary && <span aria-hidden="true">→</span>}
                </button>
              ))}
            </div>
          </>
        )}
        <p className="ct-two-tone" tabIndex={-1} ref={statusRef}>
          {decision ? (
            <>
              Stan: {decision.label}.{" "}
              <span className="ct-ctx">
                {actions.length
                  ? "Możesz przejść do kolejnego etapu."
                  : "Brak kolejnych działań w tym procesie."}
              </span>
            </>
          ) : (
            <span className="ct-ctx">
              Decyzja zapisuje się w tej przeglądarce. Nic nie jest wysyłane do kandydata.
            </span>
          )}
        </p>
        <p role="status" className="sr-only">
          {announcement}
        </p>
        <div>
          <h4 className="ct-label screening-history">Historia procesu</h4>
          <ul className="ct-timeline">
            {application.events.map((event, index) => (
              <Fragment key={`${index}-${event.at}`}>
                <li>
                  <span>
                    {stageLabels[event.stage]}
                    {event.note ? ` — ${event.note}` : ""}
                  </span>
                  <span className="ct-dots" aria-hidden="true" />
                  <span className="ct-label">{date(event.at)}</span>
                </li>
              </Fragment>
            ))}
          </ul>
        </div>
      </div>
    </Step>
  );
}

export function ScreeningDetail() {
  const { id } = useParams();
  const { applications: all } = useCompanyApplications();
  const { filter, search } = useFilter();
  const filtered = all.filter((a) => matches(a, filter));
  // A decision can move the open application out of the filter; then the whole list stays in view.
  const applications = filtered.some((a) => a.id === id) ? filtered : all;
  // Each application opens at the top; hash navigation keeps the previous scroll otherwise.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [id]);
  const index = applications.findIndex((a) => a.id === id);
  if (index < 0) return <NotFound />;
  const application = applications[index];
  const prev = applications[index - 1];
  const next = applications[index + 1];
  return (
    <Scope>
      <nav className="screening-nav" aria-label="Nawigacja po zgłoszeniach">
        <Link className="ct-btn" to={`/app/screening${search}`}>
          <span>← Lista</span>
        </Link>
        <span className="ct-label">
          {pad(index + 1)} / {pad(applications.length)}
        </span>
        <span className="screening-nav__pn">
          {prev ? (
            <Link className="ct-btn" to={`/app/screening/${prev.id}${search}`}>
              <span>↑ Poprzednie</span>
            </Link>
          ) : (
            <span className="ct-btn" aria-disabled="true">
              <span>↑ Poprzednie</span>
            </span>
          )}
          {next ? (
            <Link className="ct-btn" to={`/app/screening/${next.id}${search}`}>
              <span>↓ Następne</span>
            </Link>
          ) : (
            <span className="ct-btn" aria-disabled="true">
              <span>↓ Następne</span>
            </span>
          )}
        </span>
      </nav>
      <div className="screening-detail">
        <aside className="screening-side" aria-label="Lista zgłoszeń">
          <div className="ct-rule">
            <h2 className="ct-label">
              <span className="ct-ix">01</span> Zgłoszenia
            </h2>
          </div>
          <Rows
            applications={applications}
            currentId={application.id}
            search={applications === filtered ? search : ""}
            compact
          />
        </aside>
        <article className="ct-panel" key={application.id}>
          <header className="ct-panel__head">
            <div className="screening-head">
              <h1 className="ct-name">{application.candidateName}</h1>
              <DecisionChip stage={application.stage} pending />
            </div>
            <p className="ct-two-tone screening-sub">
              {application.contribution ? `${application.contribution.area}. ` : ""}
              <span className="ct-ctx">
                {application.jobTitle} · wysłane {date(application.events[0].at)}
              </span>
            </p>
            <Score score={application.score} />
          </header>
          <ContributionSteps application={application} />
          <DecisionStep application={application} />
        </article>
      </div>
    </Scope>
  );
}
