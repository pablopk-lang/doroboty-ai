import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePostHog } from "@posthog/react";
import { currentPerson, initialState, transition, type Action, type State } from "./model";
import { STORAGE_KEY, parseState, readState, saveState, type StoragePort } from "./storage";
function browserStorage(): StoragePort | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function useStore() {
  const [loaded] = useState(() => readState(browserStorage()));
  const [state, setState] = useState(loaded.state);
  const [issue, setIssue] = useState(loaded.issue);
  const [error, setError] = useState("");
  const [blocked, setBlocked] = useState(loaded.blocked);
  const latest = useRef(state);
  function commit(next: State, replace = false) {
    latest.current = next;
    setState(next);
    setError("");
    if (blocked && !replace) return;
    try {
      saveState(browserStorage(), next);
      setIssue("");
      if (replace) setBlocked(false);
    } catch (e) {
      setIssue((e as Error).message);
    }
  }
  function run(action: Action) {
    try {
      commit(transition(latest.current, action));
      return true;
    } catch (e) {
      setError(
        e instanceof Error && e.name !== "ZodError"
          ? e.message
          : "Sprawdź poprawność i długość wprowadzonych danych.",
      );
      return false;
    }
  }
  function importState(raw: string) {
    try {
      const next = parseState(raw);
      commit(next, true);
      return next;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }
  useEffect(() => {
    document.documentElement.classList.remove("dark");
  }, []);
  // Another tab of this browser saved the shared scenario: adopt it before this tab's next
  // change, so a stale tab never overwrites newer work. Unreadable or removed values are ignored.
  useEffect(() => {
    if (blocked) return;
    function adoptForeignSave(e: StorageEvent) {
      if (e.key !== STORAGE_KEY || e.newValue === null) return;
      try {
        const next = parseState(e.newValue);
        latest.current = next;
        setState(next);
        setIssue("");
      } catch {
        // Keep the current state; this tab's next save stays readable.
      }
    }
    window.addEventListener("storage", adoptForeignSave);
    return () => window.removeEventListener("storage", adoptForeignSave);
  }, [blocked]);
  return {
    state,
    issue,
    error,
    blocked,
    original: loaded.original,
    run,
    importState,
    clearError: () => setError(""),
    reset: () => commit(initialState(), true),
  };
}
type Store = ReturnType<typeof useStore>;
const Context = createContext<Store | null>(null);

function RestoredPersonIdentity() {
  const posthog = usePostHog();
  const { state } = usePrototype();
  const restoredPerson = useRef(currentPerson(state)).current;

  useEffect(() => {
    if (restoredPerson) {
      posthog?.identify(restoredPerson.id, {
        name: restoredPerson.name,
        role: restoredPerson.role,
      });
    }
  }, [posthog, restoredPerson]);

  return null;
}

export function PrototypeProvider({ children }: { children: ReactNode }) {
  const store = useStore();
  const posthog = usePostHog();
  const reset = () => {
    if (currentPerson(store.state)) posthog?.reset();
    store.reset();
  };

  return (
    <Context.Provider value={{ ...store, reset }}>
      <RestoredPersonIdentity />
      {children}
    </Context.Provider>
  );
}
export function usePrototype() {
  const store = useContext(Context);
  if (!store) throw new Error("PrototypeProvider is required");
  return store;
}
