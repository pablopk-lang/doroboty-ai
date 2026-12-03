import { Component, type ReactNode } from "react";
import { STORAGE_KEY } from "./storage";

function savedScenario() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function downloadSaved(raw: string) {
  const url = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "doroboty-scenariusz.json";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Last-resort screen for unexpected render errors. It depends on no provider or router,
 * sends nothing over the network and offers the saved scenario exactly as stored.
 */
export class AppErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    const raw = savedScenario();
    return (
      <main className="ct-page not-found" role="alert">
        <span className="ct-label">Błąd aplikacji</span>
        <h1 className="ct-name">Coś poszło nie tak</h1>
        <p className="ct-two-tone">
          Ten ekran nie mógł się wyświetlić.{" "}
          <span className="ct-ctx">
            Twoje zapisane dane zostają w tej przeglądarce. Odśwież stronę, a jeśli błąd wraca,
            pobierz kopię danych i zgłoś problem.
          </span>
        </p>
        <div className="ct-actions">
          <button
            type="button"
            className="ct-btn ct-btn--primary"
            onClick={() => window.location.reload()}
          >
            Odśwież stronę
          </button>
          {raw ? (
            <button type="button" className="ct-btn" onClick={() => downloadSaved(raw)}>
              Pobierz kopię danych
            </button>
          ) : null}
        </div>
      </main>
    );
  }
}
