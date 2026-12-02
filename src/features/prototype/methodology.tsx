/** Each criterion is an editorial question with one passing and one failing fragment of an offer. */
const criteria = [
  {
    title: "AI zmienia pracę",
    question: "Czy AI zmienia odpowiedzialność, decyzje lub wynik tej roli?",
    pass: "Przeglądasz wyniki modelu na przypadkach klinicznych i opisujesz jego błędy.",
    fail: "Mile widziana znajomość ChatGPT.",
  },
  {
    title: "Wynik da się zobaczyć",
    question: "Czy z opisu wiadomo, jaki problem rozwiązujesz, dla kogo i po czym poznasz efekt?",
    pass: "Pierwszy kwartał kończy się używanym rozwiązaniem i zmierzonym czasem obsługi.",
    fail: "Praca z nowoczesnymi narzędziami AI w dynamicznym zespole.",
  },
  {
    title: "Człowiek zachowuje odpowiedzialność",
    question: "Czy wiadomo, kto zatwierdza wynik pracy AI i kto odpowiada za skutki?",
    pass: "Każdą propozycję dekretacji sprawdza księgowa, zanim trafi do systemu.",
    fail: "AI samodzielnie ocenia kandydatów i odrzuca niepasujące zgłoszenia.",
  },
  {
    title: "Oferta daje konkret",
    question:
      "Czy oferta podaje tryb pracy, poziom, formę współpracy i — gdy to możliwe — wynagrodzenie?",
    pass: "Gdańsk, hybrydowo, mid, umowa o pracę, 10 000–14 000 zł brutto.",
    fail: "Atrakcyjne wynagrodzenie i elastyczne warunki.",
  },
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
        <ul className="ct-tiles ct-tiles--grid">
          {criteria.map((criterion, index) => (
            <li key={criterion.title}>
              <article className="ct-tile ct-tile--static">
                <span className="ct-tile__n">0{index + 1}</span>
                <h3 className="ct-tile__title">{criterion.title}</h3>
                <p className="ct-tile__text">{criterion.question}</p>
                <dl className="ct-tile__cases">
                  <div>
                    <dt>
                      <span className="ct-chip ct-chip--invite">przechodzi</span>
                    </dt>
                    <dd>„{criterion.pass}”</dd>
                  </div>
                  <div>
                    <dt>
                      <span className="ct-chip ct-chip--reject">nie przechodzi</span>
                    </dt>
                    <dd>„{criterion.fail}”</dd>
                  </div>
                </dl>
              </article>
            </li>
          ))}
        </ul>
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
