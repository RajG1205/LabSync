import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  CalendarCheck,
  FlaskConical,
  Sparkles,
  ShieldCheck,
  Clock,
  CheckCircle2,
  CreditCard,
  ArrowRight,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRole";
import { StatusBadge } from "@/components/ds/StatusBadge";
import { EmptyState, ErrorState, PageHeader, StatCard } from "@/components/ds/PagePrimitives";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatINR } from "@/lib/labsync";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "My Dashboard — LabSync" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content: "LabSync researcher dashboard: upcoming reservations, approvals, and spend.",
      },
    ],
  }),
  component: UserDashboard,
});

type BookingRow = {
  id: string;
  booking_code: string;
  equipment_id: string;
  starts_at: string;
  ends_at: string;
  status: string;
  sample_status: string;
  price: number;
  equipment: {
    id: string;
    name: string;
    category: string;
    institutions: { name: string } | null;
  } | null;
};

function UserDashboard() {
  const { user } = useAuth();
  const { isManager } = useRoles();

  const displayName =
    (user?.user_metadata?.["full_name"] as string | undefined) ||
    user?.email?.split("@")[0] ||
    "Researcher";

  const {
    data: bookings = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["my-bookings", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<BookingRow[]> => {
      const { data, error } = await supabase
        .from("bookings")
        .select(
          "id, booking_code, equipment_id, starts_at, ends_at, status, sample_status, price, equipment(id, name, category, institutions(name))",
        )
        .eq("user_id", user!.id)
        .order("starts_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as BookingRow[];
    },
  });

  const now = Date.now();
  const upcoming = bookings
    .filter(
      (b) =>
        new Date(b.starts_at).getTime() >= now &&
        b.status !== "rejected" &&
        b.status !== "cancelled",
    )
    .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());

  const pendingCount = bookings.filter((b) => b.status === "pending").length;
  const completedCount = bookings.filter((b) => b.status === "completed").length;
  const approvedSpend = bookings
    .filter((b) => b.status === "approved" || b.status === "completed")
    .reduce((sum, b) => sum + Number(b.price), 0);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader
        eyebrow="Researcher Workspace"
        title={`Welcome back, ${displayName}`}
        description={`Account: ${user?.email ?? ""} — monitor upcoming instrument reservations, approval status, and sample progress.`}
        actions={
          <Button asChild>
            <Link to="/">
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
              Browse Equipment
            </Link>
          </Button>
        }
      />

      {isManager && (
        <div className="panel flex flex-wrap items-center justify-between gap-4 border-primary/25 bg-accent/50 p-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Facility management permissions active
              </p>
              <p className="text-xs text-muted-foreground">
                Review pending booking requests, update instrument availability, and manage
                maintenance windows in the Admin Console.
              </p>
            </div>
          </div>
          <Button asChild size="sm">
            <Link to="/admin">
              Open Admin Console
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Upcoming sessions"
          value={upcoming.length}
          hint="Pending or approved future slots"
          icon={<CalendarCheck className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Awaiting approval"
          value={pendingCount}
          hint="Pending facility manager review"
          icon={<Clock className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Completed"
          value={completedCount}
          hint="Sessions with completed runs"
          icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Approved spend"
          value={formatINR(approvedSpend)}
          hint="Sum of approved & completed bookings"
          icon={<CreditCard className="h-4 w-4" aria-hidden="true" />}
        />
      </div>

      {isError ? (
        <ErrorState
          title="Could not load your bookings"
          description="Unable to retrieve your reservation history right now."
          onRetry={() => refetch()}
        />
      ) : (
        <section className="panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-foreground">Upcoming reservations</h2>
            </div>
            <Link
              to="/bookings"
              className="text-xs font-medium text-primary hover:underline underline-offset-4"
            >
              View all ({bookings.length})
            </Link>
          </div>

          {isLoading ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-16 w-full rounded-lg" />
            </div>
          ) : upcoming.length === 0 ? (
            <EmptyState
              className="border-0 shadow-none"
              icon={<CalendarCheck className="h-5 w-5" aria-hidden="true" />}
              title="No upcoming reservations"
              description="You have no scheduled future instrument sessions. Explore the catalog to reserve an available time slot."
              action={
                <Button asChild size="sm">
                  <Link to="/">Discover instruments</Link>
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-border">
              {upcoming.slice(0, 6).map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-secondary/40"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-medium text-muted-foreground">
                        {b.booking_code}
                      </span>
                      <StatusBadge kind="booking" value={b.status} />
                      <StatusBadge kind="sample" value={b.sample_status} />
                    </div>
                    <Link
                      to="/equipment/$id"
                      params={{ id: b.equipment?.id ?? b.equipment_id }}
                      className="block text-sm font-semibold text-foreground hover:text-primary"
                    >
                      {b.equipment?.name ?? "Instrument"}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {b.equipment?.institutions?.name ?? "Partner institution"}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-sm font-medium text-foreground tabular-nums">
                      {format(new Date(b.starts_at), "EEE d MMM, HH:mm")} –{" "}
                      {format(new Date(b.ends_at), "HH:mm")}
                    </p>
                    <p className="font-mono text-xs text-muted-foreground tabular-nums">
                      {formatINR(b.price)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          to="/"
          className="panel flex items-center gap-3.5 p-5 transition-all hover:border-primary/40 hover:shadow-[var(--shadow-lift)]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
            <FlaskConical className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">Discover instruments</p>
            <p className="text-xs text-muted-foreground">Filter by capability, city &amp; spec</p>
          </div>
        </Link>

        <Link
          to="/recommend"
          className="panel flex items-center gap-3.5 p-5 transition-all hover:border-primary/40 hover:shadow-[var(--shadow-lift)]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">AI Experiment Assistant</p>
            <p className="text-xs text-muted-foreground">Match experiment goals to tools</p>
          </div>
        </Link>

        <Link
          to="/bookings"
          className="panel flex items-center gap-3.5 p-5 transition-all hover:border-primary/40 hover:shadow-[var(--shadow-lift)]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
            <CalendarCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">Manage bookings</p>
            <p className="text-xs text-muted-foreground">Track sample intake &amp; cancel slots</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
