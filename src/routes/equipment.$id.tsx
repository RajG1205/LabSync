import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  Building2,
  MapPin,
  Cpu,
  Lock,
  CalendarPlus,
  FlaskConical,
  CheckCircle2,
  Info,
} from "lucide-react";
import { toast } from "sonner";
import { friendlyDbError } from "@/lib/db-errors";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { StatusBadge } from "@/components/ds/StatusBadge";
import { EmptyState, ErrorState, PageHeader } from "@/components/ds/PagePrimitives";
import { AvailabilityCalendar } from "@/components/AvailabilityCalendar";
import { useBusySlots, useCatalogItem } from "@/hooks/useCatalog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TIERS, formatINR, rateFor, utilisationPct, type TierId } from "@/lib/labsync";

export const Route = createFileRoute("/equipment/$id")({
  head: () => ({
    meta: [
      { title: "Instrument specifications & availability — LabSync" },
      {
        name: "description",
        content:
          "Inspect verified instrument specifications, capabilities, institutional rates, and live slot availability to request a booking.",
      },
      { property: "og:title", content: "Instrument specifications & booking — LabSync" },
      {
        property: "og:description",
        content: "Verified specifications, live availability, and booking requests on LabSync.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: EquipmentDetail,
});

function EquipmentDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user } = useAuth();

  const [tier, setTier] = useState<TierId>("student");
  const [selected, setSelected] = useState<{ date: Date; hour: number } | null>(null);
  const [hours, setHours] = useState("1");
  const [purpose, setPurpose] = useState("");
  const [sample, setSample] = useState("");
  const [open, setOpen] = useState(false);
  const [busySubmit, setBusySubmit] = useState(false);

  const { data: eq, isLoading, isError, refetch, ratesVisible } = useCatalogItem(id);
  const { data: busy = [] } = useBusySlots(id);

  function openBooking(date: Date, hour: number) {
    if (!user) {
      navigate({ to: "/auth", search: { redirect: `/equipment/${id}` } });
      return;
    }
    setSelected({ date, hour });
    setOpen(true);
  }

  async function submit() {
    if (!user) {
      navigate({ to: "/auth", search: { redirect: `/equipment/${id}` } });
      return;
    }
    if (!selected || purpose.trim().length < 10) {
      toast.error("Please describe your experiment in at least 10 characters.");
      return;
    }
    const durationHours = Number(hours);
    const startsAt = new Date(selected.date);
    startsAt.setHours(selected.hour, 0, 0, 0);
    const endsAt = new Date(startsAt.getTime() + durationHours * 3600_000);

    if (busySubmit) return;
    setBusySubmit(true);
    const { data, error } = await supabase
      .from("bookings")
      .insert({
        equipment_id: id,
        user_id: user.id,
        starts_at: startsAt.toISOString(),
        ends_at: endsAt.toISOString(),
        purpose: purpose.trim().slice(0, 1000),
        sample_details: sample.trim().slice(0, 1000) || null,
        requester_tier: tier,
      })
      .select("booking_code")
      .single();
    setBusySubmit(false);

    if (error) {
      toast.error(friendlyDbError(error));
      qc.invalidateQueries({ queryKey: ["busy-slots", id] });
      return;
    }
    setOpen(false);
    setPurpose("");
    setSample("");
    qc.invalidateQueries({ queryKey: ["busy-slots", id] });
    qc.invalidateQueries({ queryKey: ["my-bookings"] });
    toast.success(`Booking requested — ${data.booking_code}`, {
      description: "Awaiting lab manager approval. Track progress under My Bookings.",
    });
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <AppHeader />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:py-10">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-8 w-56 rounded-md" />
            <Skeleton className="h-44 w-full rounded-xl" />
            <Skeleton className="h-80 w-full rounded-xl" />
          </div>
        ) : isError ? (
          <ErrorState
            title="Could not load instrument record"
            description="Unable to retrieve this instrument's details right now."
            onRetry={() => refetch()}
          />
        ) : !eq ? (
          <EmptyState
            icon={<FlaskConical className="h-5 w-5" aria-hidden="true" />}
            title="Instrument not found"
            description="The instrument ID in this URL does not match any active record in the LabSync registry."
            action={
              <Button asChild>
                <Link to="/">Return to Discover</Link>
              </Button>
            }
          />
        ) : (
          <EquipmentDetailBody
            eq={eq}
            busy={busy}
            ratesVisible={ratesVisible}
            userSignedIn={!!user}
            tier={tier}
            setTier={setTier}
            selected={selected}
            openBooking={openBooking}
            onSignIn={() => navigate({ to: "/auth", search: { redirect: `/equipment/${id}` } })}
          />
        )}
      </main>

      {eq && (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Request instrument time</DialogTitle>
              <DialogDescription>
                {selected
                  ? `${eq.name} · ${format(selected.date, "EEE d MMM yyyy")} starting ${String(selected.hour).padStart(2, "0")}:00`
                  : ""}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="booking-duration">Duration</Label>
                  <Select value={hours} onValueChange={setHours}>
                    <SelectTrigger id="booking-duration">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[1, 2, 3, 4].map((h) => (
                        <SelectItem key={h} value={String(h)}>
                          {h} hour{h > 1 ? "s" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="booking-tier">Billing tier</Label>
                  <Select value={tier} onValueChange={(v) => setTier(v as TierId)}>
                    <SelectTrigger id="booking-tier">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TIERS.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="purpose">Experiment purpose (min. 10 characters)</Label>
                <Textarea
                  id="purpose"
                  maxLength={1000}
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="Describe measurement goals, parameters, and expected outputs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sample">Sample &amp; handling notes (optional)</Label>
                <Textarea
                  id="sample"
                  maxLength={1000}
                  value={sample}
                  onChange={(e) => setSample(e.target.value)}
                  placeholder="Material composition, dimensions, preparation state, or hazards"
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border bg-secondary px-4 py-3 text-sm">
                <span className="text-muted-foreground">Authoritative estimate</span>
                <span className="font-mono text-base font-semibold text-foreground tabular-nums">
                  {formatINR(rateFor(eq, tier) * Number(hours))}
                </span>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="button" onClick={submit} disabled={busySubmit}>
                Submit booking request
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      <AppFooter />
    </div>
  );
}

function EquipmentDetailBody({
  eq,
  busy,
  ratesVisible,
  userSignedIn,
  tier,
  setTier,
  selected,
  openBooking,
  onSignIn,
}: {
  eq: NonNullable<ReturnType<typeof useCatalogItem>["data"]>;
  busy: { starts_at: string; ends_at: string; kind: string }[];
  ratesVisible: boolean;
  userSignedIn: boolean;
  tier: TierId;
  setTier: (t: TierId) => void;
  selected: { date: Date; hour: number } | null;
  openBooking: (d: Date, h: number) => void;
  onSignIn: () => void;
}) {
  const inst = eq.institutions;
  const specEntries = Object.entries(eq.specs ?? {});
  const disabledReason =
    eq.status === "offline"
      ? "This instrument is currently offline for booking."
      : !userSignedIn
        ? "Sign in to select a free slot and submit a booking request."
        : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: "Discover", to: "/" }, { label: eq.category }, { label: eq.name }]}
        eyebrow={`${eq.manufacturer}${eq.model ? ` · ${eq.model}` : ""}`}
        title={eq.name}
        description={eq.description}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="font-mono text-xs">
              {eq.category}
            </Badge>
            <StatusBadge kind="equipment" value={eq.status} />
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <div className="panel flex flex-wrap gap-6 px-6 py-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
              <span className="font-medium text-foreground">
                {inst?.name ?? "Registered facility"}
              </span>
            </span>
            {inst && (
              <span className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                {inst.city}, {inst.state}
              </span>
            )}
            {ratesVisible && (
              <span className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-primary" aria-hidden="true" />
                <span className="tabular-nums">{utilisationPct(eq.total_hours_used)}%</span>{" "}
                reference utilisation
              </span>
            )}
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="panel p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  Verified registry specifications
                </h2>
                <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  Database record
                </span>
              </div>
              <dl className="mt-4 divide-y divide-border text-sm">
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-muted-foreground">Manufacturer</dt>
                  <dd className="font-medium text-foreground">{eq.manufacturer}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-muted-foreground">Model</dt>
                  <dd className="font-mono text-foreground">
                    {eq.model ?? <span className="text-muted-foreground">Not specified</span>}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-muted-foreground">Resolution</dt>
                  <dd className="font-mono text-foreground">
                    {eq.resolution ?? <span className="text-muted-foreground">Not specified</span>}
                  </dd>
                </div>
                {specEntries.length > 0 ? (
                  specEntries.map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4 py-2.5">
                      <dt className="capitalize text-muted-foreground">{k.replace(/_/g, " ")}</dt>
                      <dd className="text-right font-mono text-foreground">{String(v)}</dd>
                    </div>
                  ))
                ) : (
                  <div className="flex items-center gap-2 py-2.5 text-xs text-muted-foreground">
                    <Info className="h-3.5 w-3.5" aria-hidden="true" />
                    No additional technical parameters published by host facility.
                  </div>
                )}
              </dl>
            </div>

            <div className="panel p-6">
              <h2 className="text-sm font-semibold text-foreground">Supported capabilities</h2>
              {eq.capabilities.length > 0 ? (
                <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
                  {eq.capabilities.map((c) => (
                    <li key={c} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span className="text-foreground/90">{c}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-xs text-muted-foreground">
                  No capability tags listed in the registry.
                </p>
              )}
            </div>
          </div>

          <AvailabilityCalendar
            busy={busy}
            onSelect={openBooking}
            selected={selected}
            {...(disabledReason !== undefined ? { disabledReason } : {})}
          />
        </div>

        <aside className="space-y-6">
          <div className="panel p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">Hourly rate schedule</h2>
              <CalendarPlus className="h-4 w-4 text-primary" aria-hidden="true" />
            </div>

            {ratesVisible ? (
              <>
                <div className="mt-4 space-y-2">
                  {TIERS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTier(t.id)}
                      className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${
                        tier === t.id
                          ? "border-primary bg-accent text-foreground"
                          : "border-border bg-background hover:bg-secondary"
                      }`}
                    >
                      <span className="font-medium">{t.label}</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatINR(rateFor(eq, t.id))}
                        <span className="text-[11px] font-normal text-muted-foreground">/hr</span>
                      </span>
                    </button>
                  ))}
                </div>
                <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                  Click any open hour on the live availability board to open a booking request.
                  Final billing is computed server-side from the active rate card.
                </p>
              </>
            ) : (
              <div className="mt-4 rounded-lg border border-border bg-secondary/60 p-4">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Lock className="h-4 w-4 text-primary" aria-hidden="true" />
                  Authenticated pricing
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  Institutional hourly rates (Student, Research Scholar, Startup, Industry) and
                  booking requests require a signed-in researcher account.
                </p>
                <Button type="button" size="sm" className="mt-4 w-full" onClick={onSignIn}>
                  Sign in to view rates &amp; book
                </Button>
              </div>
            )}
          </div>

          <div className="panel p-6">
            <h2 className="text-sm font-semibold text-foreground">Reservation workflow</h2>
            <ol className="mt-4 space-y-3 text-sm text-muted-foreground">
              {[
                "Select an open time slot on the availability board",
                "Specify experiment objectives and sample details",
                "Facility lab manager reviews and approves the request",
                "Track sample intake through report readiness",
              ].map((step, i) => (
                <li key={step} className="flex gap-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-[11px] font-semibold text-primary">
                    {i + 1}
                  </span>
                  <span className="text-xs leading-relaxed text-foreground/85">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}
