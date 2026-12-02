import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { CalendarCheck, Search, Ban, FlaskConical } from "lucide-react";
import { toast } from "sonner";
import { friendlyDbError } from "@/lib/db-errors";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { StatusBadge } from "@/components/ds/StatusBadge";
import { EmptyState, ErrorState, PageHeader } from "@/components/ds/PagePrimitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { formatINR } from "@/lib/labsync";

export const Route = createFileRoute("/_authenticated/bookings")({
  head: () => ({
    meta: [
      { title: "My Bookings — LabSync" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content:
          "Track your instrument reservations, approvals, sample progress, and cancellations.",
      },
    ],
  }),
  component: Bookings,
});

type BookingRow = {
  id: string;
  booking_code: string;
  equipment_id: string;
  starts_at: string;
  ends_at: string;
  status: string;
  sample_status: string;
  purpose: string;
  sample_details: string | null;
  requester_tier: string;
  price: number;
  equipment: {
    id: string;
    name: string;
    category: string;
    institutions: { name: string } | null;
  } | null;
};

const SAMPLE_STEPS = [
  { key: "submitted", label: "Submitted" },
  { key: "received", label: "Received" },
  { key: "in_progress", label: "In progress" },
  { key: "analysis", label: "Analysis" },
  { key: "report_ready", label: "Report ready" },
] as const;

