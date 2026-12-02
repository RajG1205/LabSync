import { createFileRoute, Link } from "@tanstack/react-router";
import { PublicPageLayout } from "@/components/PublicPageLayout";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — LabSync" },
      {
        name: "description",
        content:
          "How LabSync handles account information, search and booking records, cookies, Supabase storage, and user privacy rights.",
      },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <PublicPageLayout
      breadcrumbs={[{ label: "Discover", to: "/" }, { label: "Privacy Policy" }]}
      eyebrow="Legal & Privacy"
      title="Privacy Policy"
      description="Draft privacy notice reflecting LabSync's actual data handling, Supabase integration, and cookie controls."
      narrow
    >
      <article className="panel space-y-8 p-6 text-sm leading-relaxed text-muted-foreground sm:p-8">
        <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
          <strong>Template Notice:</strong> This Privacy Policy is an initial operational draft
          prepared to match LabSync&apos;s technical implementation. Insert your legal entity
          details and have a qualified legal professional review this document before production
          use.
        </div>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">1. Entity &amp; Scope</h2>
          <p>
            This Privacy Policy describes how <strong>[Operating Legal Entity Name]</strong>{" "}
            (&ldquo;LabSync&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) collects, uses, and protects
            information when you browse the equipment directory, authenticate, request laboratory
            bookings, or use the AI Experiment Assistant.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">2. Information We Collect</h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong>Account Information:</strong> Name, email address, optional organization name,
              and user role/type provided during registration or profile setup.
            </li>
            <li>
              <strong>Search &amp; Booking Data:</strong> Equipment selections, requested start/end
              timestamps, billing tier, experiment purpose descriptions, optional sample handling
              notes, booking status, and sample lifecycle updates.
            </li>
            <li>
              <strong>AI Assistant Prompts:</strong> Experiment goal text you explicitly submit to
              the AI Experiment Assistant.
            </li>
            <li>
              <strong>Technical Information:</strong> Standard HTTP request headers required for
              authentication bearer verification, CSRF protection, and error diagnostics.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            3. Cookies &amp; Browser Storage
          </h2>
          <p>
            LabSync stores strictly necessary authentication session tokens and your versioned
            cookie consent preference (
            <code className="font-mono text-xs">labsync_cookie_consent_v1</code> /{" "}
            <code className="font-mono text-xs">labsync_consent</code>). Optional Functional,
            Analytics, and Marketing categories remain disabled unless you opt in. For full details,
            visit our{" "}
            <Link to="/cookies" className="text-primary underline-offset-4 hover:underline">
              Cookie Policy
            </Link>
            .
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            4. Data Processing, Storage &amp; Supabase Integration
          </h2>
          <p>
            When connected to a Supabase project, account authentication, profiles, role
            assignments, equipment records, and bookings are stored in PostgreSQL with Row Level
            Security (RLS) policies enforced at the database layer. When running in local demo mode
            without Supabase credentials, demonstration records are stored locally in your
            browser&apos;s <code className="font-mono text-xs">localStorage</code>.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">5. Third-Party Services</h2>
          <p>
            Depending on deployment configuration, LabSync integrates with: (a) Supabase for
            authentication and managed PostgreSQL storage, and (b) Groq (when{" "}
            <code className="font-mono text-xs">GROQ_API_KEY</code> is configured server-side) to
            generate technique recommendations from experiment descriptions. If no Groq key is
            configured, recommendations run locally via deterministic keyword matching without
            external API calls.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">6. Data Retention</h2>
          <p>
            Account and booking records are retained for as long as required to support facility
            operations, auditability of equipment usage, and institutional billing reconciliation,
            or until deletion is requested subject to institutional record-keeping obligations.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">7. User Rights</h2>
          <p>
            Subject to applicable law in your jurisdiction, you may request access to, correction
            of, or deletion of your personal account data, and you may withdraw optional cookie
            consent at any time via Cookie Settings in the footer.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">8. Security Practices</h2>
          <p>
            We enforce server-side authentication verification, Row Level Security, CSRF middleware
            on server functions, and server-side price and conflict validation. Detailed technical
            information is documented on our{" "}
            <Link to="/security" className="text-primary underline-offset-4 hover:underline">
              Security Information
            </Link>{" "}
            page.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            9. Policy Updates &amp; Contact
          </h2>
          <p>
            Material updates to this policy will be posted on this page with a revised effective
            date. Privacy requests may be directed to{" "}
            <span className="font-mono text-foreground">[privacy@labsync.example]</span> or{" "}
            <span className="font-mono text-foreground">
              [Registered Legal Address Placeholder]
            </span>
            .
          </p>
        </section>
      </article>
    </PublicPageLayout>
  );
}
