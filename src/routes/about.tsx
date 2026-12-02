import { createFileRoute, Link } from "@tanstack/react-router";
import { Building2, CalendarCheck, Compass, Cpu, ShieldCheck, Sparkles } from "lucide-react";
import { PublicPageLayout } from "@/components/PublicPageLayout";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About LabSync — Scientific Research Infrastructure" },
      {
        name: "description",
        content:
          "Learn how LabSync connects researchers, students, and institutions with shared laboratory instruments.",
      },
    ],
  }),
  component: AboutPage,
});

const PILLARS = [
  {
    icon: Compass,
    title: "Structured Instrument Discovery",
    body: "Search across universities and national research centers by instrument category, technical resolution, geographic proximity, and live operational status.",
  },
  {
    icon: Cpu,
    title: "Verified Technical Records",
    body: "Each listing distinguishes database-verified specifications, capabilities, and host facility metadata from unrecorded fields.",
  },
  {
    icon: CalendarCheck,
    title: "Conflict-Checked Reservations",
    body: "Real-time availability boards prevent overlapping bookings and maintenance collisions while enforcing tiered institutional pricing server-side.",
  },
  {
    icon: Sparkles,
    title: "AI Experiment Guidance",
    body: "Translate plain-language experimental goals into candidate analytical techniques, sample preparation notes, and matched registry equipment.",
  },
  {
    icon: Building2,
    title: "Multi-Tier Institutional Access",
    body: "Supports distinct hourly rate cards for students, academic researchers, startups, and industry or government collaborators.",
  },
  {
    icon: ShieldCheck,
    title: "Role-Based Facility Governance",
    body: "Facility managers retain full approval authority, sample lifecycle tracking, instrument status toggles, and maintenance scheduling.",
  },
];

function AboutPage() {
  return (
    <PublicPageLayout
      showFounder
      breadcrumbs={[{ label: "Discover", to: "/" }, { label: "About LabSync" }]}
      eyebrow="Platform Overview"
      title="About LabSync"
      description="Research equipment. Intelligently connected. LabSync is a laboratory equipment discovery and reservation platform built for academic institutions, research centers, and industry teams."
    >
      <div className="space-y-12">
        <section className="panel p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-foreground">Why LabSync exists</h2>
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-muted-foreground">
            <p>
              High-precision scientific instruments—such as field emission scanning electron
              microscopes, X-ray diffractometers, atomic force microscopes, and chromatographic
              systems—are concentrated within specialized university departments and national
              laboratories. Discovering which facility houses the right capability, verifying
              availability, and coordinating approval often relies on fragmented spreadsheets and
              manual emails.
            </p>
            <p>
              LabSync standardizes this workflow into a single institutional directory and booking
              system. Researchers can inspect verified specifications and reserve open hours, while
              facility managers govern approvals, sample intake, and maintenance windows from a
              dedicated administrative workspace.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground">Core platform capabilities</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PILLARS.map((item) => (
              <div key={item.title} className="panel p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-primary">
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-foreground">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="panel flex flex-col items-start justify-between gap-4 bg-secondary/40 p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Explore the instrument registry
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Browse available equipment or test the AI Experiment Assistant with your research
              goal.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button asChild variant="outline">
              <Link to="/how-it-works">How It Works</Link>
            </Button>
            <Button asChild>
              <Link to="/">Open Directory</Link>
            </Button>
          </div>
        </section>
      </div>
    </PublicPageLayout>
  );
}
