import type { Job } from "./types";
import { contractLabels } from "./presentation";

/** Pay and its basis are distinct facts (`.ct-pay` + `.ct-pay__basis`), shared by offer rows and offer conditions. */
export function SalaryFact({ job }: { job: Job }) {
  const amount = [job.salaryMin, job.salaryMax]
    .filter((x): x is number => x !== undefined)
    .map((x) => new Intl.NumberFormat("pl-PL").format(x))
    .join("–");
  return amount ? (
    <span className="salary-fact">
      <span className="ct-pay">
        {amount} {job.salaryCurrency === "EUR" ? "EUR" : "zł"}
      </span>
      <span className="ct-pay__basis">
        {contractLabels[job.contract]} ·{" "}
        {job.salaryKind === "net" ? "netto" + (job.contract === "b2b" ? " + VAT" : "") : "brutto"} /{" "}
        {job.salaryPeriod === "year" ? "rok" : "mies."}
      </span>
    </span>
  ) : (
    <span className="ct-pay--missing">Nie podano wynagrodzenia</span>
  );
}
