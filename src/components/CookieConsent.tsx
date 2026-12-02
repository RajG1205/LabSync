import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Cookie, Lock, SlidersHorizontal } from "lucide-react";
import { useCookieConsent } from "@/lib/cookie-consent";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type CategoryMeta = {
  id: "necessary" | "functional" | "analytics" | "marketing";
  title: string;
  description: string;
  required?: boolean;
};

const CATEGORIES: CategoryMeta[] = [
  {
    id: "necessary",
    title: "Necessary",
    description:
      "Required for authentication sessions, CSRF request protection, and storing your cookie consent choice. Cannot be disabled.",
    required: true,
  },
  {
    id: "functional",
    title: "Functional",
    description:
      "Remembers interface preferences such as your default pricing tier or recently used discovery filters.",
  },
  {
    id: "analytics",
    title: "Analytics",
    description:
      "Optional aggregated telemetry to understand search performance and workflow bottlenecks. Disabled by default and never loaded without your consent.",
  },
  {
    id: "marketing",
    title: "Marketing",
    description:
      "Optional outreach or campaign attribution cookies. LabSync does not currently run third-party advertising trackers.",
  },
];

export function CookieConsent() {
  const {
    bannerOpen,
    preferencesOpen,
    setPreferencesOpen,
    effectivePreferences,
    acceptAll,
    rejectNonEssential,
    savePreferences,
  } = useCookieConsent();

  const [functional, setFunctional] = useState(effectivePreferences.functional);
  const [analytics, setAnalytics] = useState(effectivePreferences.analytics);
  const [marketing, setMarketing] = useState(effectivePreferences.marketing);

  useEffect(() => {
    if (preferencesOpen) {
      setFunctional(effectivePreferences.functional);
      setAnalytics(effectivePreferences.analytics);
      setMarketing(effectivePreferences.marketing);
    }
  }, [preferencesOpen, effectivePreferences]);

  const checkedMap = {
    necessary: true,
    functional,
    analytics,
    marketing,
  };

  function toggle(id: CategoryMeta["id"], value: boolean) {
    if (id === "functional") setFunctional(value);
    if (id === "analytics") setAnalytics(value);
    if (id === "marketing") setMarketing(value);
  }

  return (
    <>
      {bannerOpen && (
        <aside
          aria-label="Cookie consent"
          role="region"
          className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 p-4 shadow-[var(--shadow-lift)] backdrop-blur-md sm:bottom-4 sm:left-4 sm:right-4 sm:mx-auto sm:max-w-4xl sm:rounded-xl sm:border sm:p-5"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                <Cookie className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-foreground">Cookie &amp; privacy preferences</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  LabSync uses strictly necessary storage for authentication and security. Optional
                  categories are never activated unless you consent. Review our{" "}
                  <Link
                    to="/cookies"
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Cookie Policy
                  </Link>{" "}
                  and{" "}
                  <Link
                    to="/privacy"
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Privacy Policy
                  </Link>
                  .
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPreferencesOpen(true)}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                Customize Preferences
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={rejectNonEssential}>
                Reject Non-Essential
              </Button>
              <Button type="button" variant="default" size="sm" onClick={acceptAll}>
                Accept All
              </Button>
            </div>
          </div>
        </aside>
      )}

      <Dialog open={preferencesOpen} onOpenChange={setPreferencesOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Cookie className="h-4 w-4 text-primary" aria-hidden="true" />
              Cookie Settings
            </DialogTitle>
            <DialogDescription>
              Choose which cookie categories LabSync may store in your browser. Strictly necessary
              storage remains enabled to keep authentication and CSRF protection working.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            {CATEGORIES.map((cat) => (
              <div
                key={cat.id}
                className="flex items-start justify-between gap-4 rounded-lg border border-border bg-background/60 p-3.5"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Label htmlFor={`cookie-${cat.id}`} className="text-sm font-medium">
                      {cat.title}
                    </Label>
                    {cat.required && (
                      <span className="inline-flex items-center gap-1 rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-medium text-secondary-foreground">
                        <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                        Always active
                      </span>
                    )}
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">{cat.description}</p>
                </div>
                <Switch
                  id={`cookie-${cat.id}`}
                  checked={checkedMap[cat.id]}
                  disabled={cat.required}
                  aria-label={`${cat.title} cookies`}
                  onCheckedChange={(val) => toggle(cat.id, val)}
                />
              </div>
            ))}
          </div>

          <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" onClick={rejectNonEssential}>
                Reject Optional
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={acceptAll}>
                Accept All
              </Button>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setPreferencesOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => savePreferences({ functional, analytics, marketing })}
              >
                Save Preferences
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
