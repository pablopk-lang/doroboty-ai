import { useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { usePrototype } from "./store";
import { serializeState, MAX_IMPORT_BYTES } from "./storage";
import { PageTitle } from "./shell";
import { ConsentControls } from "@/features/analytics/consent";

export function downloadText(name: string, text: string, type = "application/json") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function SettingsPage() {
  const { state, reset, importState, original } = usePrototype();
  const [pending, setPending] = useState<"reset" | "import" | null>(null);
  const [raw, setRaw] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function readFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    setError("");
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      setError("Plik jest za duży (maksymalnie 2 MB).");
      return;
    }
    try {
      setRaw(await file.text());
      setPending("import");
    } catch {
      setError("Nie udało się odczytać pliku.");
    }
  }
  function confirm() {
    if (pending === "reset") {
      reset();
      setMessage("Przywrócono scenariusz początkowy.");
    } else if (importState(raw)) {
      setMessage("Dane zostały zaimportowane.");
    }
    setPending(null);
  }
  return (
    <>
      <PageTitle>Ustawienia prototypu</PageTitle>
      <section className="ct-panel prototype-form app-form" aria-labelledby="settings-data">
        <div className="ct-rule">
          <h2 className="ct-label" id="settings-data">
            <span className="ct-ix">01</span> Dane scenariusza
          </h2>
        </div>
        <p className="ct-two-tone">
          Zmiany są zapisane tylko w tej przeglądarce.{" "}
          <span className="ct-ctx">
            Wysłanie linku innej osobie nie przenosi Twoich danych. Eksport pozwala przekazać
            scenariusz lub zachować kopię przed resetem.
          </span>
        </p>
        <div className="ct-actions">
          <Button
            variant="outline"
            onClick={() => downloadText("doroboty-scenariusz.json", serializeState(state))}
          >
            Eksportuj dane
          </Button>
          <Button variant="outline" render={<label />}>
            Importuj dane
            <input
              className="sr-only"
              type="file"
              accept="application/json,.json"
              aria-label="Importuj plik scenariusza"
              onChange={readFile}
            />
          </Button>
          {original !== null && (
            <Button
              variant="outline"
              onClick={() =>
                downloadText("doroboty-zapis-do-odzyskania.txt", original, "text/plain")
              }
            >
              Pobierz poprzedni zapis
            </Button>
          )}
          <Button variant="outline" onClick={() => setPending("reset")}>
            Resetuj scenariusz
          </Button>
        </div>
        {error && (
          <p className="ct-error" role="alert">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="form-status">
            {message}
          </p>
        )}
      </section>
      <section className="ct-panel prototype-form app-form ct-gap" aria-labelledby="settings-about">
        <div className="ct-rule">
          <h2 className="ct-label" id="settings-about">
            <span className="ct-ix">02</span> O prototypie
          </h2>
        </div>
        <p className="ct-two-tone">
          Wybór osoby zastępuje logowanie.{" "}
          <span className="ct-ctx">
            Propozycje AI, Match Score i podsumowania odtwarzają przygotowany scenariusz; nie
            oceniają kompetencji. Używaj przykładowych danych i CV.
          </span>
        </p>
      </section>
      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(v) => {
          if (!v) setPending(null);
        }}
        title={pending === "reset" ? "Zresetować scenariusz?" : "Zastąpić dane scenariusza?"}
        description="Ta operacja zastąpi lokalne zmiany. Możesz najpierw wyeksportować dane."
        label={pending === "reset" ? "Resetuj" : "Importuj"}
        pending={false}
        onConfirm={confirm}
      />
    </>
  );
}
export function PrivacyPage() {
  return (
    <section className="ct-page site-page">
      <section className="ct-hero">
        <span className="ct-label">Prywatność</span>
        <h1>Prywatność prototypu</h1>
      </section>
      <div className="ct-prose ct-section">
        <p>
          Ta wersja służy do ćwiczeń i testów interfejsu. Nie wpisuj prawdziwych danych osobowych
          ani poufnych informacji.
        </p>
        <p>
          Profile, CV, aplikacje, notatki i ustawienia pozostają w pamięci tej przeglądarki.
          Aplikacja nie wysyła ich do bazy, dostawcy AI ani systemu analitycznego. Plik eksportu
          zawiera cały lokalny scenariusz, w tym notatki.
        </p>
        <p>
          Możesz usunąć zmiany przyciskiem „Resetuj scenariusz” w ustawieniach lub wyczyścić dane
          witryny w przeglądarce. Hosting może prowadzić własne logi dostępu.
        </p>
        <h2>Analityka</h2>
        <p>
          Tylko jeśli się zgodzisz, strona wysyła do PostHog Cloud EU (serwery w Unii Europejskiej)
          informacje o tym, jak używasz prototypu: odsłony stron, kliknięcia i nagranie sesji.
          Nagranie ma zamaskowany cały tekst i wszystkie pola formularzy, a obrazy są w nim
          zablokowane. Kliknięcia nie zawierają tekstu przycisków ani linków. Z adresów stron
          usuwamy wyszukiwane frazy i filtry. Nie wysyłamy treści, które wpisujesz, ani danych
          profilu, CV czy aplikacji.
        </p>
        <p>
          PostHog otrzymuje też standardowe dane techniczne: typ przeglądarki, systemu i urządzenia,
          rozmiar ekranu i adres strony odsyłającej. Dostaje też adres IP połączenia, ale go nie
          zapisuje: przed usunięciem wyznacza z niego tylko przybliżoną lokalizację (kraj, miasto).
          Po zgodzie strona zapisuje w pamięci przeglądarki losowy identyfikator, żeby połączyć
          zdarzenia z kolejnych wizyt w tej przeglądarce. Nie używamy cookies. Nie łączymy zdarzeń z
          imieniem ani adresem e-mail.
        </p>
        <p>
          Bez zgody biblioteka PostHog nie jest wczytywana i nic nie jest wysyłane. Zgodę możesz
          wycofać tutaj w każdej chwili; wtedy usuwamy identyfikator z przeglądarki.
        </p>
        <ConsentControls />
      </div>
    </section>
  );
}
