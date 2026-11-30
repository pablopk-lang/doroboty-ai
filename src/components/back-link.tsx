import type { ReactNode } from "react";
import { Link, type LinkProps } from "react-router";

/** Back link as a Ciepły terminal trail (`.ct-crumbs`, v1.32): the first link gets "←" from CSS. */
export function BackLink({
  to,
  children,
  current,
}: {
  to: LinkProps["to"];
  children: ReactNode;
  current?: ReactNode;
}) {
  return (
    <nav className="ct-crumbs back-link" aria-label="Ścieżka">
      <Link to={to}>{children}</Link>
      {current && <span aria-current="page">{current}</span>}
    </nav>
  );
}
