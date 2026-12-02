import { createFileRoute, Link } from "@tanstack/react-router";
import { PublicPageLayout } from "@/components/PublicPageLayout";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "Help & FAQ — LabSync" },
      {
        name: "description",
        content:
          "Frequently asked questions about searching instruments, hybrid filters, pricing tiers, booking approvals, cancellations, and security.",
      },
    ],
  }),
  component: HelpPage,
});

const FAQS = [
  {
    q: "How does hybrid search work on the Discover page?",
    a: "LabSync combines keyword matching (instrument name, category, manufacturer, model, specs, capabilities, and institution) with structured extraction for distance queries like 'SEM within 150 km of Mumbai' or 'near Chennai' and resolution ceilings like '1 nm resolution'. It is deterministic rule-based extraction rather than opaque vector search.",
  },
  {
    q: "Why do I need to sign in to view hourly pricing and reserve a slot?",
    a: "Hourly rates differ across Student, Research Scholar / Faculty, Startup, and Industry tiers, and reservations require an authenticated user identity so approvals, sample tracking, and server-side price calculations remain auditable.",
  },
  {
    q: "How is booking pricing calculated?",
    a: "While an estimated cost is shown before submission, the authoritative booking price is calculated server-side (via database trigger in Supabase or the backend store in demo mode) from the equipment's rate card and the exact slot duration.",
  },
  {
    q: "Can I cancel a booking after submitting it?",
    a: "Yes. You can cancel your own pending or approved bookings directly from the My Bookings page. Once cancelled, the time slot is released back to the instrument's availability board.",
  },
  {
    q: "What do the sample lifecycle stages mean?",
    a: "Bookings move through five stages: Submitted (request created), Received (booking approved / sample intake logged), In Progress (active instrument run), Analysis (post-run evaluation), and Report Ready (session completed and results ready).",
  },
  {
    q: "How trustworthy are the AI Experiment Assistant recommendations?",
    a: "The AI Experiment Assistant provides advisory technique and sample preparation suggestions based on your experiment description. Always confirm compatibility, safety requirements, and exact operating parameters with the host facility manager before shipping or bringing samples.",
  },
];

function HelpPage() {
  return (
    <PublicPageLayout
      breadcrumbs={[{ label: "Discover", to: "/" }, { label: "Help & FAQ" }]}
      eyebrow="Documentation"
      title="Help & Frequently Asked Questions"
      description="Answers on searching the equipment directory, booking workflows, cancellations, and platform behavior."
      narrow
    >
      <div className="space-y-8">
        <div className="panel p-6 sm:p-8">
          <Accordion type="single" collapsible className="w-full">
            {FAQS.map((item, idx) => (
              <AccordionItem key={item.q} value={`faq-${idx}`}>
                <AccordionTrigger className="text-left text-sm font-semibold text-foreground">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>

        <div className="panel flex flex-wrap items-center justify-between gap-4 bg-secondary/40 p-6">
          <div>
            <h2 className="text-base font-semibold text-foreground">Need further assistance?</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Review our Security overview or reach out through the Contact page.
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/security">Security Information</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/contact">Contact Support</Link>
            </Button>
          </div>
        </div>
      </div>
    </PublicPageLayout>
  );
}
