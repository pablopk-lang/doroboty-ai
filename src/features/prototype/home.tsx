import { Link } from "react-router";
import { JobCard } from "@/features/jobs/job-card";
import { usePrototype } from "./store";
import { publishedJobs } from "./model";

const categories = [
  {
    slug: "build",
    label: "Build",
    description: "Tworzysz modele, systemy i produkty wykorzystujące AI.",
  },
  {
    slug: "apply",
    label: "Apply",
    description: "Używasz AI, żeby lepiej wykonywać swoją właściwą pracę.",
  },
  {
    slug: "lead",
    label: "Lead",
    description: "Prowadzisz zmianę, decyzje i zespoły w świecie AI.",
  },
] as const;

export default function HomePage() {
  const { state } = usePrototype();
  const latestJobs = publishedJobs(state).slice(0, 4);

  return (
    <div className="ct-page site-page">
      <section className="ct-hero">
        <span className="ct-label">Dobra robota. Z AI w środku.</span>
        <h1>Praca dla ludzi, którzy dowożą z AI.</h1>
        <p className="ct-two-tone">
          Wyselekcjonowane role, w których AI jest częścią odpowiedzialności, decyzji i wyniku
          pracy. <span className="ct-ctx">Nie dopiskiem w employer brandingu.</span>
        </p>
        <div className="ct-actions">
          <Link to="/oferty" className="ct-btn ct-btn--primary">
            <span>Zobacz oferty</span>
            <span aria-hidden="true">→</span>
          </Link>
          <Link to="/metodologia" className="ct-btn">
            <span>Jak wybieramy role</span>
          </Link>
        </div>
      </section>

      <section className="ct-section" aria-labelledby="home-ways">
        <div className="ct-rule">
          <h2 className="ct-label" id="home-ways">
            <span className="ct-ix">01</span> Trzy sposoby pracy z AI
          </h2>
        </div>
        <ul className="ct-list">
          {categories.map((category, index) => (
            <li key={category.slug}>
              <Link className="ct-row" to={`/oferty?category=${category.slug}`}>
                <span className="ct-label">0{index + 1} /</span>
                <div>
                  <p className="ct-row__title">{category.label}</p>
                  <p className="ct-row__meta">{category.description}</p>
                </div>
                <span className="ct-row__side ct-label">Przeglądaj role →</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="ct-section" aria-labelledby="home-latest">
        <div className="ct-rule">
          <h2 className="ct-label" id="home-latest">
            <span className="ct-ix">02</span> Najnowsze oferty
          </h2>
        </div>
        <ul className="ct-list">
          {latestJobs.map((job) => (
            <li key={job.id}>
              <JobCard job={job} />
            </li>
          ))}
        </ul>
        <div className="ct-actions ct-gap">
          <Link className="ct-btn" to="/oferty">
            <span>Wszystkie oferty</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
