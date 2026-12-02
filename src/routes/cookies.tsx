import { createFileRoute } from "@tanstack/react-router";
import { Cookie, SlidersHorizontal } from "lucide-react";
import { PublicPageLayout } from "@/components/PublicPageLayout";
import { useCookieConsent } from "@/lib/cookie-consent";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/cookies")({
  head: () => ({
    meta: [
      { title: "Cookie Policy & Settings — LabSync" },
      {
        name: "description",
        content:
          "Understand how LabSync uses necessary storage and optional cookie categories, and manage your consent preferences.",
      },
    ],
  }),
  component: CookiePolicyPage,
});

const COOKIE_INVENTORY = [
  {
    name: "labsync_cookie_consent_v1 / labsync_consent",
    category: "Necessary",
    purpose: "Stores your versioned cookie consent selections.",
    duration: "180 days",
  },
  {
    name: "sb-*-auth-token (Supabase Auth)",
    category: "Necessary",
    purpose: "Maintains authenticated session tokens when connected to Supabase.",
    duration: "Session / Refresh lifecycle",
  },
  {
    name: "labsync_mock_db_v1",
    category: "Necessary (Demo Mode Only)",
    purpose:
      "Stores demonstration session and booking state in localStorage when Supabase is not configured.",
    duration: "Until cleared",
  },
];

function CookiePolicyPage() {
  const { effectivePreferences, hasDecided, openPreferences, acceptAll, rejectNonEssential } =
    useCookieConsent();

  return (
    <PublicPageLayout
      breadcrumbs={[{ label: "Discover", to: "/" }, { label: "Cookie Policy" }]}
      eyebrow="Privacy Controls"
      title="Cookie Policy & Settings"
      description="Transparent inventory of browser cookies and local storage used by LabSync, with live preference controls."
      actions={
        <Button type="button" onClick={openPreferences}>
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          Open Cookie Settings
        </Button>
      }
      narrow
    >
      <div className="space-y-8">
        <section className="panel p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-primary">
                <Cookie className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-foreground">Your current preference</h2>
                <p className="text-xs text-muted-foreground">
                  {hasDecided
                    ? "Saved versioned consent is active in this browser."
                    : "No preference saved yet — optional categories remain disabled."}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" onClick={rejectNonEssential}>
                Reject Non-Essential
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={openPreferences}>
                Customize
              </Button>
              <Button type="button" size="sm" onClick={acceptAll}>
                Accept All
              </Button>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-4">
            {[
              { label: "Necessary", on: true },
              { label: "Functional", on: effectivePreferences.functional },
              { label: "Analytics", on: effectivePreferences.analytics },
              { label: "Marketing", on: effectivePreferences.marketing },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-border bg-background px-3.5 py-2.5 text-xs"
              >
                <p className="font-medium text-foreground">{item.label}</p>
                <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                  {item.on ? "Enabled" : "Disabled"}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="panel overflow-hidden">
          <div className="border-b border-border px-6 py-4">
            <h2 className="text-base font-semibold text-foreground">
              Storage &amp; cookie inventory
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-secondary/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-6 py-3">Key / Cookie</th>
                  <th className="px-6 py-3">Category</th>
                  <th className="px-6 py-3">Purpose</th>
                  <th className="px-6 py-3">Retention</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-muted-foreground">
                {COOKIE_INVENTORY.map((row) => (
                  <tr key={row.name}>
                    <td className="px-6 py-3.5 font-mono text-foreground">{row.name}</td>
                    <td className="px-6 py-3.5">{row.category}</td>
                    <td className="px-6 py-3.5">{row.purpose}</td>
                    <td className="px-6 py-3.5">{row.duration}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel space-y-3 p-6 text-sm leading-relaxed text-muted-foreground sm:p-8">
          <h2 className="text-base font-semibold text-foreground">Consent enforcement</h2>
          <p>
            LabSync does not load optional analytics or advertising trackers prior to explicit user
            consent. You can revisit your choices at any time by clicking{" "}
            <button
              type="button"
              onClick={openPreferences}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Cookie Settings
            </button>{" "}
            in the footer.
          </p>
        </section>
      </div>
    </PublicPageLayout>
  );
}
