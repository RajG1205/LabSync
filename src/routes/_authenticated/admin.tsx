import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Wrench, ShieldAlert, Search, ClipboardCheck, Cpu, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { friendlyDbError } from "@/lib/db-errors";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRole";
import { StatusBadge } from "@/components/ds/StatusBadge";
import { EmptyState, PageHeader, StatCard } from "@/components/ds/PagePrimitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin Control Console — LabSync" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content:
          "Platform administrator console to manage user accounts and monitor instrument conditions and availability.",
      },
    ],
  }),
  component: AdminConsole,
});

type MaintenanceRow = {
  id: string;
  equipment_id: string;
  starts_at: string;
  ends_at: string;
  note: string | null;
  equipment: { name: string } | null;
};

type AccountRow = {
  id: string;
  full_name: string | null;
  email: string | null;
  organization: string | null;
  user_type: string;
  created_at: string;
  role: "admin" | "lab_manager" | "member";
};

function AdminConsole() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const { isAdmin, loading: rolesLoading } = useRoles();

  const [equipmentSearch, setEquipmentSearch] = useState("");
  const [accountSearch, setAccountSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<AccountRow | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  const { data: accounts = [], isLoading: accountsLoading } = useQuery({
    queryKey: ["admin-accounts"],
    enabled: isAdmin,
    queryFn: async (): Promise<AccountRow[]> => {
      const [{ data: profiles, error: pErr }, { data: roles, error: rErr }] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, full_name, email, organization, user_type, created_at")
          .order("created_at", { ascending: false }),
        supabase.from("user_roles").select("user_id, role"),
      ]);
      if (pErr) throw pErr;
      if (rErr) throw rErr;
      const roleMap = new Map<string, "admin" | "lab_manager" | "member">();
      for (const r of roles ?? []) {
        roleMap.set(r.user_id, r.role as "admin" | "lab_manager" | "member");
      }
      return (profiles ?? []).map((p) => ({
        ...p,
        role: roleMap.get(p.id) ?? "member",
      }));
    },
  });

  const { data: equipment = [], isLoading: eqLoading } = useQuery({
    queryKey: ["equipment", "admin-readonly"],
    enabled: isAdmin,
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
    queryKey: ["maintenance-windows", "admin-readonly"],
    enabled: isAdmin,
    queryFn: async (): Promise<MaintenanceRow[]> => {
      const { data, error } = await supabase
        .from("maintenance_windows")
        .select("id, equipment_id, starts_at, ends_at, note, equipment(name)")
        .order("starts_at", { ascending: true })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as unknown as MaintenanceRow[];
    },
  });

  const filteredAccounts = useMemo(() => {
    const q = accountSearch.trim().toLowerCase();
    if (!q) return accounts;
    return accounts.filter((a) =>
      [a.full_name ?? "", a.email ?? "", a.organization ?? "", a.role]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [accounts, accountSearch]);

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

  async function updateAccountRole(userId: string, nextRole: "admin" | "lab_manager" | "member") {
    setBusyAction(true);
    const { error: delErr } = await supabase.from("user_roles").delete().eq("user_id", userId);
    if (delErr) {
      setBusyAction(false);
      toast.error(friendlyDbError(delErr));
      return;
    }
    const { error: insErr } = await supabase
      .from("user_roles")
      .insert({ user_id: userId, role: nextRole });
    setBusyAction(false);
    if (insErr) {
      toast.error(friendlyDbError(insErr));
      return;
    }
    qc.invalidateQueries({ queryKey: ["admin-accounts"] });
    toast.success(
      `Account role updated to ${
        nextRole === "lab_manager"
          ? "Faculty / Institute / Company"
          : nextRole === "admin"
            ? "Admin"
            : "Customer"
      }`,
    );
  }

  async function deleteAccount(target: AccountRow) {
    setBusyAction(true);
    const { error: roleErr } = await supabase.from("user_roles").delete().eq("user_id", target.id);
    if (roleErr) {
      setBusyAction(false);
      toast.error(friendlyDbError(roleErr));
      return;
    }
    const { error: profErr } = await supabase.from("profiles").delete().eq("id", target.id);
    setBusyAction(false);
    if (profErr) {
      toast.error(friendlyDbError(profErr));
      return;
    }
    qc.invalidateQueries({ queryKey: ["admin-accounts"] });
    toast.success(`Deleted account ${target.email ?? target.full_name ?? ""}`);
    setDeleteTarget(null);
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

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20">
        <EmptyState
          icon={<ShieldAlert className="h-5 w-5 text-warning" aria-hidden="true" />}
          title="Admin access required"
          description="The Admin Control Console is restricted exclusively to platform administrators. Customers and faculty/institute managers cannot access this page."
          action={
            <Button asChild>
              <Link to="/dashboard">Return to Dashboard</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const nonAvailableCount = equipment.filter((e) => e.status !== "available").length;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader
        eyebrow="Platform Administration"
        title="Admin Control Console"
        description="Manage user accounts, roles, and deletions across customers and faculty/institutes, and monitor instrument conditions and availability."
        actions={
          <Badge variant="outline" className="border-primary/30 bg-accent text-primary">
            Account Admin (Read-only Instruments)
          </Badge>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total accounts"
          value={accounts.length}
          hint="Registered platform users"
          icon={<Users className="h-4 w-4" aria-hidden="true" />}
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
          label="Available now"
          value={equipment.length - nonAvailableCount}
          hint="Ready for customer bookings"
          icon={<ClipboardCheck className="h-4 w-4" aria-hidden="true" />}
        />
      </div>

      <Tabs defaultValue="accounts" className="space-y-4">
        <TabsList>
          <TabsTrigger value="accounts">Accounts &amp; Roles ({accounts.length})</TabsTrigger>
          <TabsTrigger value="equipment">Instrument Conditions ({equipment.length})</TabsTrigger>
          <TabsTrigger value="maintenance">Availability Windows ({maintenance.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="accounts" className="space-y-4">
          <div className="panel flex items-center justify-between gap-4 p-4">
            <div className="relative w-full max-w-sm">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={accountSearch}
                onChange={(e) => setAccountSearch(e.target.value)}
                placeholder="Search accounts by name, email, organization..."
                aria-label="Search accounts"
                className="h-9 bg-background pl-8 text-xs"
              />
            </div>
          </div>

          <div className="panel overflow-hidden">
            {accountsLoading ? (
              <Skeleton className="m-5 h-60 rounded-lg" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-secondary/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Organization</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredAccounts.map((a) => {
                      const isSelf = a.id === user?.id;
                      return (
                        <tr key={a.id} className="hover:bg-secondary/30">
                          <td className="px-4 py-3">
                            <p className="font-medium text-foreground">
                              {a.full_name || "Unnamed"}
                            </p>
                            <p className="font-mono text-xs text-muted-foreground">{a.email}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">
                            {a.organization || "—"}
                          </td>
                          <td className="px-4 py-3 text-xs capitalize text-muted-foreground">
                            {a.user_type}
                          </td>
                          <td className="px-4 py-3">
                            <Select
                              value={a.role}
                              disabled={busyAction || isSelf}
                              onValueChange={(v) =>
                                updateAccountRole(a.id, v as "admin" | "lab_manager" | "member")
                              }
                            >
                              <SelectTrigger
                                className="h-8 w-[220px] text-xs"
                                aria-label={`Role for ${a.email}`}
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="member">
                                  Customer (Student/Company/Govt)
                                </SelectItem>
                                <SelectItem value="lab_manager">
                                  Faculty / Institute / Company
                                </SelectItem>
                                <SelectItem value="admin">Admin (Account Control)</SelectItem>
                              </SelectContent>
                            </Select>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={busyAction || isSelf}
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                              onClick={() => setDeleteTarget(a)}
                              aria-label={`Delete account ${a.email ?? a.id}`}
                              title={
                                isSelf
                                  ? "Cannot delete your own active admin account"
                                  : "Delete account"
                              }
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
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
                aria-label="Search equipment conditions"
                className="h-9 bg-background pl-8 text-xs"
              />
            </div>
            <span className="text-xs text-muted-foreground">
              Read-only view · managed by Faculty / Institute / Companies
            </span>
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
                      <th className="px-4 py-3">Condition / Status</th>
                      <th className="px-4 py-3">Utilisation</th>
                      <th className="px-4 py-3">Rates (Stu / Ind)</th>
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
          {maintenance.length === 0 ? (
            <EmptyState
              icon={<Wrench className="h-5 w-5" aria-hidden="true" />}
              title="No maintenance windows scheduled"
              description="All instruments currently have no scheduled maintenance downtime."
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
                  <Badge variant="outline" className="text-xs text-muted-foreground">
                    Scheduled downtime
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete account {deleteTarget?.email ?? deleteTarget?.full_name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This removes the user&apos;s profile and role access from LabSync. This action cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busyAction}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={busyAction}
              onClick={() => deleteTarget && deleteAccount(deleteTarget)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete account
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
