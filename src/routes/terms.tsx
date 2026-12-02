import { createFileRoute } from "@tanstack/react-router";
import { PublicPageLayout } from "@/components/PublicPageLayout";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms & Conditions — LabSync" },
      {
        name: "description",
        content:
          "Platform Terms and Conditions governing account responsibilities, equipment booking requests, approvals, and host institution policies.",
      },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <PublicPageLayout
      breadcrumbs={[{ label: "Discover", to: "/" }, { label: "Terms & Conditions" }]}
      eyebrow="Legal"
      title="Terms & Conditions"
      description="Initial draft platform terms distinguishing LabSync platform rules from host institution facility policies."
      narrow
    >
      <article className="panel space-y-7 p-6 text-sm leading-relaxed text-muted-foreground sm:p-8">
        <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
          <strong>Legal Review Notice:</strong> These Terms &amp; Conditions are an initial draft
          for product completeness. Have qualified legal counsel review and complete all bracketed
          placeholders prior to commercial or institutional launch.
        </div>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">1. Acceptance of Terms</h2>
          <p>
            By accessing or using LabSync, operated by{" "}
            <strong>[Operating Legal Entity Name]</strong>, you agree to be bound by these Terms
            &amp; Conditions. If you use LabSync on behalf of an institution or organization, you
            represent that you are authorized to bind that organization.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            2. Eligibility &amp; Account Responsibilities
          </h2>
          <p>
            You must provide accurate registration details, maintain the confidentiality of your
            login credentials, and promptly notify us of any unauthorized account activity. Accounts
            are personal and may not be shared or used to misrepresent your institutional
            affiliation or billing tier.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            3. Platform Terms vs. Host Institution Policies
          </h2>
          <p>
            LabSync provides discovery, scheduling, and workflow coordination software.{" "}
            <strong>
              Physical access to laboratory instruments, biosafety or chemical safety clearances,
              operator training requirements, sample acceptance, and institutional invoicing are
              governed independently by each host institution&apos;s laboratory policies.
            </strong>
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            4. Equipment Access, Bookings, Approvals &amp; Cancellations
          </h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              Submitting a booking request does not guarantee instrument access until reviewed and
              approved by an authorized lab manager for that facility.
            </li>
            <li>
              Requesters must provide accurate experimental objectives and disclose any hazardous,
              reactive, biological, or sensitive sample properties.
            </li>
            <li>
              Users may cancel their own pending or approved bookings via the My Bookings workspace;
              host institutions may enforce separate late-cancellation fees under their local
              facility agreements.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            5. Acceptable Use &amp; Prohibited Activities
          </h2>
          <p>
            You agree not to attempt unauthorized access to other users&apos; bookings, bypass rate
            or role controls, interfere with facility scheduling availability, scrape private
            endpoints, or submit unlawful or dangerous material requests.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            6. Intellectual Property &amp; Third-Party Services
          </h2>
          <p>
            LabSync software, branding, and trademarks remain the property of{" "}
            <strong>[Operating Legal Entity Name]</strong>. Research data, sample records, and
            reports remain subject to agreements between the researcher and the host institution.
            Third-party infrastructure providers (including database and optional AI providers) are
            governed by their respective service terms.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            7. Service Availability &amp; Limitation of Liability
          </h2>
          <p>
            LabSync is provided on an &ldquo;as available&rdquo; basis. Instrument downtime,
            unscheduled maintenance, or AI recommendation inaccuracies do not create liability for
            indirect or consequential research losses to the maximum extent permitted by applicable
            law.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            8. Suspension, Termination &amp; Changes
          </h2>
          <p>
            We may suspend or terminate access for violations of these terms or security abuse. We
            may update these Terms &amp; Conditions from time to time by posting revised terms here.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            9. Governing Law &amp; Contact
          </h2>
          <p>
            These terms are governed by the laws of <strong>[Jurisdiction Placeholder]</strong>.
            Legal notices may be sent to{" "}
            <span className="font-mono text-foreground">[legal@labsync.example]</span>.
          </p>
        </section>
      </article>
    </PublicPageLayout>
  );
}
