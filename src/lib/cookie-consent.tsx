import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export const CONSENT_VERSION = 1;
export const CONSENT_STORAGE_KEY = "labsync_cookie_consent_v1";
export const CONSENT_COOKIE_NAME = "labsync_consent";

export type CookieCategory = "necessary" | "functional" | "analytics" | "marketing";

export type CookiePreferences = {
  version: number;
  necessary: true;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
  updatedAt: string;
};

const DEFAULT_UNDECIDED: Omit<CookiePreferences, "updatedAt"> = {
  version: CONSENT_VERSION,
  necessary: true,
  functional: false,
  analytics: false,
  marketing: false,
};

function readCookieValue(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${encodeURIComponent(name)}=`));
  if (!match) return null;
  const raw = match.split("=").slice(1).join("=");
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

function writeCookieValue(name: string, value: string, maxAgeSeconds = 15_552_000): void {
  if (typeof document === "undefined") return;
  const secure =
    typeof window !== "undefined" && window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax${secure}`;
}

export function parseStoredConsent(raw: string | null): CookiePreferences | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CookiePreferences>;
    if (parsed.version !== CONSENT_VERSION) return null;
    if (typeof parsed.updatedAt !== "string") return null;
    return {
      version: CONSENT_VERSION,
      necessary: true,
      functional: Boolean(parsed.functional),
      analytics: Boolean(parsed.analytics),
      marketing: Boolean(parsed.marketing),
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return null;
  }
}

export function loadStoredConsent(): CookiePreferences | null {
  if (typeof window === "undefined") return null;
  try {
    const fromStorage = parseStoredConsent(window.localStorage.getItem(CONSENT_STORAGE_KEY));
    if (fromStorage) return fromStorage;
  } catch {
    // localStorage may be blocked in strict privacy modes; fall back to cookie.
  }
  return parseStoredConsent(readCookieValue(CONSENT_COOKIE_NAME));
}

export function persistConsent(prefs: CookiePreferences): void {
  const serialized = JSON.stringify(prefs);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota errors; cookie still persists preferences.
    }
  }
  writeCookieValue(CONSENT_COOKIE_NAME, serialized);
}

type CookieConsentContextValue = {
  preferences: CookiePreferences | null;
  effectivePreferences: Omit<CookiePreferences, "updatedAt">;
  hasDecided: boolean;
  bannerOpen: boolean;
  preferencesOpen: boolean;
  setPreferencesOpen: (open: boolean) => void;
  openPreferences: () => void;
  acceptAll: () => void;
  rejectNonEssential: () => void;
  savePreferences: (partial: {
    functional: boolean;
    analytics: boolean;
    marketing: boolean;
  }) => void;
};

const CookieConsentContext = createContext<CookieConsentContextValue | null>(null);

export function CookieConsentProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<CookiePreferences | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [preferencesOpen, setPreferencesOpen] = useState(false);

  useEffect(() => {
    const stored = loadStoredConsent();
    setPreferences(stored);
    setHydrated(true);
  }, []);

  const commit = useCallback(
    (next: { functional: boolean; analytics: boolean; marketing: boolean }) => {
      const record: CookiePreferences = {
        version: CONSENT_VERSION,
        necessary: true,
        functional: next.functional,
        analytics: next.analytics,
        marketing: next.marketing,
        updatedAt: new Date().toISOString(),
      };
      persistConsent(record);
      setPreferences(record);
      setPreferencesOpen(false);
    },
    [],
  );

  const acceptAll = useCallback(() => {
    commit({ functional: true, analytics: true, marketing: true });
  }, [commit]);

  const rejectNonEssential = useCallback(() => {
    commit({ functional: false, analytics: false, marketing: false });
  }, [commit]);

  const savePreferences = useCallback(
    (partial: { functional: boolean; analytics: boolean; marketing: boolean }) => {
      commit(partial);
    },
    [commit],
  );

  const openPreferences = useCallback(() => {
    setPreferencesOpen(true);
  }, []);

  const hasDecided = preferences !== null;
  const bannerOpen = hydrated && !hasDecided && !preferencesOpen;

  return (
    <CookieConsentContext.Provider
      value={{
        preferences,
        effectivePreferences: preferences ?? DEFAULT_UNDECIDED,
        hasDecided,
        bannerOpen,
        preferencesOpen,
        setPreferencesOpen,
        openPreferences,
        acceptAll,
        rejectNonEssential,
        savePreferences,
      }}
    >
      {children}
    </CookieConsentContext.Provider>
  );
}

export function useCookieConsent(): CookieConsentContextValue {
  const ctx = useContext(CookieConsentContext);
  if (!ctx) {
    throw new Error("useCookieConsent must be used within CookieConsentProvider");
  }
  return ctx;
}
