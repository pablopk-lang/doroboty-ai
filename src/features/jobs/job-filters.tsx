import type { JobFilters } from "./types";
import { contractLabels, functionLabels, remoteLabels, seniorityLabels } from "./presentation";
/** Filter groups as Ciepły terminal fieldsets with checkboxes (`.ct-fieldset`, `.ct-check`). */
export function JobFiltersForm({
  filters,
  onChange,
  onReset,
}: {
  filters: JobFilters;
  onChange: (key: string, value: string) => void;
  onReset: () => void;
}) {
  return (
    <div className="job-filters">
      <div className="ct-rule job-filters__head">
        <h2 className="ct-label">Po Twojemu</h2>
        <button type="button" className="ct-btn app-btn--sm" onClick={onReset}>
          <span>Wyczyść</span>
        </button>
      </div>
      {(
        [
          ["remote", "Tryb pracy", remoteLabels],
          ["seniority", "Doświadczenie", seniorityLabels],
          ["contract", "Forma współpracy", contractLabels],
          ["function", "Funkcja", functionLabels],
        ] as const
      ).map(([key, label, options]) => (
        <fieldset className="ct-fieldset job-filters__group" key={key}>
          <legend>{label}</legend>
          <div className="ct-checks">
            {Object.entries(options).map(([value, text]) => (
              <label className="ct-check" key={value}>
                <input
                  type="checkbox"
                  checked={filters[key] === value}
                  onChange={() => onChange(key, filters[key] === value ? "" : value)}
                />
                {text}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
