import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { Mail, Building2, CheckCircle2, Info, Loader2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { PublicPageLayout } from "@/components/PublicPageLayout";
import { FounderLinks } from "@/components/FounderLinks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { submitContact } from "@/lib/contact.functions";
import { ContactInputSchema, CONTACT_TOPICS } from "@/lib/contact/schema";
import { FOUNDER, FOUNDER_MAILTO } from "@/lib/founder";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — LabSync" },
      {
        name: "description",
        content:
          "Contact the LabSync team regarding institutional onboarding, support, or security.",
      },
    ],
    links: [{ rel: "canonical", href: "/contact" }],
  }),
  component: ContactPage,
});

type Topic = (typeof CONTACT_TOPICS)[number];

function ContactPage() {
  const send = useServerFn(submitContact);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState<Topic>("onboarding");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [fieldError, setFieldError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => send({ data: { name, email, topic, message, website } }),
    onSuccess: (result) => {
      if (result.status === "sent") {
        toast.success("Message sent");
        setMessage("");
      }
    },
  });

  const result = mutation.data;
  const sent = result?.status === "sent";
  const unavailable = result?.status === "unavailable";

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (mutation.isPending) return;
    const parsed = ContactInputSchema.safeParse({ name, email, topic, message, website });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? "Please check the form and try again.");
      return;
    }
    setFieldError(null);
    mutation.mutate();
  }

  return (
    <PublicPageLayout
      breadcrumbs={[{ label: "Discover", to: "/" }, { label: "Contact" }]}
      eyebrow="Support & Onboarding"
      title="Contact LabSync"
      description="Reach out regarding institutional equipment onboarding, researcher access questions, or governance inquiries."
      narrow
    >
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="panel p-6 sm:p-8">
          {sent ? (
            <div className="space-y-4 py-6 text-center" role="status">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-semibold text-foreground">Message sent</h2>
              <p className="mx-auto max-w-md text-sm text-muted-foreground">
                Thank you, {name}. Your message was handed to our mail service. Replies go to{" "}
                {email}.
              </p>
              <Button type="button" variant="outline" onClick={() => mutation.reset()}>
                Send another message
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <h2 className="text-base font-semibold text-foreground">Send an inquiry</h2>

              {unavailable && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p>
                    <strong>Your message was not sent.</strong> The contact form is not connected to
                    a mail service on this deployment. Please email{" "}
                    <a className="font-medium underline" href={FOUNDER_MAILTO}>
                      {FOUNDER.email}
                    </a>{" "}
                    directly.
                  </p>
                </div>
              )}

              {mutation.isError && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p>
                    {mutation.error instanceof Error && mutation.error.message
                      ? mutation.error.message
                      : "Your message could not be sent. Please try again."}
                  </p>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="contact-name">Your name</Label>
                  <Input
                    id="contact-name"
                    required
                    autoComplete="name"
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="contact-email">Email</Label>
                  <Input
                    id="contact-email"
                    type="email"
                    required
                    autoComplete="email"
                    maxLength={200}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@institution.edu"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contact-topic">Topic</Label>
                <Select value={topic} onValueChange={(v) => setTopic(v as Topic)}>
                  <SelectTrigger id="contact-topic">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="onboarding">Institution / Facility Onboarding</SelectItem>
                    <SelectItem value="booking">Booking &amp; Access Support</SelectItem>
                    <SelectItem value="privacy">Privacy &amp; Data Rights</SelectItem>
                    <SelectItem value="security">
                      Security &amp; Vulnerability Disclosure
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contact-message">Message</Label>
                <Textarea
                  id="contact-message"
                  required
                  rows={5}
                  maxLength={4000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share details about your facility, instrument catalog, or support request..."
                />
              </div>

              {/* Honeypot: hidden from people and assistive tech, bots tend to fill it. */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                <label>
                  Website
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </label>
              </div>

              {fieldError && (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {fieldError}
                </p>
              )}

              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                {mutation.isPending ? "Sending…" : "Send message"}
              </Button>
            </form>
          )}
        </div>

        <aside className="space-y-4">
          <div className="panel p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Mail className="h-4 w-4 text-primary" aria-hidden="true" />
              Contact the founder
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              {FOUNDER.name}, {FOUNDER.title}, founder of {FOUNDER.brand}.
            </p>
            <FounderLinks showEmailText className="mt-4 flex-col items-stretch [&_a]:w-full" />
          </div>

          <div className="panel bg-secondary/40 p-5 text-xs leading-relaxed text-muted-foreground">
            <div className="flex items-center gap-2 font-semibold text-foreground">
              <Info className="h-4 w-4 text-primary" aria-hidden="true" />
              Security reports
            </div>
            <p className="mt-2">
              To report a vulnerability, choose the Security topic or email the address above with
              details. Please do not include sensitive personal data.
            </p>
          </div>

          <div className="panel p-5 text-xs leading-relaxed text-muted-foreground">
            <div className="flex items-center gap-2 font-semibold text-foreground">
              <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
              Host lab bookings
            </div>
            <p className="mt-2">
              For questions about an approved booking or sample preparation requirements, refer to
              the host institution listed on your booking confirmation.
            </p>
          </div>
        </aside>
      </div>
    </PublicPageLayout>
  );
}
