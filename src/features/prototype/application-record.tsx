import type { ReactNode, Ref } from "react";
import { useLocation } from "react-router";
import { BackLink } from "@/components/back-link";
import { ProcessTimeline } from "@/components/process-timeline";
import { RecordSheet } from "@/components/record-sheet";
import { CvAttachment } from "./cv-attachment";
import { MatchScore } from "./match-score";
import { stageLabels, type Application, type Stage } from "./model";
import { decisionOf } from "@/features/screening/screening";

type RecordEvent = { stage: Stage; at: string; note?: string };
const dateFormat = new Intl.DateTimeFormat("pl-PL", {
  dateStyle: "medium",
  timeStyle: "short",
});

/** Role controllers authorize the record and project the history before rendering. */
export function ApplicationRecord({
  application,
  companyName,
  audience,
  history,
  statusRef,
  children,
  footer,
}: {
  application: Pick<
    Application,
    "candidateId" | "candidateName" | "jobTitle" | "stage" | "answer" | "cv" | "score" | "summary"
  >;
  companyName: string;
  audience: "candidate" | "employer";
  history: RecordEvent[];
  statusRef?: Ref<HTMLSpanElement>;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  // The employer list keeps its search, stage, offer and sort in the URL; return to the same view.
  const { search } = useLocation();
  const candidate = audience === "candidate";
  const title = candidate ? application.jobTitle : application.candidateName;
  const context = candidate ? application.candidateName : application.jobTitle;
  const submitted = history[0];
  const decision = decisionOf(application.stage);
  return (
    <article className="recruiting-record">
      <header className="recruiting-header">
        <BackLink to={candidate ? "/app/aplikacje" : `/app/kandydaci${search}`} current={title}>
          {candidate ? "Moje aplikacje" : "Kandydaci"}
        </BackLink>
        <div className="ct-page__title">
          <div>
            <h1>{title}</h1>
            <p className="ct-two-tone record-meta">
              {context} · {companyName}{" "}
              {submitted && (
                <span className="ct-ctx">
                  · złożona{" "}
                  <time dateTime={submitted.at}>{dateFormat.format(new Date(submitted.at))}</time>
                </span>
              )}{" "}
              <MatchScore score={application.score} />
            </p>
          </div>
          <span
            className={`ct-chip record-stage${decision && decision.tone !== "neutral" ? ` ct-chip--${decision.tone}` : ""}`}
            tabIndex={-1}
            ref={statusRef}
          >
            {stageLabels[application.stage]}
          </span>
        </div>
      </header>
      <div className="ct-cols recruiting-layout">
        <RecordSheet
          label={candidate ? "Twoja wysłana aplikacja" : "Materiały kandydata"}
          sections={[
            {
              value: "answer",
              label: "Odpowiedź",
              content: (
                <>
                  <h3 className="ct-label">Przesłana aplikacja</h3>
                  <blockquote className="ct-quote">{application.answer}</blockquote>
                </>
              ),
            },
            {
              value: "cv",
              label: "CV",
              content: (
                <>
                  <h3 className="ct-label">CV z momentu aplikowania</h3>
                  <CvAttachment
                    candidateId={application.candidateId}
                    fallbackText={application.cv}
                    layout="row"
                    preview
                  />
                </>
              ),
            },
          ]}
          footer={footer}
        >
          {children}
        </RecordSheet>
        <aside className="ct-cols__aside recruiting-margin" aria-label="Historia i podsumowanie">
          <section className="ct-panel" aria-labelledby="process-heading">
            <div className="ct-panel__head">
              <h2 className="ct-label" id="process-heading">
                Historia procesu
              </h2>
            </div>
            <div className="ct-pad">
              <ProcessTimeline
                items={history.map((event, index) => ({
                  id: `${index}-${event.at}`,
                  title: stageLabels[event.stage],
                  dateTime: event.at,
                  content: event.note || undefined,
                }))}
              />
            </div>
          </section>
          <section className="ct-panel record-summary" aria-labelledby="summary-heading">
            <div className="ct-panel__head">
              <h2 className="ct-label" id="summary-heading">
                Podsumowanie
              </h2>
            </div>
            <p className="ct-pad">{application.summary}</p>
          </section>
        </aside>
      </div>
    </article>
  );
}
