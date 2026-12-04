import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { usePostHog } from "@posthog/react";
import { pl } from "@/lib/plural";
import { createPostHogLogger } from "@/lib/posthog-logger";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router";
import { BackLink } from "@/components/back-link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { JobCard } from "@/features/jobs/job-card";
import { ApplicationOfferPreview } from "@/features/jobs/application-offer-preview";
import { usePrototype } from "./store";
import {
  currentPerson,
  publishedJobs,
  stageLabels,
  stages,
  MIN_APPLICATION_ANSWER_LENGTH,
  type Application,
  type Stage,
} from "./model";
import { PageTitle, Empty, NotFound, Notice } from "./shell";
import { CvAttachment } from "./cv-attachment";
import { MatchScore } from "./match-score";
import { StageChip } from "@/features/applications/stage-chip";
import { decisionOf } from "@/features/screening/screening";
import { RecruitingApplication } from "./recruiting-application";
import { CandidateApplication } from "./candidate-application";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="ct-field field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function PersonPicker() {
  const { state, run } = usePrototype();
  const posthog = usePostHog();
  const activePerson = currentPerson(state);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get("next");
  const audience = params.get("audience");
  const people =
    audience === "candidate" || audience === "employer"
      ? state.people.filter((person) => person.role === audience && !person.scenarioOnly)
      : state.people.filter((person) => !person.scenarioOnly);
  const safeNext = next && /^\/(?!\/)/.test(next) && !next.startsWith("/auth") ? next : null;
  const roleLabel = {
    candidate: "kandydat",
    employer: "pracodawca",
    operator: "prowadzący",
  } as const;
  return (
    <section className="ct-page person-picker">
      <div className="ct-page__title">
        <div>
          <h1>Wybierz osobę</h1>
          <p className="ct-two-tone">
            Wybierz profil, z którego chcesz korzystać w prototypie.{" "}
            <span className="ct-ctx">Hasło nie jest potrzebne.</span>
          </p>
        </div>
      </div>
      <div className="ct-rule">
        <h2 className="ct-label">
          {people.length} {pl(people.length, "osoba", "osoby", "osób")}
        </h2>
      </div>
      <ul className="ct-list">
        {people.map((person, index) => (
          <li key={person.id}>
            <div className="ct-row ct-row--action person-picker__row">
              <span className="ct-label">{String(index + 1).padStart(2, "0")} /</span>
              <div>
                <h3 className="ct-row__title">{person.name}</h3>
                <p className="ct-row__meta">
                  {person.headline} · {roleLabel[person.role]}
                </p>
              </div>
              <div className="ct-row__side">
                <Button
                  variant="outline"
                  className="ct-row__action"
                  onClick={() => {
                    if (run({ type: "select_person", id: person.id })) {
                      if (activePerson?.id !== person.id) {
                        if (activePerson) posthog?.reset();
                        posthog?.identify(person.id, { name: person.name, role: person.role });
                      }
                      posthog?.capture("person_selected", { role: person.role });
                    }
                    navigate(
                      person.role === "candidate"
                        ? (safeNext ?? "/app")
                        : person.role === "employer"
                          ? "/app/oferty"
                          : "/app/case",
                    );
                  }}
                >
                  Wejdź jako {person.name}
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
export function RequireRole({
  role,
  children,
}: {
  role?: "candidate" | "employer" | "operator";
  children: ReactNode;
}) {
  const { state } = usePrototype();
  const person = currentPerson(state);
  if (!person) return <PersonPicker />;
  if (role && person.role !== role)
    return (
      <Empty label="Brak dostępu">
        <p>
          Ten widok jest dostępny dla{" "}
          {role === "candidate" ? "kandydata" : role === "employer" ? "pracodawcy" : "prowadzącego"}
          .
        </p>
        <Link className={buttonVariants({ variant: "outline" })} to="/auth/sign-in">
          Zmień osobę
        </Link>
      </Empty>
    );
  return children;
}
export function WorkspaceHome() {
  const { state } = usePrototype();
  const person = currentPerson(state)!;
  if (person.role === "operator") return <Navigate to="/app/case" replace />;
  const candidate = person.role === "candidate";
  const applications = state.applications.filter((a) =>
    candidate ? a.candidateId === person.id : a.companyId === person.companyId,
  );
  return (
    <>
      <PageTitle
        lead={
          <>
            {person.headline}.{" "}
            <span className="ct-ctx">{candidate ? "Strefa kandydata" : "Strefa pracodawcy"}</span>
          </>
        }
      >
        Witaj, {person.name.split(" ")[0]}
      </PageTitle>
      {(() => {
        const second = candidate
          ? state.saved.filter((x) => x.candidateId === person.id).length
          : state.jobs.filter((x) => x.companyId === person.companyId).length;
        const active = applications.filter(
          (x) => !["rejected", "withdrawn", "hired"].includes(x.stage),
        ).length;
        const metrics: [number, string][] = [
          [applications.length, pl(applications.length, "aplikacja", "aplikacje", "aplikacji")],
          [
            second,
            candidate
              ? pl(second, "zapisana oferta", "zapisane oferty", "zapisanych ofert")
              : pl(second, "twoja oferta", "twoje oferty", "twoich ofert"),
          ],
          [active, "w trakcie procesu"],
        ];
        return (
          <div className="ct-metrics app-metrics--3">
            {metrics.map(([value, label]) => (
              <div key={label}>
                <b>{value}</b>
                <span className="ct-label">{label}</span>
              </div>
            ))}
          </div>
        );
      })()}
      <div className="ct-actions">
        <Link className={buttonVariants()} to={candidate ? "/oferty" : "/app/kandydaci"}>
          {candidate ? "Przeglądaj oferty" : "Przejrzyj kandydatów"}
        </Link>
        <Link
          className={buttonVariants({ variant: "outline" })}
          to={candidate ? "/app/profil" : "/app/oferty"}
        >
          {candidate ? "Edytuj profil" : "Zarządzaj ofertami"}
        </Link>
      </div>
    </>
  );
}
export function ProfilePage({ preview = false }: { preview?: boolean }) {
  const { state, run } = usePrototype();
  const posthog = usePostHog();
  const person = currentPerson(state)!;
  const [message, setMessage] = useState("");
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    if (
      run({
        type: "profile",
        value: {
          name: String(data.get("name")),
          headline: String(data.get("headline")),
          bio: String(data.get("bio")),
          location: String(data.get("location")),
        },
      })
    ) {
      posthog?.capture("profile_saved", { has_bio: Boolean(String(data.get("bio")).trim()) });
      setMessage("Profil został zapisany.");
    }
  }
  return (
    <>
      <PageTitle
        action={
          <Link
            to={preview ? "/app/profil" : "/app/profil/podglad"}
            className={buttonVariants({ variant: "outline" })}
          >
            {preview ? "Edytuj profil" : "Podgląd profilu"}
          </Link>
        }
      >
        {preview ? person.name : "Twój profil"}
      </PageTitle>
      {preview ? (
        <div className="ct-panel">
          <dl className="ct-dl">
            <div className="is-wide">
              <dt>Nagłówek zawodowy</dt>
              <dd>{person.headline}</dd>
            </div>
            <div>
              <dt>Lokalizacja</dt>
              <dd>{person.location}</dd>
            </div>
          </dl>
          {/* a paragraph never goes in mono (rule 4), so the bio sits outside the statement */}
          <div className="ct-pad profile-bio">
            <span className="ct-label">O mnie</span>
            <p className={person.bio ? undefined : "ct-cell__value--missing"}>
              {person.bio || "nie podano"}
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={save} className="ct-panel prototype-form app-form">
          <Field label="Imię i nazwisko">
            <Input name="name" required maxLength={200} defaultValue={person.name} />
          </Field>
          <Field label="Nagłówek zawodowy">
            <Input name="headline" required maxLength={200} defaultValue={person.headline} />
          </Field>
          <Field label="Lokalizacja">
            <Input name="location" required maxLength={200} defaultValue={person.location} />
          </Field>
          <Field label="O mnie">
            <Textarea name="bio" maxLength={12000} defaultValue={person.bio} />
          </Field>
          <div className="ct-actions">
            <Button type="submit">Zapisz profil</Button>
          </div>
          {message && (
            <p role="status" className="form-status">
              {message}
            </p>
          )}
        </form>
      )}
      <section className="ct-section" aria-labelledby="profile-cv">
        <div className="ct-rule">
          <h2 className="ct-label" id="profile-cv">
            CV
          </h2>
        </div>
        <CvAttachment candidateId={person.id} fallbackText={person.cv} />
      </section>
    </>
  );
}
export function SavedPage() {
  const { state } = usePrototype();
  const person = currentPerson(state)!;
  const jobs = publishedJobs(state).filter((job) =>
    state.saved.some((x) => x.candidateId === person.id && x.jobId === job.id),
  );
  return (
    <>
      <PageTitle>Zapisane oferty</PageTitle>
      {jobs.length ? (
        <ul className="ct-list">
          {jobs.map((job) => (
            <li key={job.id}>
              <JobCard job={job} saved />
            </li>
          ))}
        </ul>
      ) : (
        <Empty label="Brak zapisanych ofert">
          <p>Nie masz jeszcze zapisanych ofert.</p>
          <Link className={buttonVariants({ variant: "outline" })} to="/oferty">
            Przeglądaj oferty
          </Link>
        </Empty>
      )}
    </>
  );
}
export function ApplyPage() {
  const { slug } = useParams();
  const { state, run } = usePrototype();
  const posthog = usePostHog();
  const posthogLogger = createPostHogLogger(posthog);
  const person = currentPerson(state)!;
  const navigate = useNavigate();
  const job = publishedJobs(state).find((x) => x.slug === slug);
  const draft = state.drafts.find((x) => x.jobId === job?.id && x.candidateId === person.id);
  const notes = draft?.notes ?? "";
  const generated = draft?.generated ?? "";
  const [answer, setAnswer] = useState(draft?.answer ?? "");
  const [consent, setConsent] = useState(false);
  const [message, setMessage] = useState("");
  const [attempted, setAttempted] = useState(false);
  const answerInput = useRef<HTMLTextAreaElement>(null);
  const sendButton = useRef<HTMLButtonElement>(null);
  const submittedOnce = useRef(false);
  const [submitted, setSubmitted] = useState(false);
  useEffect(() => {
    if (!submitted) return;
    // No celebration animation (Ciepły terminal rule 10): the list confirms the sent application.
    const timeout = window.setTimeout(() => navigate("/app/aplikacje?wyslano=1"), 0);
    return () => window.clearTimeout(timeout);
  }, [submitted, navigate]);
  const answerLength = answer.trim().length;
  const answerInvalid = attempted && answerLength < MIN_APPLICATION_ANSWER_LENGTH;
  const consentInvalid = attempted && !consent;
  if (!job) return <NotFound />;
  const existing = state.applications.find(
    (x) => x.jobId === job.id && x.candidateId === person.id,
  );
  if (existing && !submitted)
    return (
      <section className="ct-page">
        <Notice label="Aplikacja wysłana">Aplikacja na tę ofertę została już wysłana.</Notice>
        <div className="ct-actions">
          <Link to={`/app/aplikacje/${existing.id}`} className={buttonVariants()}>
            Zobacz aplikację
          </Link>
        </div>
      </section>
    );
  function submit(e: FormEvent) {
    e.preventDefault();
    if (submittedOnce.current) return;
    setAttempted(true);
    if (answerLength < MIN_APPLICATION_ANSWER_LENGTH) {
      answerInput.current?.focus();
      return;
    }
    if (!consent) {
      document.getElementById("application-consent")?.focus();
      return;
    }
    if (run({ type: "submit", jobId: job!.id, notes, generated, answer, consent })) {
      posthog?.capture("application_submitted", {
        job_id: job!.id,
        job_category: job!.category,
        answer_length: answerLength,
      });
      posthogLogger.info("application submission completed", {
        job_category: job!.category,
        answer_length: answerLength,
      });
      submittedOnce.current = true;
      setSubmitted(true);
    }
  }
  return (
    <section className="ct-page application-page">
      <BackLink to={`/oferty/${job.slug}`} current="Aplikuj">
        {job.title}
      </BackLink>
      <div className="ct-page__title">
        <div>
          <h1>Aplikuj na ofertę</h1>
          <p className="ct-two-tone">
            Sprawdź ofertę. <span className="ct-ctx">Opowiedz, dlaczego pasujesz do tej roli.</span>
          </p>
        </div>
      </div>
      <div className="ct-cols application-layout">
        <ApplicationOfferPreview job={job} />
        <form
          noValidate
          onSubmit={submit}
          className="ct-panel application-form"
          aria-labelledby="application-form-title"
        >
          <header className="ct-panel__head">
            <h2 className="ct-row__title" id="application-form-title">
              Twoja aplikacja
            </h2>
            <p className="ct-row__meta">
              Aplikujesz jako <strong>{person.name}</strong>.
            </p>
          </header>
          <section className="ct-step" aria-labelledby="application-cv-title">
            <div className="ct-step__head">
              <span className="ct-step__n">01</span>
              <h3 className="ct-step__title" id="application-cv-title">
                Twoje CV
              </h3>
              <span className="ct-step__aside">z Twojego profilu</span>
            </div>
            <div className="ct-step__body">
              <p className="application-help">Do aplikacji dołączymy CV z Twojego profilu.</p>
              <CvAttachment
                candidateId={person.id}
                fallbackText={person.cv}
                layout="row"
                contextLabel="CV z Twojego profilu"
              />
            </div>
          </section>
          <section className="ct-step" aria-label="Odpowiedź do aplikacji">
            <div className="ct-step__head">
              <span className="ct-step__n">02</span>
              <h3 className="ct-step__title">Twoja odpowiedź</h3>
            </div>
            <div className="ct-step__body">
              <Field label="Dlaczego pasujesz do tej roli?">
                <Textarea
                  disabled={submitted}
                  ref={answerInput}
                  required
                  minLength={MIN_APPLICATION_ANSWER_LENGTH}
                  maxLength={12000}
                  aria-invalid={answerInvalid || undefined}
                  aria-describedby="application-answer-help"
                  value={answer}
                  onChange={(e) => {
                    setAnswer(e.target.value);
                    setConsent(false);
                  }}
                />
              </Field>
              <p
                id="application-answer-help"
                role={answerInvalid ? "alert" : undefined}
                className={answerInvalid ? "ct-error" : "ct-hint"}
              >
                {answerInvalid ? (
                  `Odpowiedź jest za krótka. Wpisz co najmniej ${MIN_APPLICATION_ANSWER_LENGTH} znaków (obecnie: ${answerLength}).`
                ) : (
                  <>
                    <span>Minimum {MIN_APPLICATION_ANSWER_LENGTH} znaków.</span>
                    <span className="is-num">Obecnie: {answerLength}</span>
                  </>
                )}
              </p>
            </div>
          </section>
          <div className="ct-step application-submit">
            <div className="ct-step__head">
              <span className="ct-step__n">03</span>
              <h3 className="ct-step__title">Wyślij</h3>
            </div>
            <div className="ct-step__body ct-stack">
              <label className="ct-check app-check application-consent">
                <Checkbox
                  id="application-consent"
                  disabled={submitted}
                  checked={consent}
                  onCheckedChange={(v) => setConsent(v)}
                  aria-invalid={consentInvalid || undefined}
                  aria-describedby={consentInvalid ? "application-consent-error" : undefined}
                  aria-label="Zatwierdzam treść i przesłanie aplikacji"
                />
                <span>
                  Zatwierdzam treść aplikacji i przesłanie profilu oraz przykładowego CV pracodawcy.
                </span>
              </label>
              {consentInvalid && (
                <p id="application-consent-error" className="ct-error" role="alert">
                  Zatwierdź treść aplikacji i jej przesłanie pracodawcy.
                </p>
              )}
              <div className="ct-actions">
                <Button
                  ref={sendButton}
                  type="submit"
                  disabled={submitted}
                  className="application-send"
                >
                  {submitted ? "Wysłano" : "Wyślij aplikację"}
                </Button>
                <Button
                  type="button"
                  disabled={submitted}
                  variant="outline"
                  onClick={() => {
                    if (run({ type: "draft", jobId: job.id, notes, generated, answer })) {
                      posthog?.capture("application_draft_saved", {
                        job_id: job.id,
                        answer_length: answer.trim().length,
                      });
                      setMessage("Szkic został zapisany.");
                    }
                  }}
                >
                  Zapisz szkic
                </Button>
              </div>
              <p
                role="status"
                className={submitted || !message ? "sr-only" : "application-save-status"}
              >
                {submitted ? "Wysłano aplikację. Otwieramy listę Twoich aplikacji." : message}
              </p>
              <p className="application-help">
                Prototyp: aplikacja zostaje w tym przeglądarkowym scenariuszu.
              </p>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
/* Employer candidate list: stage groups, offer and sort live in the URL so the detail view's back link keeps them. */
type StageGroup = "all" | "new" | "active" | "closed";
const stageGroups: [StageGroup, string, string, readonly Stage[]][] = [
  ["all", "", "Wszyscy", stages],
  ["new", "do-decyzji", "Do decyzji", ["submitted"]],
  [
    "active",
    "w-procesie",
    "W procesie",
    ["reviewed", "interview_invited", "first_conversation_held", "continued"],
  ],
  ["closed", "zakonczone", "Zakończone", ["hired", "rejected", "withdrawn"]],
];
const sortOptions = [
  ["", "Sortuj: najnowsze"],
  ["najstarsze", "Sortuj: najstarsze"],
  ["match", "Sortuj: najwyższy Match"],
  ["etap", "Sortuj: najdalszy etap"],
  ["nazwisko", "Sortuj: nazwisko A–Z"],
] as const;
// Furthest along first; closed processes last.
const stageRank: Record<Stage, number> = {
  hired: 0,
  continued: 1,
  first_conversation_held: 2,
  interview_invited: 3,
  reviewed: 4,
  submitted: 5,
  withdrawn: 6,
  rejected: 7,
};
const surname = (name: string) => name.trim().split(/\s+/).at(-1) ?? name;
const sentAt = (a: Application) => a.events[0].at;
function sortApplications(list: Application[], sort: string) {
  const byName = (a: Application, b: Application) =>
    surname(a.candidateName).localeCompare(surname(b.candidateName), "pl") ||
    a.candidateName.localeCompare(b.candidateName, "pl");
  const compare: Record<string, (a: Application, b: Application) => number> = {
    najstarsze: (a, b) => sentAt(a).localeCompare(sentAt(b)),
    match: (a, b) => b.score - a.score || byName(a, b),
    etap: (a, b) => stageRank[a.stage] - stageRank[b.stage] || b.score - a.score,
    nazwisko: byName,
  };
  return [...list].sort(compare[sort] ?? ((a, b) => sentAt(b).localeCompare(sentAt(a))));
}

export function ApplicationsPage({ employer = false }: { employer?: boolean }) {
  const { state } = usePrototype();
  const person = currentPerson(state)!;
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const setParam = (key: string, value: string) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        next.delete("wyslano");
        return next;
      },
      { replace: true },
    );
  const own = state.applications.filter((x) =>
    employer ? x.companyId === person.companyId : x.candidateId === person.id,
  );
  const companyJobs = employer
    ? state.jobs.filter((job) => own.some((a) => a.jobId === job.id))
    : [];
  const jobSlug = params.get("oferta") ?? "";
  const job = companyJobs.find((x) => x.slug === jobSlug);
  const group =
    stageGroups.find(([, param]) => param === (params.get("etap") ?? "")) ?? stageGroups[0];
  const sort = sortOptions.some(([value]) => value === params.get("sort"))
    ? (params.get("sort") ?? "")
    : "";
  const searched = own.filter(
    (x) =>
      (!job || x.jobId === job.id) &&
      `${x.candidateName} ${x.jobTitle}`
        .toLocaleLowerCase("pl")
        .includes(query.toLocaleLowerCase("pl")),
  );
  const applications = employer
    ? sortApplications(
        searched.filter((x) => group[3].includes(x.stage)),
        sort,
      )
    : searched;
  const filtered = Boolean(query || job || group[0] !== "all");
  const reset = () => setParams({}, { replace: true });
  return (
    <>
      <PageTitle
        lead={
          <>
            {own.length} {pl(own.length, "aplikacja", "aplikacje", "aplikacji")}.{" "}
            <span className="ct-ctx">
              {employer ? "Zgłoszenia do ofert Twojej firmy." : "Twoje zgłoszenia i ich etap."}
            </span>
          </>
        }
      >
        {employer ? "Kandydaci" : "Moje aplikacje"}
      </PageTitle>
      {params.has("wyslano") && (
        <Notice label="Aplikacja wysłana">Aplikacja została wysłana.</Notice>
      )}
      <div className={employer ? "applications-toolbar" : undefined}>
        <label className="ct-search applications-search">
          <span className="ct-sr-only">
            {employer ? "Szukaj kandydata lub oferty" : "Szukaj oferty"}
          </span>
          <input
            className="ct-input"
            aria-label={employer ? "Szukaj kandydata lub oferty" : "Szukaj oferty"}
            placeholder={employer ? "Szukaj kandydata lub oferty" : "Szukaj oferty"}
            value={query}
            onChange={(e) => setParam("q", e.target.value)}
          />
        </label>
        {employer && (
          <>
            <label>
              <span className="ct-sr-only">Oferta</span>
              <select
                className="ct-input app-native-select"
                aria-label="Oferta"
                value={job?.slug ?? ""}
                onChange={(e) => setParam("oferta", e.target.value)}
              >
                <option value="">Wszystkie oferty</option>
                {companyJobs.map((x) => (
                  <option key={x.id} value={x.slug}>
                    {x.title} ({own.filter((a) => a.jobId === x.id).length})
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="ct-sr-only">Sortowanie</span>
              <select
                className="ct-input app-native-select"
                aria-label="Sortowanie"
                value={sort}
                onChange={(e) => setParam("sort", e.target.value)}
              >
                {sortOptions.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
      </div>
      {employer && (
        <div className="applications-filters">
          <div className="ct-seg" role="group" aria-label="Etap procesu">
            {stageGroups.map(([key, param, label, members]) => (
              <button
                key={key}
                type="button"
                aria-pressed={group[0] === key}
                onClick={() => setParam("etap", param)}
              >
                {label} <b>{searched.filter((x) => members.includes(x.stage)).length}</b>
              </button>
            ))}
          </div>
          {filtered && (
            <button type="button" className="ct-btn app-btn--sm" onClick={reset}>
              <span>Wyczyść filtry</span>
            </button>
          )}
        </div>
      )}
      <div className="ct-section">
        <div className="ct-rule applications-head">
          <h2 className="ct-label">
            <span className="ct-ix">01</span> {employer ? "Zgłoszenia" : "Aplikacje"}
          </h2>
          {employer && (
            <span className="ct-label" role="status">
              {filtered ? `${applications.length} z ${own.length}` : own.length}
            </span>
          )}
        </div>
        {applications.length ? (
          <ul className="ct-list">
            {applications.map((a, index) => (
              <li key={a.id}>
                <div className="ct-row ct-row--action">
                  <span className="ct-label">{String(index + 1).padStart(2, "0")} /</span>
                  <div>
                    <h3 className="ct-row__title">
                      <Link
                        className="ct-row__action"
                        to={
                          employer
                            ? `/app/kandydaci/${a.id}${params.size ? `?${params}` : ""}`
                            : `/app/aplikacje/${a.id}`
                        }
                      >
                        {employer ? a.candidateName : a.jobTitle}
                      </Link>
                    </h3>
                    <p className="ct-row__meta ct-two-tone">
                      {employer
                        ? a.jobTitle
                        : state.companies.find((x) => x.id === a.companyId)?.name}{" "}
                      <span className="ct-ctx">
                        · {stageLabels[a.stage]}
                        {employer && ` · wysłane ${shortDate(sentAt(a))}`}
                      </span>
                    </p>
                    {employer && <p className="ct-row__meta application-summary">{a.summary}</p>}
                  </div>
                  <div className="ct-row__side">
                    {/* rule 11: before a decision the score, after it the decision chip */}
                    {decisionOf(a.stage) ? (
                      <StageChip stage={a.stage} />
                    ) : (
                      <MatchScore score={a.score} />
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>
            Brak aplikacji spełniających kryteria.
            {employer && filtered && (
              <>
                {" "}
                <button type="button" className="ct-btn app-btn--sm" onClick={reset}>
                  <span>Wyczyść filtry</span>
                </button>
              </>
            )}
          </Empty>
        )}
      </div>
    </>
  );
}
const shortDate = (iso: string) => {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`;
};
export function ApplicationDetail({ employer = false }: { employer?: boolean }) {
  const { id } = useParams();
  const { state } = usePrototype();
  const person = currentPerson(state)!;
  const application = state.applications.find(
    (x) =>
      x.id === id && (employer ? x.companyId === person.companyId : x.candidateId === person.id),
  );
  if (!application) return <NotFound />;
  if (employer) return <RecruitingApplication key={application.id} application={application} />;
  return <CandidateApplication key={application.id} application={application} />;
}
