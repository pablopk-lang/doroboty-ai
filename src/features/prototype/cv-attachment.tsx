import { buttonVariants } from "@/components/ui/button";
import people from "./data/people.json" with { type: "json" };

// These scenario assets are immutable; revisions require new versioned files.
const candidateFiles = new Map([
  ["candidate-anna", "anna-kowalska-cv-v1.pdf"],
  ["candidate-marek", "marek-nowak-cv-v1.pdf"],
]);

/** CV as a Ciepły terminal file attachment (`.ct-file`, v1.32); saved text falls back to a quote. */
export function CvAttachment({
  candidateId,
  fallbackText,
  layout = "stack",
  preview = false,
  contextLabel = "CV z momentu aplikowania",
}: {
  candidateId: string;
  fallbackText: string;
  layout?: "stack" | "row";
  preview?: boolean;
  contextLabel?: string;
}) {
  const filename = candidateFiles.get(candidateId);
  const source = people.find((person) => person.id === candidateId);
  // An imported custom CV must not be presented as a different prepared PDF.
  if (!filename || source?.cv !== fallbackText)
    return (
      <div className="cv-attachment ct-stack">
        {(preview || layout === "row") && (
          <div className="ct-file">
            <span className="ct-file__type">Tekst</span>
            <div>
              <p className="ct-file__name">Zapisana treść CV</p>
              <p className="ct-file__meta">{contextLabel}</p>
            </div>
          </div>
        )}
        <blockquote className="ct-quote cv-text">{fallbackText}</blockquote>
      </div>
    );
  const href = `${import.meta.env.BASE_URL}cv/${filename}`;
  return (
    <div className="cv-attachment ct-stack">
      <div className="ct-file">
        <span className="ct-file__type">PDF</span>
        <div>
          <p className="ct-file__name">{filename}</p>
          <p className="ct-file__meta">{contextLabel}</p>
        </div>
        <div className="ct-file__actions">
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Otwórz CV (PDF)<span className="sr-only"> w nowej karcie</span>
          </a>
          <a
            href={href}
            download={filename}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Pobierz CV (PDF)
          </a>
        </div>
      </div>
      {preview && (
        <iframe className="cv-preview" title="Podgląd CV (PDF)" src={`${href}#view=FitH`} />
      )}
    </div>
  );
}