function Bookings() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [cancelTarget, setCancelTarget] = useState<BookingRow | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const {
    data = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["my-bookings", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<BookingRow[]> => {
      const { data, error } = await supabase
        .from("bookings")
        .select("*, equipment(id, name, category, institutions(name))")
        .eq("user_id", user!.id)
        .order("starts_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as BookingRow[];
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.filter((b) => {
      if (statusFilter === "pending" && b.status !== "pending") return false;
      if (statusFilter === "approved" && b.status !== "approved") return false;
      if (statusFilter === "completed" && b.status !== "completed") return false;
      if (statusFilter === "closed" && b.status !== "cancelled" && b.status !== "rejected") {
        return false;
      }
      if (!q) return true;
      const hay = [
        b.booking_code,
        b.equipment?.name ?? "",
        b.equipment?.category ?? "",
        b.equipment?.institutions?.name ?? "",
        b.purpose,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [data, statusFilter, search]);

  async function confirmCancel() {
    if (!cancelTarget || cancelling) return;
    setCancelling(true);
    const { error } = await supabase
      .from("bookings")
      .update({ status: "cancelled" })
      .eq("id", cancelTarget.id);
    setCancelling(false);

    if (error) {
      toast.error(friendlyDbError(error));
      return;
    }
    toast.success(`Booking ${cancelTarget.booking_code} cancelled`);
    qc.invalidateQueries({ queryKey: ["my-bookings"] });
    qc.invalidateQueries({ queryKey: ["busy-slots", cancelTarget.equipment_id] });
    setCancelTarget(null);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader
        eyebrow="Reservations"
        title="My Bookings"
        description="Track booking requests, facility approvals, sample processing stages, and manage cancellations."
        actions={
          <Button asChild>
            <Link to="/">
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
              New Reservation
            </Link>
          </Button>
        }
      />

      <div className="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={statusFilter} onValueChange={setStatusFilter}>
          <TabsList className="flex-wrap">
            <TabsTrigger value="all">All ({data.length})</TabsTrigger>
            <TabsTrigger value="pending">
              Pending ({data.filter((b) => b.status === "pending").length})
            </TabsTrigger>
            <TabsTrigger value="approved">
              Approved ({data.filter((b) => b.status === "approved").length})
            </TabsTrigger>
            <TabsTrigger value="completed">
              Completed ({data.filter((b) => b.status === "completed").length})
            </TabsTrigger>
            <TabsTrigger value="closed">
              Closed (
              {data.filter((b) => b.status === "cancelled" || b.status === "rejected").length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search booking ID or tool..."
            aria-label="Search bookings"
            className="h-9 bg-background pl-8 text-xs"
          />
        </div>
      </div>

      {isError && (
        <ErrorState
          title="Could not load bookings"
          description="Unable to fetch your reservation list right now."
          onRetry={() => refetch()}
        />
      )}

      {!isError && isLoading && (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-xl" />
          ))}
        </div>
      )}

      {!isError && !isLoading && filtered.length === 0 && (
        <EmptyState
          icon={<CalendarCheck className="h-5 w-5" aria-hidden="true" />}
          title={data.length === 0 ? "No bookings yet" : "No bookings match this filter"}
          description={
            data.length === 0
              ? "Find an instrument in the directory and select an open slot to request your first session."
              : "Try switching status tabs or clearing your search text."
          }
          action={
            data.length === 0 ? (
              <Button asChild>
                <Link to="/">Browse instruments</Link>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setStatusFilter("all");
                  setSearch("");
                }}
              >
                Reset filters
              </Button>
            )
          }
        />
      )}

      <div className="space-y-4">
        {filtered.map((b) => {
          const canCancel = b.status === "pending" || b.status === "approved";
          const stepIndex = SAMPLE_STEPS.findIndex((s) => s.key === b.sample_status);
          const trackActive = b.status === "approved" || b.status === "completed";

          return (
            <article key={b.id} className="panel p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-secondary px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                      {b.booking_code}
                    </span>
                    <StatusBadge kind="booking" value={b.status} />
                    <span className="rounded border border-border px-2 py-0.5 text-[11px] capitalize text-muted-foreground">
                      {b.requester_tier} tier
                    </span>
                  </div>

                  <h2 className="text-base font-semibold text-foreground">
                    <Link
                      to="/equipment/$id"
                      params={{ id: b.equipment?.id ?? b.equipment_id }}
                      className="hover:text-primary transition-colors"
                    >
                      {b.equipment?.name ?? "Instrument"}
                    </Link>
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {b.equipment?.institutions?.name ?? "Partner facility"} ·{" "}
                    {b.equipment?.category ?? "Instrument"}
                  </p>
                </div>

                <div className="flex flex-row items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <div className="sm:text-right">
                    <p className="text-sm font-medium text-foreground tabular-nums">
                      {format(new Date(b.starts_at), "EEE d MMM yyyy, HH:mm")} –{" "}
                      {format(new Date(b.ends_at), "HH:mm")}
                    </p>
                    <p className="font-mono text-sm font-semibold text-foreground tabular-nums">
                      {formatINR(b.price)}
                    </p>
                  </div>

                  {canCancel && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setCancelTarget(b)}
                      className="text-destructive hover:border-destructive/40 hover:bg-destructive/5 hover:text-destructive"
                    >
                      <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                      Cancel booking
                    </Button>
                  )}
                </div>
              </div>

              <div className="mt-4 space-y-1.5 rounded-lg border border-border/70 bg-background/60 p-3.5 text-xs">
                <p className="text-foreground">
                  <span className="font-semibold">Purpose:</span> {b.purpose}
                </p>
                {b.sample_details && (
                  <p className="text-muted-foreground">
                    <span className="font-semibold text-foreground/80">Sample notes:</span>{" "}
                    {b.sample_details}
                  </p>
                )}
              </div>

              <div className="mt-4 border-t border-border pt-4">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Sample lifecycle
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {SAMPLE_STEPS.map((step, i) => {
                    const reached = trackActive && stepIndex >= i;
                    return (
                      <span
                        key={step.key}
                        className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                          reached
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-secondary/60 text-muted-foreground"
                        }`}
                      >
                        <span className="font-mono text-[10px] opacity-80">{i + 1}.</span>
                        {step.label}
                      </span>
                    );
                  })}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <AlertDialog open={!!cancelTarget} onOpenChange={(open) => !open && setCancelTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel booking {cancelTarget?.booking_code}?</AlertDialogTitle>
            <AlertDialogDescription>
              This will release the reserved time slot for{" "}
              <strong>{cancelTarget?.equipment?.name}</strong> so other researchers can book it.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelling}>Keep booking</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmCancel}
              disabled={cancelling}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {cancelling ? "Cancelling..." : "Confirm cancellation"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
