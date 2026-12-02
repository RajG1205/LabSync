import {
  CheckCircle2,
  Clock,
  XCircle,
  Ban,
  Wrench,
  AlertTriangle,
  WifiOff,
  type LucideIcon,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

/** Consistent page header for public and authenticated views. */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

/** Accessible status badge combining icon, border, and label — never color alone. */
const STATUS_CONFIG: Record<string, { label: string; icon: LucideIcon; cls: string }> = {
  available: {
    label: "Available",
    icon: CheckCircle2,
    cls: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  maintenance: {
    label: "Maintenance",
    icon: Wrench,
    cls: "border-amber-200 bg-amber-50 text-amber-800",
  },
  offline: {
    label: "Offline",
    icon: WifiOff,
    cls: "border-rose-200 bg-rose-50 text-rose-800",
  },
  pending: {
    label: "Pending approval",
    icon: Clock,
    cls: "border-amber-200 bg-amber-50 text-amber-800",
  },
  approved: {
    label: "Approved",
    icon: CheckCircle2,
    cls: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  rejected: {
    label: "Rejected",
    icon: XCircle,
    cls: "border-rose-200 bg-rose-50 text-rose-800",
  },
  cancelled: {
    label: "Cancelled",
    icon: Ban,
    cls: "border-slate-200 bg-slate-100 text-slate-700",
  },
  completed: {
    label: "Completed",
    icon: CheckCircle2,
    cls: "border-sky-200 bg-sky-50 text-sky-800",
  },
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const cfg = STATUS_CONFIG[status] ?? {
    label: status.replace(/_/g, " "),
    icon: Clock,
    cls: "border-border bg-secondary text-secondary-foreground",
  };
  const Icon = cfg.icon;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize",
        cfg.cls,
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}

/** Metric summary tile with tabular figures. */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: LucideIcon;
}) {
  return (
    <div className="panel p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        {Icon && (
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-primary">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
      </div>
      <p className="mt-2.5 font-mono text-2xl font-bold tracking-tight text-foreground tabular-nums">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Consistent empty state card. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
}) {
  return (
    <div className="panel flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-primary">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-muted-foreground">{description}</p>
      {actionLabel && actionTo && (
        <Button asChild size="sm" className="mt-5">
          <Link to={actionTo}>{actionLabel}</Link>
        </Button>
      )}
      {actionLabel && !actionTo && onAction && (
        <Button size="sm" variant="outline" className="mt-5" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

/** Safe user-facing error state without exposing technical stack traces. */
export function ErrorState({
  title = "Unable to load data",
  description = "We couldn't complete this request right now. Please try again.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="panel flex flex-col items-center justify-center border-rose-200 bg-rose-50/40 px-6 py-10 text-center"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-100 text-rose-700">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-muted-foreground">{description}</p>
      {onRetry && (
        <Button size="sm" variant="outline" className="mt-5" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
