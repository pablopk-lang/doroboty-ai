const criteria = [
  ["AI zmienia pracę", "Technologia wpływa na odpowiedzialność, decyzje lub rezultat stanowiska."],
  [
    "Wynik da się zobaczyć",
    "Opis roli wskazuje problem, odbiorcę i efekt, a nie samą listę narzędzi.",
  ],
  [
    "Człowiek zachowuje odpowiedzialność",
    "Automatyzacja wspiera decyzję; nie ukrywa jej autora ani konsekwencji.",
  ],
  [
    "Oferta daje konkret",
    "Pokazuje tryb pracy, poziom, formę współpracy i — kiedy to możliwe — wynagrodzenie.",
  ],
] as const;

export default function MethodologyPage() {
  return (
    <article className="ct-page site-page">
      <section className="ct-hero">
        <span className="ct-label">Nasze kryteria</span>
        <h1>Nie każda praca z chatbotem jest pracą z AI.</h1>
        <p className="ct-two-tone">
          DoRoboty.ai pokazuje role, w których AI jest częścią realnej odpowiedzialności{" "}
          <span className="ct-ctx">i mierzalnego wyniku.</span>
        </p>
      </section>
      <section className="ct-section" aria-labelledby="method-criteria">
        <div className="ct-rule">
          <h2 className="ct-label" id="method-criteria">
            <span className="ct-ix">01</span> Cztery kryteria
          </h2>
        </div>
        <div className="ct-panel">
          {criteria.map(([title, body], index) => (
            <section key={title} className="ct-step">
              <div className="ct-step__head">
                <span className="ct-step__n">0{index + 1}</span>
                <h3 className="ct-step__title">{title}</h3>
              </div>
              <p className="ct-step__body">{body}</p>
            </section>
          ))}
        </div>
      </section>
      <section className="ct-section" aria-labelledby="method-note">
        <div className="ct-notice">
          <div className="ct-notice__body">
            <h2 className="ct-label" id="method-note">
              Weryfikacja nie jest rekomendacją
            </h2>
            <p className="ct-two-tone">
              Sprawdzamy źródło i kompletność informacji.{" "}
              <span className="ct-ctx">
                Kandydat nadal powinien sam ocenić firmę, warunki i dopasowanie roli.
              </span>
            </p>
          </div>
        </div>
      </section>
    </article>
  );
}
