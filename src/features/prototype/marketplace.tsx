import { usePostHog } from "@posthog/react";
import { Link, useLocation, useParams, useSearchParams } from "react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { MapPin } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { BackLink } from "@/components/back-link";
import { ResponsivePanel } from "@/components/responsive-panel";
import { SalaryFact } from "@/features/jobs/salary-fact";
import { functionLabels } from "@/features/jobs/presentation";
import { CompanyLogo } from "@/features/jobs/company-logo";
import { JobCard } from "@/features/jobs/job-card";
import { JobFiltersForm } from "@/features/jobs/job-filters";
import { JobPagination } from "@/features/jobs/job-pagination";
import { JobDescription } from "@/features/jobs/job-description";
import { filterJobs, parseJobFilters } from "@/features/jobs/filters";
import { paginateJobs, jobListingHref } from "@/features/jobs/pagination";
import {
  categoryLabels,
  remoteLabels,
  seniorityLabels,
  contractLabels,
} from "@/features/jobs/presentation";
import type { JobWithCompany } from "@/features/jobs/types";
import { usePrototype } from "./store";
import { currentPerson, publishedJobs } from "./model";
import { NotFound } from "./shell";
import { pl } from "@/lib/plural";

function LocalMap({ jobs }: { jobs: JobWithCompany[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const job = jobs.find((x) => x.id === selected);
  const located = jobs.filter((x) => x.coordinates);
  const locationKey = (x: JobWithCompany) => x.locations[0].trim().toLocaleLowerCase("pl");
  const markers = located.filter(
    (x, index) => located.findIndex((other) => locationKey(other) === locationKey(x)) === index,
  );
  const locationCount = (x: JobWithCompany) =>
    located.filter((other) => locationKey(other) === locationKey(x)).length;
  return (
    <div className="prototype-map-layout">
      <div className="prototype-map" role="region" aria-label="Mapa ofert w Polsce">
        <svg viewBox="0 0 600 520" aria-hidden="true">
          <path
            d="M140 45 220 65 320 40 375 60 440 50 505 150 480 240 520 335 440 420 355 435 310 480 230 435 150 445 90 350 70 260 95 160Z"
            fill="var(--gui-surface-muted)"
            stroke="var(--gui-edge)"
            strokeWidth="2"
          />
        </svg>
        {markers.map((x) => (
          <Button
            key={x.id}
            className="prototype-map-pin"
            size="icon-sm"
            variant={selected === x.id ? "default" : "outline"}
            style={{
              left: `${((x.coordinates!.longitude - 14) / 11) * 80 + 10}%`,
              top: `${((55 - x.coordinates!.latitude) / 6) * 80 + 10}%`,
            }}
            aria-label={`${x.locations.join(" / ")}: ${locationCount(x)} ofert`}
            aria-pressed={selected === x.id}
            onClick={() => setSelected(x.id)}
          >
            {locationCount(x) > 1 ? locationCount(x) : <MapPin />}
          </Button>
        ))}
      </div>
      <div className="prototype-panel">
        {job ? (
          <>
            <h2>{job.title}</h2>
            <p className="mt-3 text-sm text-muted-foreground">
              Oferty w tej lokalizacji: {locationCount(job)}
            </p>
            <p className="my-3">
              {job.company.name} · {job.locations.join(" / ")}
            </p>
            <Link to={`/oferty/${job.slug}`} className={buttonVariants({ variant: "outline" })}>
              Zobacz rolę
            </Link>
          </>
        ) : (
          <p>Wybierz znacznik, aby zobaczyć ofertę.</p>
        )}
        <ul className="mt-5 space-y-3">
          {jobs.map((x) => (
            <li key={x.id}>
              <Link className="text-[var(--gui-link)] underline" to={`/oferty/${x.slug}`}>
                {x.title} · {x.company.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
export function JobsPage() {
  const { state } = usePrototype();
  const posthog = usePostHog();
  const person = currentPerson(state);
  const [params, setParams] = useSearchParams();
  const filters = parseJobFilters(Object.fromEntries(params));
  const chipButtons = useRef(new Map<string, HTMLButtonElement>());
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const pendingChipFocus = useRef<string | null>(null);
  useEffect(() => {
    const target = pendingChipFocus.current;
    if (!target) return;
    (chipButtons.current.get(target) ?? resultsHeading.current)?.focus();
    pendingChipFocus.current = null;
  }, [params]);
  const all = publishedJobs(state);
  const jobs = filterJobs(all, filters);
  const pagination = paginateJobs(jobs, filters.page);
  const view = params.get("view") === "map" ? "map" : "list";
  const savedIds =
    person?.role === "candidate"
      ? new Set(state.saved.filter((x) => x.candidateId === person.id).map((x) => x.jobId))
      : undefined;
  function change(key: string, value: string) {
    const next = new URLSearchParams(params);
    next.delete("page");
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  }
  function removeFilter(key: string) {
    const keys = Object.entries(filters)
      .filter(([name, value]) => name !== "page" && value)
      .map(([name]) => name);
    const index = keys.indexOf(key);
    pendingChipFocus.current = keys[index + 1] ?? keys[index - 1] ?? "results";
    change(key, "");
  }
  function reset() {
    setParams(view === "map" ? { view: "map" } : {});
  }
  function search(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const next = new URLSearchParams(params);
    next.delete("page");
    for (const key of ["query", "location"]) {
      const value = String(data.get(key) ?? "").trim();
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next);
    posthog?.capture("job_search_submitted", {
      has_query: Boolean(String(data.get("query") ?? "").trim()),
      has_location: Boolean(String(data.get("location") ?? "").trim()),
    });
  }
  const locations = [...new Set(all.flatMap((x) => x.locations))];
  const active = Object.entries(filters).filter(([k, v]) => k !== "page" && v);
  return (
    <div className="ct-page site-page">
      <section className="ct-hero">
        <span className="ct-label">Oferty pracy</span>
        <h1>Dobra robota. Z AI w środku.</h1>
        <p className="ct-two-tone">
          Dla ludzi, którzy tworzą, wdrażają i rozwijają AI.{" "}
          <span className="ct-ctx">Znajdź rolę, w której zrobisz coś dobrego.</span>
        </p>
      </section>
      <form
        key={`${filters.query ?? ""}:${filters.location ?? ""}`}
        className="job-search"
        role="search"
        onSubmit={search}
      >
        <label className="ct-search">
          <span className="ct-sr-only">Szukaj ofert</span>
          <input
            className="ct-input"
            name="query"
            aria-label="Szukaj ofert"
            maxLength={100}
            defaultValue={filters.query ?? ""}
            placeholder="Stanowisko, firma lub słowo kluczowe"
          />
        </label>
        <label className="job-search__location">
          <span className="ct-sr-only">Lokalizacja</span>
          <select
            className="ct-input app-native-select"
            name="location"
            aria-label="Lokalizacja"
            defaultValue={filters.location ?? ""}
          >
            <option value="">Cała Polska</option>
            {[...new Set([...locations, ...(filters.location ? [filters.location] : [])])].map(
              (x) => (
                <option key={x}>{x}</option>
              ),
            )}
          </select>
        </label>
        <button type="submit" className="ct-btn ct-btn--primary">
          <span>Szukaj</span>
          <span aria-hidden="true">→</span>
        </button>
      </form>
      <div className="ct-seg job-categories" role="group" aria-label="Kategorie ofert">
        {(
          [
            ["", "Wszystkie oferty", "wszystkie kategorie"],
            ["build", "Build", "twórz AI"],
            ["apply", "Apply", "wdrażaj AI"],
            ["lead", "Lead", "wyznaczaj kierunek"],
          ] as const
        ).map(([key, label, description]) => (
          <button
            key={key}
            type="button"
            title={description}
            aria-pressed={(filters.category ?? "") === key}
            onClick={() => change("category", key)}
          >
            {label} <b>{filterJobs(all, { ...filters, category: key || undefined }).length}</b>
          </button>
        ))}
      </div>
      <section className="job-board">
        <div className="job-board__filters">
          <ResponsivePanel
            title="Filtry"
            description="Wyniki zmieniają się od razu. W każdej grupie wybierz jeden warunek."
            resultCount={jobs.length}
          >
            <JobFiltersForm filters={filters} onChange={change} onReset={reset} />
          </ResponsivePanel>
        </div>
        <div className="job-board__results">
          <div className="ct-rule job-board__head">
            <h2 className="ct-label" ref={resultsHeading} tabIndex={-1}>
              Oferty pracy
            </h2>
            <span className="ct-label" role="status">
              {jobs.length} {pl(jobs.length, "oferta", "oferty", "ofert")}
            </span>
          </div>
          <div className="job-board__controls">
            <span className="ct-label">Sortowanie: najnowsze</span>
            <nav className="ct-seg job-views" aria-label="Widok wyników">
              <Link
                aria-current={view === "list" ? "page" : undefined}
                to={jobListingHref(filters)}
              >
                Lista
              </Link>
              <Link
                aria-current={view === "map" ? "page" : undefined}
                to={jobListingHref(filters, 1, "map")}
              >
                Mapa
              </Link>
            </nav>
          </div>
          {active.length > 0 && (
            <div className="ct-inline job-board__tags">
              {active.map(([key, value]) => (
                <span className="ct-tag" key={key}>
                  {String(value)}
                  <button
                    type="button"
                    aria-label={`Usuń filtr: ${value}`}
                    ref={(element) => {
                      if (element) chipButtons.current.set(key, element);
                      else chipButtons.current.delete(key);
                    }}
                    onClick={() => removeFilter(key)}
                  >
                    ×
                  </button>
                </span>
              ))}
              <button type="button" className="ct-btn app-btn--sm" onClick={reset}>
                <span>Wyczyść</span>
              </button>
            </div>
          )}
          {jobs.length ? (
            view === "map" ? (
              <LocalMap jobs={jobs} />
            ) : (
              <>
                <ul className="ct-list">
                  {pagination.items.map((job) => (
                    <li key={job.id}>
                      <JobCard job={job} saved={savedIds?.has(job.id)} />
                    </li>
                  ))}
                </ul>
                <JobPagination pagination={pagination} filters={filters} />
              </>
            )
          ) : (
            <div className="ct-empty">
              <span className="ct-label">Brak ofert dla tych filtrów</span>
              <p>Wyczyść część kryteriów i spróbuj ponownie.</p>
              <div className="ct-actions ct-gap">
                <button type="button" className="ct-btn" onClick={reset}>
                  <span>Pokaż wszystkie oferty</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export function JobPage() {
  const { slug } = useParams();
  const location = useLocation();
  useEffect(() => {
    const target =
      location.hash === "#role" ? "role" : location.hash === "#employer" ? "employer" : null;
    if (!target) return;
    // Run after the shell's route focus handling, including direct deep links, and after the local
    // Geist fonts have loaded: a font swap after scrolling would move the section under the app bar.
    let frame = 0;
    let cancelled = false;
    void document.fonts.ready.then(() => {
      if (cancelled) return;
      frame = requestAnimationFrame(() => {
        const section = document.getElementById(target);
        section?.focus({ preventScroll: true });
        section?.scrollIntoView({ behavior: "instant", block: "start" });
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [location.hash, location.key, slug]);
  const { state, run } = usePrototype();
  const posthog = usePostHog();
  const person = currentPerson(state);
  const job = publishedJobs(state).find((x) => x.slug === slug);
  if (!job) return <NotFound />;
  const saved = state.saved.some((x) => x.candidateId === person?.id && x.jobId === job.id);
  const submitted = state.applications.find(
    (x) => x.candidateId === person?.id && x.jobId === job.id,
  );
  const related = publishedJobs(state)
    .filter((x) => x.id !== job.id)
    .sort((a, b) => Number(b.category === job.category) - Number(a.category === job.category))
    .slice(0, 3);
  const published = new Intl.DateTimeFormat("pl-PL").format(new Date(job.publishedAt));
  return (
    <article className="ct-page site-page offer-page">
      <BackLink to="/oferty" current={job.company.name}>
        Oferty
      </BackLink>
      <div className="offer-grid">
        <header className="ct-hero offer-hero">
          <div className="offer-hero__identity">
            <CompanyLogo company={job.company} />
            <span className="ct-label">
              <Link to={`/firmy/${job.company.slug}`}>{job.company.name}</Link> /{" "}
              {categoryLabels[job.category]} / opublikowano {published}
            </span>
          </div>
          <h1>{job.title}</h1>
          <p className="ct-two-tone">
            {job.summary}{" "}
            <span className="ct-ctx">
              {job.locations.join(" / ")} · {remoteLabels[job.remoteStatus]} ·{" "}
              <span>{seniorityLabels[job.seniority]}</span> · {functionLabels[job.function]}
            </span>
          </p>
        </header>
        <aside className="offer-aside">
          <div className="ct-panel">
            <div className="ct-panel__head offer-pay">
              <span className="ct-label">Wynagrodzenie</span>
              <SalaryFact job={job} />
            </div>
            <h2 className="ct-sr-only">Konkrety</h2>
            <dl className="ct-dl offer-terms">
              {[
                ["Forma współpracy", contractLabels[job.contract]],
                ["Tryb pracy", remoteLabels[job.remoteStatus]],
                ["Lokalizacja", job.locations.join(" / ")],
                ["Doświadczenie", seniorityLabels[job.seniority]],
              ].map(([key, value]) => (
                <div key={key}>
                  <dt>{key}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <div className="ct-pad offer-actions">
              {person?.role === "candidate" ? (
                <div className="ct-actions">
                  <Link
                    className="ct-btn ct-btn--primary"
                    to={submitted ? `/app/aplikacje/${submitted.id}` : `/aplikuj/${job.slug}`}
                  >
                    <span>{submitted ? "Zobacz swoją aplikację" : "Aplikuj"}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                  <Button
                    variant="outline"
                    aria-label="Zapisz ofertę"
                    aria-pressed={saved}
                    onClick={() => {
                      if (run({ type: "toggle_saved", jobId: job.id })) {
                        posthog?.capture("job_saved", {
                          action: saved ? "removed" : "saved",
                          job_id: job.id,
                          job_category: job.category,
                        });
                      }
                    }}
                  >
                    {saved ? "Zapisana" : "Zapisz ofertę"}
                  </Button>
                </div>
              ) : !person ? (
                <Link
                  className="ct-btn ct-btn--primary"
                  to={`/auth/sign-in?audience=candidate&next=${encodeURIComponent(`/aplikuj/${job.slug}`)}`}
                >
                  <span>Wybierz osobę i aplikuj</span>
                  <span aria-hidden="true">→</span>
                </Link>
              ) : (
                <p className="offer-note">Aplikacje są dostępne z profilu kandydata.</p>
              )}
              <p className="offer-note">
                Prototyp: aplikacja zostaje w tym przeglądarkowym scenariuszu.
              </p>
            </div>
          </div>
        </aside>
        <div className="offer-body">
          <nav className="ct-crumbs offer-sections" aria-label="Sekcje oferty">
            <Link to={{ pathname: `/oferty/${job.slug}`, hash: "#role" }}>O roli</Link>
            <Link to={{ pathname: `/oferty/${job.slug}`, hash: "#employer" }}>O firmie</Link>
          </nav>
          <section id="role" tabIndex={-1} className="offer-section">
            <div className="ct-rule">
              <h2 className="ct-label">
                <span className="ct-ix">01</span> O roli
              </h2>
            </div>
            <JobDescription description={job.description} />
          </section>
          <section id="employer" tabIndex={-1} className="offer-section">
            <div className="ct-rule">
              <h2 className="ct-label">
                <span className="ct-ix">02</span> O firmie
              </h2>
            </div>
            <div className="offer-employer">
              <CompanyLogo company={job.company} />
              <div>
                <h3 className="ct-row__title">{job.company.name}</h3>
                <p className="offer-employer__copy">{job.company.description}</p>
                <Link className="ct-btn" to={`/firmy/${job.company.slug}`}>
                  <span>Oferty tej firmy</span>
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
      {related.length > 0 && (
        <section className="ct-section" aria-labelledby="offer-related">
          <div className="ct-rule">
            <h2 className="ct-label" id="offer-related">
              <span className="ct-ix">03</span> Może też Cię zainteresować
            </h2>
          </div>
          <ul className="ct-list">
            {related.map((x) => (
              <li key={x.id}>
                <JobCard job={x} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

export function CompanyPage() {
  const { slug } = useParams();
  const { state } = usePrototype();
  const company = state.companies.find((x) => x.slug === slug);
  if (!company) return <NotFound />;
  const jobs = publishedJobs(state).filter((x) => x.companyId === company.id);
  return (
    <article className="ct-page site-page company-page">
      <div className="ct-cols">
        <header className="ct-hero company-hero">
          <CompanyLogo company={company} size="large" />
          <h1>{company.name}</h1>
          <p className="ct-two-tone">
            {company.summary} <span className="ct-ctx">{company.description}</span>
          </p>
        </header>
        <aside className="ct-panel company-facts">
          <dl className="ct-dl">
            <div className="is-wide">
              <dt>Lokalizacja</dt>
              <dd>{company.location}</dd>
            </div>
            <div className="is-wide">
              <dt>Wielkość</dt>
              <dd>{company.sizeLabel}</dd>
            </div>
          </dl>
          {/^https?:\/\//i.test(company.websiteUrl) && (
            <div className="ct-pad">
              <a className="ct-btn" href={company.websiteUrl} target="_blank" rel="noreferrer">
                <span>Strona firmy ↗</span>
              </a>
            </div>
          )}
        </aside>
      </div>
      <section className="ct-section" aria-labelledby="company-jobs">
        <div className="ct-rule">
          <h2 className="ct-label" id="company-jobs">
            Otwarte role
          </h2>
        </div>
        {jobs.length > 0 ? (
          <ul className="ct-list">
            {jobs.map((job) => (
              <li key={job.id}>
                <JobCard job={job} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="ct-empty">
            <span className="ct-label">Brak aktywnych ofert</span>
            <p>Ta firma nie ma teraz aktywnych ofert.</p>
          </div>
        )}
      </section>
    </article>
  );
}
