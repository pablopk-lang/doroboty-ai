import type { ReactNode } from "react";
import { Tabs } from "@base-ui/react/tabs";

type RecordSection = { value: string; label: string; content: ReactNode };

export function RecordSheet({
  label,
  sections,
  attachment,
  children,
  footer,
}: {
  label: string;
  sections: RecordSection[];
  attachment?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <section className="record-sheet" aria-label={label}>
      <h2 className="sr-only">{label}</h2>
      <Tabs.Root defaultValue={sections[0]?.value}>
        <Tabs.List className="ct-tabs record-tabs" aria-label={label} activateOnFocus>
          {sections.map((section) => (
            <Tabs.Tab key={section.value} value={section.value} className="ct-tab record-tab">
              {section.label}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        <div className="ct-panel record-panel">
          {attachment && <div className="ct-pad record-attachment">{attachment}</div>}
          {sections.map((section) => (
            <Tabs.Panel key={section.value} value={section.value} className="ct-pad record-reading">
              {section.content}
            </Tabs.Panel>
          ))}
          {children && <div className="ct-pad record-section">{children}</div>}
          {footer && <footer className="ct-pad record-footer">{footer}</footer>}
        </div>
      </Tabs.Root>
    </section>
  );
}
