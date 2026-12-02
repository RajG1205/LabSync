import {
  CheckCircle2,
  Clock,
  Wrench,
  XCircle,
  Ban,
  AlertCircle,
  Sparkles,
  FlaskConical,
  FileCheck2,
  PackageCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

type BadgeKind = "equipment" | "booking" | "sample" | "priority";

type Config = {
  label: string;
  classes: string;
  Icon: typeof CheckCircle2;
};

const EQUIPMENT_MAP: Record<string, Config> = {
  available: {
    label: "Available",
    classes: "border-emerald-200 bg-emerald-50 text-emerald-800",
    Icon: CheckCircle2,
  },
  maintenance: {
    label: "Maintenance",
    classes: "border-amber-200 bg-amber-50 text-amber-800",
    Icon: Wrench,
  },
  offline: {
    label: "Offline",
    classes: "border-rose-200 bg-rose-50 text-rose-800",
    Icon: XCircle,
  },
};

const BOOKING_MAP: Record<string, Config> = {
  pending: {
    label: "Pending",
    classes: "border-amber-200 bg-amber-50 text-amber-800",
    Icon: Clock,
  },
  approved: {
    label: "Approved",
    classes: "border-emerald-200 bg-emerald-50 text-emerald-800",
    Icon: CheckCircle2,
  },
  rejected: {
    label: "Rejected",
    classes: "border-rose-200 bg-rose-50 text-rose-800",
    Icon: XCircle,
  },
  cancelled: {
    label: "Cancelled",
    classes: "border-slate-200 bg-slate-100 text-slate-700",
    Icon: Ban,
  },
  completed: {
    label: "Completed",
    classes: "border-sky-200 bg-sky-50 text-sky-900",
    Icon: FileCheck2,
  },
};

const SAMPLE_MAP: Record<string, Config> = {
  submitted: {
    label: "Submitted",
    classes: "border-slate-200 bg-slate-50 text-slate-700",
    Icon: Clock,
  },
  received: {
    label: "Received",
    classes: "border-sky-200 bg-sky-50 text-sky-800",
    Icon: PackageCheck,
  },
  in_progress: {
    label: "In progress",
    classes: "border-blue-200 bg-blue-50 text-blue-900",
    Icon: FlaskConical,
  },
  analysis: {
    label: "Analysis",
    classes: "border-indigo-200 bg-indigo-50 text-indigo-900",
    Icon: Sparkles,
  },
  report_ready: {
    label: "Report ready",
    classes: "border-emerald-200 bg-emerald-50 text-emerald-800",
    Icon: FileCheck2,
  },
};

const PRIORITY_MAP: Record<string, Config> = {
  essential: {
    label: "Essential",
    classes: "border-primary/30 bg-accent text-primary",
    Icon: AlertCircle,
  },
  supporting: {
    label: "Supporting",
    classes: "border-slate-200 bg-secondary text-secondary-foreground",
    Icon: CheckCircle2,
  },
  optional: {
    label: "Optional",
    classes: "border-border bg-background text-muted-foreground",
    Icon: Clock,
  },
};

const MAPS: Record<BadgeKind, Record<string, Config>> = {
  equipment: EQUIPMENT_MAP,
  booking: BOOKING_MAP,
  sample: SAMPLE_MAP,
  priority: PRIORITY_MAP,
};

export function StatusBadge({
  kind,
  value,
  className,
}: {
  kind: BadgeKind;
  value: string;
  className?: string;
}) {
  const cfg = MAPS[kind][value] ?? {
    label: value.replace(/_/g, " "),
    classes: "border-border bg-secondary text-secondary-foreground",
    Icon: AlertCircle,
  };
  const { Icon } = cfg;

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-tight",
        cfg.classes,
        className,
      )}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}
