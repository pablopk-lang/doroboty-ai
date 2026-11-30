import { CompanyLogo } from "./company-logo";
import { JobDescription } from "./job-description";
import { SalaryFact } from "./salary-fact";
import { categoryLabels, remoteLabels, seniorityLabels } from "./presentation";
import type { JobWithCompany } from "./types";

/** The offer beside the application form: panel with pay, statement and a collapsible description. */
export function ApplicationOfferPreview({ job }: { job: JobWithCompany }) {
  return (
    <aside className="ct-panel application-offer" aria-labelledby="application-offer-title">
      <div className="ct-panel__head application-offer__head">
        <span className="ct-label">Oferta, na którą aplikujesz</span>
        <div className="application-offer__identity">
          <CompanyLogo company={job.company} />
          <div>
            <h2 className="ct-row__title" id="application-offer-title">
              {job.title}
            </h2>
            <p className="ct-row__meta">
              {job.company.name} · {job.locations.join(" / ")}
            </p>
          </div>
        </div>
        <SalaryFact job={job} />
      </div>
      <dl className="ct-dl">
        <div>
          <dt>Tryb pracy</dt>
          <dd>{remoteLabels[job.remoteStatus]}</dd>
        </div>
        <div>
          <dt>Doświadczenie</dt>
          <dd>{seniorityLabels[job.seniority]}</dd>
        </div>
        <div>
          <dt>Kategoria</dt>
          <dd>{categoryLabels[job.category]}</dd>
        </div>
      </dl>
      <div className="ct-pad ct-stack">
        <p className="application-offer__summary">{job.summary}</p>
        <details className="application-description">
          <summary className="ct-label">Pełny opis oferty</summary>
          <JobDescription description={job.description} compact />
        </details>
      </div>
    </aside>
  );
}
