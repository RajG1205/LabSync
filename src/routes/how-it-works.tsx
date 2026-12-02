import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, CalendarCheck, ShieldCheck, FlaskConical, Wrench, ArrowRight } from "lucide-react";
import { PublicPageLayout } from "@/components/PublicPageLayout";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/how-it-works")({
  head: () => ({
    meta: [
      { title: "How It Works — LabSync" },
      {
        name: "description",
        content:
          "Step-by-step workflow for discovering laboratory instruments, requesting slots, tracking sample status, and managing facility approvals.",
      },
    ],
  }),
  component: HowItWorksPage,
});

const RESEARCHER_STEPS = [
  {
    step: "01",
    icon: Search,
    title: "Discover or describe your experiment",
    body: "Search the directory by instrument type, model, technical resolution (e.g., 1 nm), or distance from a city. If you are unsure which technique fits best, use the AI Experiment Assistant.",
  },
  {
    step: "02",
    icon: FlaskConical,
    title: "Inspect specifications and live slots",
    body: "Review verified instrument specs, capabilities, and the 5-day availability board. Sign in to view institutional rates across Student, Researcher, Startup, and Industry tiers.",
  },
  {
    step: "03",
    icon: CalendarCheck,
    title: "Submit a booking request",
    body: "Choose an open hour, select session duration (1–4 hours), describe your experimental objective, and include sample preparation or hazard notes.",
  },
  {
    step: "04",
    icon: ShieldCheck,
    title: "Track approval and sample lifecycle",
    body: "Once a facility manager approves your request, follow your sample through Submitted, Received, In Progress, Analysis, and Report Ready stages.",
  },
];

const FACILITY_STEPS = [
  {
    step: "01",
    title: "Publish verified instrument profiles",
    body: "Maintain manufacturer, model, resolution, capabilities, and four-tier hourly pricing in the registry.",
  },
  {
    step: "02",
    title: "Block planned maintenance windows",
    body: "Schedule calibration or overhaul windows in the Admin Console. Database validation automatically prevents conflicting booking requests.",
  },
  {
    step: "03",
    title: "Review requests and advance sample stages",
    body: "Approve or reject pending bookings based on sample suitability and facility capacity, then update sample milestones as runs progress.",
  },
];

function HowItWorksPage() {
  return (
    <PublicPageLayout
      showFounder
      breadcrumbs={[{ label: "Discover", to: "/" }, { label: "How It Works" }]}
      eyebrow="Workflow Guide"
      title="How LabSync Works"
      description="From initial instrument search to facility approval and sample completion, every stage follows a structured, auditable workflow."
    >
      <div className="space-y-12">
        <section>
          <h2 className="text-xl font-semibold text-foreground">For Researchers &amp; Students</h2>
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {RESEARCHER_STEPS.map((s) => (
              <div key={s.step} className="panel p-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-primary">
                    STEP {s.step}
                  </span>
                  <s.icon className="h-4 w-4 text-primary" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-base font-semibold text-foreground">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="panel p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <Wrench className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="text-xl font-semibold text-foreground">
              For Host Facilities &amp; Lab Managers
            </h2>
          </div>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {FACILITY_STEPS.map((s) => (
              <div key={s.step} className="rounded-lg border border-border bg-background p-5">
                <span className="font-mono text-xs font-semibold text-primary">{s.step}</span>
                <h3 className="mt-2 text-sm font-semibold text-foreground">{s.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/">
              Browse Equipment Directory
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/recommend">Try AI Experiment Assistant</Link>
          </Button>
        </div>
      </div>
    </PublicPageLayout>
  );
}
