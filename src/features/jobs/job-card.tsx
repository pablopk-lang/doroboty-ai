import { usePostHog } from "@posthog/react";
import { Link } from "react-router";
import { Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePrototype } from "@/features/prototype/store";
import type { JobWithCompany } from "./types";
import { categoryLabels, remoteLabels, seniorityLabels } from "./presentation";
import { CompanyLogo } from "./company-logo";
import { SalaryFact } from "./salary-fact";

/** Offer row (Ciepły terminal `.ct-offer`, v1.32): avatar · what + where · pay. The title is the link. */
export function JobCard({ job, saved }: { job: JobWithCompany; saved?: boolean }) {
  const { run } = usePrototype();
  const posthog = usePostHog();
  return (
    <article className="ct-offer job-offer">
      <CompanyLogo company={job.company} />
      <div className="job-offer__main">
        <span className="ct-label">
          <Link className="job-offer__company" to={`/firmy/${job.company.slug}`}>
            {job.company.name}
          </Link>{" "}
          / {categoryLabels[job.category]}
        </span>
        <h3 className="ct-offer__title">
          <Link to={`/oferty/${job.slug}`}>{job.title}</Link>
        </h3>
        <p className="ct-offer__meta">
          {job.locations.join(" / ")} · {remoteLabels[job.remoteStatus]} ·{" "}
          {seniorityLabels[job.seniority]}
        </p>
      </div>
      <div className="ct-offer__side">
        <SalaryFact job={job} />
        <span className="ct-label">
          {new Intl.DateTimeFormat("pl-PL").format(new Date(job.publishedAt))}
        </span>
        {saved !== undefined && (
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={`Zapisz ofertę: ${job.title}`}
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
            <Bookmark />
          </Button>
        )}
      </div>
    </article>
  );
}
