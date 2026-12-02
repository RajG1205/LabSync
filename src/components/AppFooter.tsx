import { Link } from "@tanstack/react-router";
import { LabSyncLogo } from "@/components/LabSyncLogo";
import { useCookieConsent } from "@/lib/cookie-consent";
import { FounderLinks } from "@/components/FounderLinks";
import { FOUNDER } from "@/lib/founder";

const PLATFORM_LINKS = [
  { to: "/", label: "Discover Equipment" },
  { to: "/recommend", label: "AI Experiment Assistant" },
  { to: "/how-it-works", label: "How It Works" },
  { to: "/about", label: "About LabSync" },
] as const;

const SUPPORT_LINKS = [
  { to: "/help", label: "Help & FAQ" },
  { to: "/security", label: "Security Information" },
  { to: "/contact", label: "Contact" },
] as const;

const LEGAL_LINKS = [
  { to: "/privacy", label: "Privacy Policy" },
  { to: "/terms", label: "Terms & Conditions" },
  { to: "/cookies", label: "Cookie Policy" },
] as const;

export function AppFooter() {
  const { openPreferences } = useCookieConsent();

  return (
    <footer className="border-t border-border bg-[#26352F] text-slate-200">
      <div className="mx-auto max-w-7xl px-6 py-12 lg:py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center focus-visible:outline-white">
              <LabSyncLogo variant="horizontal" surface="dark" size="md" />
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-slate-300">
              Research equipment. Intelligently connected. Discover verified laboratory instruments,
              compare technical capabilities, check live availability, and request bookings across
              partner institutions.
            </p>
            <FounderLinks surface="dark" />
            <p className="text-xs text-slate-400">
              A {FOUNDER.brand} product &mdash; {FOUNDER.brandTagline}
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
              Platform
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {PLATFORM_LINKS.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="text-slate-200 transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
              Support &amp; Trust
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {SUPPORT_LINKS.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="text-slate-200 transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
              Legal &amp; Privacy
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {LEGAL_LINKS.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="text-slate-200 transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={openPreferences}
                  className="text-left text-slate-200 transition-colors hover:text-white"
                >
                  Cookie Settings
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {new Date().getFullYear()} LabSync by {FOUNDER.brand}. Scientific research
            infrastructure platform.
          </p>
          <p>Platform legal templates are provided for review prior to institutional deployment.</p>
        </div>
      </div>
    </footer>
  );
}
