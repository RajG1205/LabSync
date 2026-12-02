import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, Lock, Database, KeyRound, AlertTriangle } from "lucide-react";
import { PublicPageLayout } from "@/components/PublicPageLayout";

export const Route = createFileRoute("/security")({
  head: () => ({
    meta: [
      { title: "Security Information — LabSync" },
      {
        name: "description",
        content:
          "Technical overview of LabSync authentication, Row Level Security, server-side validation, secret handling, and responsible disclosure.",
      },
    ],
  }),
  component: SecurityPage,
});

const CONTROLS = [
  {
    icon: Lock,
    title: "Authentication & Session Handling",
    body: "User authentication is powered by Supabase Auth with bearer token attachment via TanStack Start function middleware. Protected workspace routes (/dashboard, /bookings, /admin) check session state and prevent public search indexing.",
  },
  {
    icon: Database,
    title: "Database Row Level Security (RLS)",
    body: "PostgreSQL RLS policies restrict booking reads to the owning user or authorized facility managers, prevent unauthenticated access to pricing and profile tables, and separate public catalog projections from private rates.",
  },
  {
    icon: ShieldCheck,
    title: "Server-Side Validation & CSRF Protection",
    body: "Booking pricing, time-slot conflict checks, maintenance window collisions, duration bounds, and cancellation transitions are enforced in PostgreSQL triggers (validate_booking). Server functions are protected by TanStack Start CSRF middleware.",
  },
  {
    icon: KeyRound,
    title: "Secret Isolation",
    body: "Privileged keys such as DATABASE_URL and GROQ_API_KEY are read exclusively inside server-side handlers (process.env) and are never exposed via client-bundled VITE_ environment variables.",
  },
];

function SecurityPage() {
  return (
    <PublicPageLayout
      breadcrumbs={[{ label: "Discover", to: "/" }, { label: "Security Information" }]}
      eyebrow="Architecture & Trust"
      title="Security Information"
      description="Accurate overview of implemented authentication, access controls, database policies, and responsible disclosure."
      narrow
    >
      <div className="space-y-8">
        <div className="grid gap-5 sm:grid-cols-2">
          {CONTROLS.map((c) => (
            <div key={c.title} className="panel p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-primary">
                <c.icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-foreground">{c.title}</h2>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{c.body}</p>
            </div>
          ))}
        </div>

        <section className="panel space-y-3 p-6 text-sm leading-relaxed text-muted-foreground sm:p-8">
          <h2 className="text-base font-semibold text-foreground">Role-Based Access Control</h2>
          <p>
            Administrative capabilities in the Admin Console (booking approvals, sample stage
            updates, instrument status changes, and maintenance scheduling) require{" "}
            <code className="font-mono text-xs">admin</code> or{" "}
            <code className="font-mono text-xs">lab_manager</code> roles verified at the database
            and API layer—not merely hidden frontend navigation links. Non-manager users can only
            view and cancel their own pending or approved reservations.
          </p>
        </section>

        <section className="panel space-y-3 p-6 text-sm leading-relaxed text-muted-foreground sm:p-8">
          <div className="flex items-center gap-2 text-foreground">
            <AlertTriangle className="h-4 w-4 text-primary" aria-hidden="true" />
            <h2 className="text-base font-semibold">
              Responsible Disclosure &amp; Assurance Scope
            </h2>
          </div>
          <p>
            If you discover a potential security vulnerability in LabSync, please report it
            responsibly with reproduction details to{" "}
            <span className="font-mono text-foreground">[security@labsync.example]</span> (replace
            this placeholder with your organization&apos;s security contact mailbox prior to
            deployment) or via the{" "}
            <Link to="/contact" className="text-primary underline-offset-4 hover:underline">
              Contact page
            </Link>
            .
          </p>
          <p className="text-xs">
            Note: LabSync does not claim third-party security certifications (such as SOC 2 or ISO
            27001) or external penetration testing attestation unless independently completed and
            documented for a specific production deployment.
          </p>
        </section>
      </div>
    </PublicPageLayout>
  );
}
