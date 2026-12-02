import { useMemo, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  Check,
  X,
  Wrench,
  ShieldAlert,
  Search,
  ClipboardCheck,
  Cpu,
  IndianRupee,
  Plus,
  Trash2,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import { friendlyDbError } from "@/lib/db-errors";
import { supabase } from "@/integrations/supabase/client";
import { useRoles } from "@/hooks/useRole";
import { StatusBadge } from "@/components/ds/StatusBadge";
import { EmptyState, ErrorState, PageHeader, StatCard } from "@/components/ds/PagePrimitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { formatINR, utilisationPct, type EquipmentWithInstitution } from "@/lib/labsync";

export const Route = createFileRoute("/_authenticated/facility")({
  head: () => ({
    meta: [
      { title: "Facility Portal — LabSync" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content:
          "Faculty, institute, and company portal to provide instruments, approve bookings, and schedule maintenance.",
      },
    ],
  }),
  component: FacilityPortal,
});

type FacilityBookingRow = {
  id: string;
  booking_code: string;
  equipment_id: string;
  starts_at: string;
  ends_at: string;
  status: string;
  sample_status: string;
  purpose: string;
  requester_tier: string;
  price: number;
  equipment: { name: string } | null;
};

type MaintenanceRow = {
  id: string;
  equipment_id: string;
  starts_at: string;
  ends_at: string;
  note: string | null;
  equipment: { name: string } | null;
};

const SAMPLE_STAGES = ["submitted", "received", "in_progress", "analysis", "report_ready"] as const;

function FacilityPortal() {
  const qc = useQueryClient();
  const { isFaculty, loading: rolesLoading } = useRoles();

  const [bookingSearch, setBookingSearch] = useState("");
  const [bookingStatusFilter, setBookingStatusFilter] = useState("all");
  const [equipmentSearch, setEquipmentSearch] = useState("");
  const [rejectTarget, setRejectTarget] = useState<FacilityBookingRow | null>(null);
  const [editEq, setEditEq] = useState<EquipmentWithInstitution | null>(null);
  const [addEqOpen, setAddEqOpen] = useState(false);
  const [newEqName, setNewEqName] = useState("");
  const [newEqCategory, setNewEqCategory] = useState("SEM");
  const [newEqManufacturer, setNewEqManufacturer] = useState("");
  const [newEqInstitutionId, setNewEqInstitutionId] = useState("");
  const [newEqRateStudent, setNewEqRateStudent] = useState("250");
  const [newEqRateResearcher, setNewEqRateResearcher] = useState("500");
  const [newEqRateStartup, setNewEqRateStartup] = useState("1500");
  const [newEqRateIndustry, setNewEqRateIndustry] = useState("2500");
  const [eqStatus, setEqStatus] = useState<"available" | "maintenance" | "offline">("available");
  const [rateStudent, setRateStudent] = useState("");
  const [rateResearcher, setRateResearcher] = useState("");
  const [rateStartup, setRateStartup] = useState("");
  const [rateIndustry, setRateIndustry] = useState("");
  const [maintModalOpen, setMaintModalOpen] = useState(false);
  const [maintEquipmentId, setMaintEquipmentId] = useState("");
  const [maintStart, setMaintStart] = useState("");
  const [maintEnd, setMaintEnd] = useState("");
  const [maintNote, setMaintNote] = useState("");
  const [busyAction, setBusyAction] = useState(false);

  const {
    data: requests = [],
    isLoading: bookingsLoading,
    isError: bookingsError,
    refetch: refetchBookings,
  } = useQuery({
    queryKey: ["all-bookings"],
    enabled: isFaculty,
    queryFn: async (): Promise<FacilityBookingRow[]> => {
      const { data, error } = await supabase
        .from("bookings")
        .select(
          "id, booking_code, equipment_id, starts_at, ends_at, status, sample_status, purpose, requester_tier, price, equipment(name)",
        )
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as unknown as FacilityBookingRow[];
    },
  });

  const { data: equipment = [], isLoading: eqLoading } = useQuery({
    queryKey: ["equipment", "facility"],
    enabled: isFaculty,
    queryFn: async (): Promise<EquipmentWithInstitution[]> => {
      const { data, error } = await supabase
        .from("equipment")
        .select("*, institutions(*)")
        .order("name");
      if (error) throw error;
      return (data ?? []) as unknown as EquipmentWithInstitution[];
    },
  });

  const { data: maintenance = [] } = useQuery({
    queryKey: ["maintenance-windows"],
    enabled: isFaculty,
    queryFn: async (): Promise<MaintenanceRow[]> => {
      const { data, error } = await supabase
        .from("maintenance_windows")
        .select("id, equipment_id, starts_at, ends_at, note, equipment(name)")
        .order("starts_at", { ascending: true })
        .limit(30);
      if (error) throw error;
      return (data ?? []) as unknown as MaintenanceRow[];
    },
  });

  const { data: institutions = [] } = useQuery({
    queryKey: ["institutions", "faculty"],
    enabled: isFaculty,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("institutions")
        .select("id, name, short_name")
        .order("name");
      if (error) throw error;
      return data ?? [];
    },
  });

  const filteredRequests = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return requests.filter((r) => {
      if (bookingStatusFilter !== "all" && r.status !== bookingStatusFilter) return false;
      if (!q) return true;
      return (
        r.booking_code.toLowerCase().includes(q) ||
        (r.equipment?.name ?? "").toLowerCase().includes(q) ||
        r.purpose.toLowerCase().includes(q)
      );
    });
  }, [requests, bookingSearch, bookingStatusFilter]);

  const filteredEquipment = useMemo(() => {
    const q = equipmentSearch.trim().toLowerCase();
    if (!q) return equipment;
    return equipment.filter((e) =>
      [e.name, e.category, e.manufacturer, e.institutions?.name ?? "", e.institutions?.city ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [equipment, equipmentSearch]);

  async function decide(id: string, status: "approved" | "rejected" | "completed") {
    setBusyAction(true);
    const { error } = await supabase.from("bookings").update({ status }).eq("id", id);
    setBusyAction(false);
    if (error) {
      toast.error(friendlyDbError(error));
      return;
    }
    qc.invalidateQueries({ queryKey: ["all-bookings"] });
    qc.invalidateQueries({ queryKey: ["my-bookings"] });
    toast.success(`Request marked ${status}`);
    setRejectTarget(null);
  }

  async function updateSampleStage(id: string, sampleStatus: string) {
    const { error } = await supabase
      .from("bookings")
      .update({ sample_status: sampleStatus as (typeof SAMPLE_STAGES)[number] })
      .eq("id", id);
    if (error) {
      toast.error(friendlyDbError(error));
      return;
    }
    qc.invalidateQueries({ queryKey: ["all-bookings"] });
    qc.invalidateQueries({ queryKey: ["my-bookings"] });
    toast.success(`Sample status updated to ${sampleStatus.replace(/_/g, " ")}`);
  }

  function openEditEquipment(e: EquipmentWithInstitution) {
    setEditEq(e);
    setEqStatus(e.status);
    setRateStudent(String(e.rate_student));
    setRateResearcher(String(e.rate_researcher));
    setRateStartup(String(e.rate_startup));
    setRateIndustry(String(e.rate_industry));
  }

  async function saveEquipment(ev: FormEvent) {
    ev.preventDefault();
    if (!editEq) return;
    const rates = [rateStudent, rateResearcher, rateStartup, rateIndustry].map(Number);
    if (rates.some((r) => !Number.isFinite(r) || r < 0)) {
      toast.error("Hourly rates must be zero or positive numbers.");
      return;
    }
    setBusyAction(true);
    const { error } = await supabase
      .from("equipment")
      .update({
        status: eqStatus,
        rate_student: Number(rateStudent) || 0,
        rate_researcher: Number(rateResearcher) || 0,
        rate_startup: Number(rateStartup) || 0,
        rate_industry: Number(rateIndustry) || 0,
      })
      .eq("id", editEq.id);
    setBusyAction(false);
    if (error) {
      toast.error(friendlyDbError(error));
      return;
    }
    qc.invalidateQueries({ queryKey: ["equipment"] });
    toast.success(`Updated ${editEq.name}`);
    setEditEq(null);
  }

  async function addEquipment(ev: FormEvent) {
    ev.preventDefault();
    if (!newEqName.trim() || !newEqManufacturer.trim() || !newEqInstitutionId) {
      toast.error("Please enter instrument name, manufacturer, and institution.");
      return;
    }
    const rates = [newEqRateStudent, newEqRateResearcher, newEqRateStartup, newEqRateIndustry].map(
      Number,
    );
    if (rates.some((r) => !Number.isFinite(r) || r < 0)) {
      toast.error("Hourly rates must be zero or positive numbers.");
      return;
    }
    setBusyAction(true);
    const { error } = await supabase.from("equipment").insert({
      name: newEqName.trim(),
      category: newEqCategory,
      manufacturer: newEqManufacturer.trim(),
      institution_id: newEqInstitutionId,
      rate_student: Number(newEqRateStudent) || 0,
      rate_researcher: Number(newEqRateResearcher) || 0,
      rate_startup: Number(newEqRateStartup) || 0,
      rate_industry: Number(newEqRateIndustry) || 0,
      status: "available",
    });
    setBusyAction(false);
    if (error) {
      toast.error(friendlyDbError(error));
      return;
    }
    qc.invalidateQueries({ queryKey: ["equipment"] });
    toast.success(`Added ${newEqName.trim()}`);
    setAddEqOpen(false);
    setNewEqName("");
    setNewEqManufacturer("");
  }

  async function addMaintenance(ev: FormEvent) {
    ev.preventDefault();
    if (!maintEquipmentId || !maintStart || !maintEnd) {
      toast.error("Please select an instrument, start time, and end time.");
      return;
    }
    if (new Date(maintEnd).getTime() <= new Date(maintStart).getTime()) {
      toast.error("End time must be after start time.");
      return;
    }
    setBusyAction(true);
    const { error } = await supabase.from("maintenance_windows").insert({
      equipment_id: maintEquipmentId,
      starts_at: new Date(maintStart).toISOString(),
      ends_at: new Date(maintEnd).toISOString(),
      note: maintNote.trim() || null,
    });
    setBusyAction(false);
    if (error) {
      toast.error(friendlyDbError(error));
      return;
    }
    qc.invalidateQueries({ queryKey: ["maintenance-windows"] });
    qc.invalidateQueries({ queryKey: ["busy-slots", maintEquipmentId] });
    toast.success("Maintenance window scheduled");
    setMaintModalOpen(false);
    setMaintNote("");
  }

  async function deleteMaintenance(id: string) {
    const { error } = await supabase.from("maintenance_windows").delete().eq("id", id);
    if (error) {
      toast.error(friendlyDbError(error));
      return;
    }
    qc.invalidateQueries({ queryKey: ["maintenance-windows"] });
    toast.success("Maintenance window removed");
  }

  if (rolesLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <Skeleton className="h-14 w-72 rounded-lg" />
        <div className="grid gap-4 sm:grid-cols-4">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
        <Skeleton className="h-80 rounded-xl" />
      </div>
    );
  }

  if (!isFaculty) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20">
        <EmptyState
          icon={<ShieldAlert className="h-5 w-5 text-warning" aria-hidden="true" />}
          title="Faculty / Institute access required"
          description="Only verified faculty, institute, or company lab managers can provide instruments, approve bookings, and schedule maintenance."
          action={
            <Button asChild>
              <Link to="/dashboard">Return to Dashboard</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const pendingCount = requests.filter((r) => r.status === "pending").length;
  const nonAvailableCount = equipment.filter((e) => e.status !== "available").length;
  const revenue = requests
    .filter((r) => r.status === "approved" || r.status === "completed")
    .reduce((sum, r) => sum + Number(r.price), 0);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader
        eyebrow="Faculty, Institute & Company Portal"
        title="Facility Operations"
        description="Provide and manage your lab instruments, approve or reject booking requests, and schedule maintenance windows."
        actions={
          <Badge variant="outline" className="border-primary/30 bg-accent text-primary">
            Faculty / Institute / Company
          </Badge>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Pending approvals"
          value={pendingCount}
          hint="Requests awaiting decision"
          icon={<ClipboardCheck className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Instruments"
          value={equipment.length}
          hint="Registered facility tools"
          icon={<Cpu className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Maintenance / Offline"
          value={nonAvailableCount}
          hint="Not accepting open bookings"
          icon={<Wrench className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Approved revenue"
          value={formatINR(revenue)}
          hint="Approved & completed sessions"
          icon={<IndianRupee className="h-4 w-4" aria-hidden="true" />}
        />
      </div>

      <Tabs defaultValue="bookings" className="space-y-4">
        <TabsList>
          <TabsTrigger value="bookings">Booking Requests ({requests.length})</TabsTrigger>
          <TabsTrigger value="equipment">Equipment Registry ({equipment.length})</TabsTrigger>
          <TabsTrigger value="maintenance">Maintenance ({maintenance.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="bookings" className="space-y-4">
          <div className="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={bookingSearch}
                onChange={(e) => setBookingSearch(e.target.value)}
                placeholder="Filter by booking code, instrument, purpose..."
                aria-label="Search booking requests"
                className="h-9 bg-background pl-8 text-xs"
              />
            </div>

            <Select value={bookingStatusFilter} onValueChange={setBookingStatusFilter}>
              <SelectTrigger
                className="h-9 w-[170px] bg-background text-xs"
                aria-label="Filter booking status"
              >
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {bookingsError ? (
            <ErrorState title="Could not load booking requests" onRetry={() => refetchBookings()} />
          ) : bookingsLoading ? (
            <Skeleton className="h-64 rounded-xl" />
          ) : filteredRequests.length === 0 ? (
            <EmptyState
              icon={<ClipboardCheck className="h-5 w-5" aria-hidden="true" />}
              title="No matching booking requests"
              description="No booking records match the current search or status filter."
            />
          ) : (
            <div className="panel divide-y divide-border overflow-hidden">
              {filteredRequests.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-secondary px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                        {r.booking_code}
                      </span>
                      <StatusBadge kind="booking" value={r.status} />
                      <StatusBadge kind="sample" value={r.sample_status} />
                    </div>
                    <p className="text-sm font-semibold text-foreground">
                      {r.equipment?.name ?? "Instrument"}
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {format(new Date(r.starts_at), "EEE d MMM, HH:mm")} –{" "}
                      {format(new Date(r.ends_at), "HH:mm")} · {formatINR(r.price)} ·{" "}
                      <span className="capitalize">{r.requester_tier}</span> tier
                    </p>
                    <p className="line-clamp-2 max-w-2xl text-xs text-muted-foreground">
                      {r.purpose}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {r.status === "pending" && (
                      <>
                        <Button
                          size="sm"
                          disabled={busyAction}
                          onClick={() => decide(r.id, "approved")}
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyAction}
                          onClick={() => setRejectTarget(r)}
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Reject
                        </Button>
                      </>
                    )}

                    {r.status === "approved" && (
                      <>
                        <Select
                          value={r.sample_status}
                          onValueChange={(val) => updateSampleStage(r.id, val)}
                        >
                          <SelectTrigger
                            className="h-8 w-[150px] bg-background text-xs"
                            aria-label={`Sample stage for ${r.booking_code}`}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {SAMPLE_STAGES.map((stage) => (
                              <SelectItem key={stage} value={stage} className="text-xs capitalize">
                                {stage.replace(/_/g, " ")}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyAction}
                          onClick={() => decide(r.id, "completed")}
                        >
                          Mark completed
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="equipment" className="space-y-4">
          <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="relative w-full max-w-sm">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={equipmentSearch}
                onChange={(e) => setEquipmentSearch(e.target.value)}
                placeholder="Search instruments, institutions, cities..."
                aria-label="Search equipment registry"
                className="h-9 bg-background pl-8 text-xs"
              />
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setNewEqInstitutionId(institutions[0]?.id ?? "");
                setAddEqOpen(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add instrument
            </Button>
          </div>

          <div className="panel overflow-hidden">
            {eqLoading ? (
              <Skeleton className="m-5 h-60 rounded-lg" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-secondary/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Instrument</th>
                      <th className="px-4 py-3">Institution</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Utilisation</th>
                      <th className="px-4 py-3">Rates (Stu / Ind)</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredEquipment.map((e) => {
                      const pct = utilisationPct(e.total_hours_used);
                      return (
                        <tr key={e.id} className="hover:bg-secondary/30">
                          <td className="px-4 py-3">
                            <p className="font-medium text-foreground">{e.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {e.category} · {e.manufacturer}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">
                            {e.institutions?.short_name ?? e.institutions?.name} ·{" "}
                            {e.institutions?.city}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge kind="equipment" value={e.status} />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <Progress value={pct} className="h-1.5 w-20" />
                              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                                {pct}%
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-foreground tabular-nums">
                            {formatINR(e.rate_student)} / {formatINR(e.rate_industry)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => openEditEquipment(e)}
                            >
                              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                              Manage
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="maintenance" className="space-y-4">
          <div className="flex justify-end">
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setMaintEquipmentId(equipment[0]?.id ?? "");
                setMaintModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Schedule maintenance window
            </Button>
          </div>

          {maintenance.length === 0 ? (
            <EmptyState
              icon={<Wrench className="h-5 w-5" aria-hidden="true" />}
              title="No maintenance windows scheduled"
              description="Schedule planned calibration or downtime windows to automatically block overlapping booking requests."
            />
          ) : (
            <div className="panel divide-y divide-border overflow-hidden">
              {maintenance.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {m.equipment?.name ?? "Instrument"}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                      {format(new Date(m.starts_at), "d MMM yyyy HH:mm")} –{" "}
                      {format(new Date(m.ends_at), "d MMM yyyy HH:mm")}
                      {m.note ? ` · ${m.note}` : ""}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => deleteMaintenance(m.id)}
                    aria-label={`Remove maintenance window for ${m.equipment?.name ?? "instrument"}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <AlertDialog open={!!rejectTarget} onOpenChange={(o) => !o && setRejectTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject booking {rejectTarget?.booking_code}?</AlertDialogTitle>
            <AlertDialogDescription>
              The requested slot on <strong>{rejectTarget?.equipment?.name}</strong> will be
              released back to open availability.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busyAction}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={busyAction}
              onClick={() => rejectTarget && decide(rejectTarget.id, "rejected")}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Reject request
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!editEq} onOpenChange={(o) => !o && setEditEq(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Manage instrument</DialogTitle>
            <DialogDescription>{editEq?.name}</DialogDescription>
          </DialogHeader>
          <form onSubmit={saveEquipment} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="eq-status">Operational status</Label>
              <Select
                value={eqStatus}
                onValueChange={(v) => setEqStatus(v as "available" | "maintenance" | "offline")}
              >
                <SelectTrigger id="eq-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="available">Available</SelectItem>
                  <SelectItem value="maintenance">Maintenance</SelectItem>
                  <SelectItem value="offline">Offline</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="rate-student">Student rate (INR/hr)</Label>
                <Input
                  id="rate-student"
                  type="number"
                  min={0}
                  value={rateStudent}
                  onChange={(e) => setRateStudent(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rate-researcher">Researcher rate (INR/hr)</Label>
                <Input
                  id="rate-researcher"
                  type="number"
                  min={0}
                  value={rateResearcher}
                  onChange={(e) => setRateResearcher(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rate-startup">Startup rate (INR/hr)</Label>
                <Input
                  id="rate-startup"
                  type="number"
                  min={0}
                  value={rateStartup}
                  onChange={(e) => setRateStartup(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rate-industry">Industry / Govt rate (INR/hr)</Label>
                <Input
                  id="rate-industry"
                  type="number"
                  min={0}
                  value={rateIndustry}
                  onChange={(e) => setRateIndustry(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditEq(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busyAction}>
                Save changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={maintModalOpen} onOpenChange={setMaintModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule maintenance window</DialogTitle>
            <DialogDescription>
              Overlapping booking requests are automatically blocked during maintenance windows.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={addMaintenance} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="maint-eq">Instrument</Label>
              <Select value={maintEquipmentId} onValueChange={setMaintEquipmentId}>
                <SelectTrigger id="maint-eq">
                  <SelectValue placeholder="Select instrument" />
                </SelectTrigger>
                <SelectContent>
                  {equipment.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="maint-start">Starts at</Label>
                <Input
                  id="maint-start"
                  type="datetime-local"
                  required
                  value={maintStart}
                  onChange={(e) => setMaintStart(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="maint-end">Ends at</Label>
                <Input
                  id="maint-end"
                  type="datetime-local"
                  required
                  value={maintEnd}
                  onChange={(e) => setMaintEnd(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="maint-note">Maintenance note (optional)</Label>
              <Input
                id="maint-note"
                value={maintNote}
                onChange={(e) => setMaintNote(e.target.value)}
                placeholder="e.g. Cryo-pump regeneration & calibration"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setMaintModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busyAction}>
                Schedule window
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={addEqOpen} onOpenChange={setAddEqOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Provide new instrument</DialogTitle>
            <DialogDescription>
              Register an instrument from your faculty, institute, or company facility.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={addEquipment} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="new-eq-name">Instrument name</Label>
              <Input
                id="new-eq-name"
                required
                value={newEqName}
                onChange={(e) => setNewEqName(e.target.value)}
                placeholder="e.g. Field Emission SEM"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="new-eq-cat">Category</Label>
                <Input
                  id="new-eq-cat"
                  required
                  value={newEqCategory}
                  onChange={(e) => setNewEqCategory(e.target.value)}
                  placeholder="SEM, XRD, FTIR..."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-eq-mfg">Manufacturer</Label>
                <Input
                  id="new-eq-mfg"
                  required
                  value={newEqManufacturer}
                  onChange={(e) => setNewEqManufacturer(e.target.value)}
                  placeholder="e.g. JEOL"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-eq-inst">Faculty / Institute / Company</Label>
              <Select value={newEqInstitutionId} onValueChange={setNewEqInstitutionId}>
                <SelectTrigger id="new-eq-inst">
                  <SelectValue placeholder="Select institution" />
                </SelectTrigger>
                <SelectContent>
                  {institutions.map((inst) => (
                    <SelectItem key={inst.id} value={inst.id}>
                      {inst.short_name ?? inst.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="new-rate-student">Student rate (INR/hr)</Label>
                <Input
                  id="new-rate-student"
                  type="number"
                  min={0}
                  value={newEqRateStudent}
                  onChange={(e) => setNewEqRateStudent(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-rate-researcher">Researcher rate (INR/hr)</Label>
                <Input
                  id="new-rate-researcher"
                  type="number"
                  min={0}
                  value={newEqRateResearcher}
                  onChange={(e) => setNewEqRateResearcher(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-rate-startup">Startup rate (INR/hr)</Label>
                <Input
                  id="new-rate-startup"
                  type="number"
                  min={0}
                  value={newEqRateStartup}
                  onChange={(e) => setNewEqRateStartup(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-rate-industry">Industry / Govt rate (INR/hr)</Label>
                <Input
                  id="new-rate-industry"
                  type="number"
                  min={0}
                  value={newEqRateIndustry}
                  onChange={(e) => setNewEqRateIndustry(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddEqOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busyAction}>
                Add instrument
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
