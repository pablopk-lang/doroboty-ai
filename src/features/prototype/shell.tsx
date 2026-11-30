import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { currentPerson } from "./model";
import { usePrototype } from "./store";
import { cn } from "@/lib/utils";
const navigation = [
  { to: "/oferty", label: "Oferty" },
  { to: "/metodologia", label: "Metodologia" },
  { to: "/auth/sign-in?audience=employer&next=/app/oferty", label: "Dla firm" },
];

export function Notice({ children, label = "Uwaga" }: { children: ReactNode; label?: string }) {
  return (
    <div role="status" className="ct-notice prototype-notice">
      <div className="ct-notice__body">
        <span className="ct-label">{label}</span>
        <p className="ct-two-tone">{children}</p>
      </div>
    </div>
  );
}
export function PageTitle({
  children,
  action,
  lead,
}: {
  children: ReactNode;
  action?: ReactNode;
  lead?: ReactNode;
}) {
  return (
    <div className="ct-page__title page-heading">
      <div>
        <h1>{children}</h1>
        {lead && <p className="ct-two-tone">{lead}</p>}
      </div>
      {action}
    </div>
  );
}
/** Empty state (.ct-empty): says what is missing; an optional action follows the sentence. */
export function Empty({
  children,
  label = "Brak wyników",
}: {
  children: ReactNode;
  label?: string;
}) {
  return (
    <div className="ct-empty prototype-empty">
      <span className="ct-label">{label}</span>
      <div className="prototype-empty__body">{children}</div>
    </div>
  );
}
export function NotFound() {
  return (
    <section className="ct-page not-found">
      <span className="ct-label">Błąd 404</span>
      <h1 className="ct-name">Nie znaleziono strony</h1>
      <p className="ct-two-tone">
        Ten adres nie prowadzi do dostępnej oferty lub aplikacji.{" "}
        <span className="ct-ctx">Sprawdź link albo wróć do listy.</span>
      </p>
      <div className="ct-actions">
        <Link className="ct-btn ct-btn--primary" to="/oferty">
          <span>Wróć do ofert</span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
const candidateNav = [
  ["/app", "Przegląd"],
  ["/app/profil", "Profil"],
  ["/app/zapisane", "Zapisane oferty"],
  ["/app/aplikacje", "Moje aplikacje"],
] as const;
const employerNav = [
  ["/app", "Przegląd"],
  ["/app/oferty", "Moje oferty"],
  ["/app/kandydaci", "Kandydaci"],
  ["/app/screening", "Screening"],
  ["/app/organizacja", "Organizacja"],
] as const;
/** Initials for .ct-avatar: first letters of the first two words. */
export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("");
}
export function Shell() {
  const { state, issue, error, clearError } = usePrototype();
  const person = currentPerson(state);
  const { pathname } = useLocation();
  const workspace = pathname.startsWith("/app") && person;
  const [menuAt, setMenuAt] = useState<string | null>(null);
  const main = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current !== pathname) {
      clearError();
      main.current?.focus();
      window.scrollTo(0, 0);
      lastPath.current = pathname;
    }
  }, [pathname, clearError]);
  const nav =
    person?.role === "employer"
      ? employerNav
      : person?.role === "operator"
        ? [["/app/case", "Materiały case study"] as const]
        : candidateNav;
  const content = (
    <>
      <>
        {issue && (
          <Notice label="Zapis danych">
            {issue}{" "}
            <Link className="underline" to="/app/settings">
              Ustawienia danych
            </Link>
          </Notice>
        )}
      </>
      {error && (
        <div className="ct-notice ct-notice--error prototype-error" role="alert">
          <div className="ct-notice__body">
            <span className="ct-label">Błąd</span>
            <p className="ct-two-tone">Błąd: {error}</p>
          </div>
        </div>
      )}
      <div key={`${state.activePersonId}:${pathname}`}>
        <Outlet />
      </div>
    </>
  );
  const open = menuAt === pathname;
  const close = () => setMenuAt(null);
  const zone =
    person?.role === "candidate"
      ? "Strefa kandydata"
      : person?.role === "employer"
        ? "Strefa pracodawcy"
        : "Case study";
  const publicLinks = [
    ...navigation,
    ...(person?.role === "candidate"
      ? [
          { to: "/app/aplikacje", label: "Aplikacje" },
          { to: "/app/profil", label: "Profil" },
        ]
      : []),
  ];
  const appLinks: { to: string; label: string; end?: boolean }[] = workspace
    ? [
        ...nav.map(([to, label]) => ({ to, label, end: to === "/app" })),
        { to: "/app/settings", label: "Ustawienia" },
      ]
    : publicLinks;
  const extraLinks: { to: string; label: string; end?: boolean }[] = workspace
    ? [
        { to: "/oferty", label: "Wszystkie oferty" },
        { to: "/auth/sign-in", label: "Zmień osobę" },
      ]
    : person
      ? [
          { to: "/app", label: "Moje konto" },
          { to: "/auth/sign-in", label: "Zmień osobę" },
        ]
      : [{ to: "/auth/sign-in?audience=candidate", label: "Wybierz osobę" }];
  const navLabel = workspace ? "Panel użytkownika" : "Główna nawigacja";
  return (
    <div className="app-shell">
      <a
        href="#main"
        className="skip-link"
        onClick={(e) => {
          e.preventDefault();
          main.current?.focus();
        }}
      >
        Przejdź do treści
      </a>
      <header
        className="ct-topbar app-topbar"
        onKeyDown={(e) => {
          if (e.key === "Escape" && open) {
            close();
            menuButton.current?.focus();
          }
        }}
      >
        <Link className="ct-topbar__brand" to="/" aria-label="DoRoboty.ai — strona główna">
          DoRoboty<span>.ai</span>
        </Link>
        <nav className="ct-nav" aria-label={navLabel}>
          {appLinks.map((item) =>
            // links with a query (e.g. "Dla firm" → person picker) must not light up on the picker itself
            item.to.includes("?") ? (
              <Link key={item.to} to={item.to}>
                {item.label}
              </Link>
            ) : (
              <NavLink key={item.to} to={item.to} end={item.end}>
                {item.label}
              </NavLink>
            ),
          )}
        </nav>
        <div className="ct-topbar__end">
          {person ? (
            <>
              {workspace ? (
                <>
                  <span className="app-topbar__zone">{zone}</span>
                  <Link to="/oferty">Wszystkie oferty</Link>
                </>
              ) : (
                <Link className="ct-btn" to="/app">
                  <span>Moje konto</span>
                </Link>
              )}
              <Link to="/auth/sign-in" className="app-topbar__person" title="Zmień osobę">
                <span className="ct-avatar ct-avatar--sm" aria-hidden="true">
                  {initials(person.name)}
                </span>
                <span>{person.name}</span>
                <span className="ct-sr-only">(zmień osobę)</span>
              </Link>
            </>
          ) : (
            <Link className="ct-btn" to="/auth/sign-in?audience=candidate">
              <span>Wybierz osobę</span>
            </Link>
          )}
        </div>
        <button
          ref={menuButton}
          type="button"
          className="ct-btn ct-topbar__menu"
          aria-label={open ? "Zamknij menu" : "Otwórz menu"}
          aria-expanded={open}
          aria-controls="app-menu"
          onClick={() => setMenuAt(open ? null : pathname)}
        >
          <span>{open ? "Zamknij" : "Menu"}</span>
        </button>
      </header>
      <nav
        id="app-menu"
        className={cn("ct-menu", open && "is-open")}
        aria-label={`${navLabel} — menu`}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            close();
            menuButton.current?.focus();
          }
        }}
      >
        {person && (
          <p className="ct-menu__meta">
            <span>{person.name}</span>
            <span>{workspace ? zone : person.headline}</span>
          </p>
        )}
        {[...appLinks, ...extraLinks].map((item) =>
          item.to.includes("?") ? (
            <Link key={item.to} to={item.to} onClick={close}>
              <span>{item.label}</span>
              <span></span>
            </Link>
          ) : (
            <NavLink key={item.to} to={item.to} end={item.end} onClick={close}>
              <span>{item.label}</span>
              <span></span>
            </NavLink>
          ),
        )}
      </nav>
      <main
        id="main"
        ref={main}
        tabIndex={-1}
        className={cn("outline-none", workspace ? "app-main ct-page" : "site-main")}
      >
        {content}
      </main>
      {!workspace && (
        <footer className="ct-footer">
          <div className="ct-footer__inner">
            <div>
              <span className="ct-topbar__brand">
                DoRoboty<span>.ai</span>
              </span>
              <p>
                Praca dla ludzi, którzy potrafią z AI zbudować coś wartościowego — nie tylko wpisać
                je do CV.
              </p>
            </div>
            <nav aria-label="Stopka">
              <Link to="/oferty">Oferty</Link>
              <Link to="/metodologia">Metodologia</Link>
              <Link to="/polityka-prywatnosci">Prywatność</Link>
              <Link to="/auth/sign-in">Strefa case ↗</Link>
            </nav>
          </div>
          <div className="ct-footer__base">
            <div className="ct-label">
              © {new Date().getFullYear()} DoRoboty.ai — od Superhero.tech
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
