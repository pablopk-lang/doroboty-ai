import type { ReactNode } from "react";

type TimelineItem = {
  id: string;
  title: string;
  dateTime: string;
  content?: ReactNode;
};

const dateFormat = new Intl.DateTimeFormat("pl-PL", {
  dateStyle: "medium",
  timeStyle: "short",
});

/** Process history as a Ciepły terminal timeline (`.ct-timeline`); the latest step is marked current. */
export function ProcessTimeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="ct-timeline process-timeline">
      {items.map((item, index) => (
        <li key={item.id} aria-current={index === items.length - 1 ? "step" : undefined}>
          <strong>{item.title}</strong>
          <span className="ct-dots" aria-hidden="true"></span>
          <time className="ct-label" dateTime={item.dateTime}>
            {dateFormat.format(new Date(item.dateTime))}
          </time>
          {item.content && <span className="ct-timeline__note">{item.content}</span>}
        </li>
      ))}
    </ol>
  );
}
