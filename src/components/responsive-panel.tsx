import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { pl } from "@/lib/plural";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
const query = "(max-width: 850px)";
function subscribe(notify: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}
export function ResponsivePanel({
  title,
  description,
  children,
  resultCount,
}: {
  title: string;
  description: string;
  children: ReactNode;
  resultCount: number;
}) {
  const mobile = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
  const [open, setOpen] = useState(false);
  if (!mobile) return children;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" className="filter-panel__open" />}>
        {title}
      </DialogTrigger>
      <DialogContent className="filter-panel" showCloseButton={false}>
        <div className="filter-panel__head">
          <DialogTitle>{title}</DialogTitle>
          <DialogClose
            render={<Button variant="outline" size="icon-sm" aria-label="Zamknij filtry" />}
          >
            ×
          </DialogClose>
        </div>
        <DialogDescription className="filter-panel__help">{description}</DialogDescription>
        <div className="filter-panel__scroll">{children}</div>
        <div className="filter-panel__foot">
          <DialogClose render={<Button />}>
            Pokaż {resultCount} {pl(resultCount, "ofertę", "oferty", "ofert")}
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
