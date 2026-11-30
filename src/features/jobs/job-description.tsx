import { parseJobDescription } from "@/features/jobs/description";
import { cn } from "@/lib/utils";

/** Offer description as Ciepły terminal long text (`.ct-prose`, v1.32). */
export function JobDescription({
  description,
  compact = false,
}: {
  description: string;
  compact?: boolean;
}) {
  return (
    <div data-job-description className={cn("ct-prose", compact && "app-prose--compact")}>
      {parseJobDescription(description).map((block, index) => {
        if (block.type === "heading") return <h3 key={index}>{block.text}</h3>;
        if (block.type === "paragraph") return <p key={index}>{block.text}</p>;
        const List = block.ordered ? "ol" : "ul";
        return (
          <List key={index}>
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex}>{item}</li>
            ))}
          </List>
        );
      })}
    </div>
  );
}
