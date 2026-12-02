import { Link } from "@tanstack/react-router";
import { MapPin, Building2, ArrowRight, Gauge } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ds/StatusBadge";
import { formatINR, rateFor, type EquipmentWithInstitution, type TierId } from "@/lib/labsync";

export function EquipmentCard({
  equipment,
  tier,
  distanceKm,
  showRates = true,
}: {
  equipment: EquipmentWithInstitution;
  tier: TierId;
  distanceKm?: number | undefined;
  showRates?: boolean;
}) {
  const inst = equipment.institutions;

  return (
    <Link
      to="/equipment/$id"
      params={{ id: equipment.id }}
      className="group panel flex flex-col gap-4 p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[var(--shadow-lift)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="font-mono text-[11px] font-medium">
              {equipment.category}
            </Badge>
            {equipment.resolution && (
              <span className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                <Gauge className="h-2.5 w-2.5 text-primary" aria-hidden="true" />
                {equipment.resolution}
              </span>
            )}
          </div>
          <h3 className="text-base font-semibold leading-snug tracking-tight text-foreground group-hover:text-primary transition-colors">
            {equipment.name}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {equipment.manufacturer}
            {equipment.model ? ` · ${equipment.model}` : ""}
          </p>
        </div>
        <StatusBadge kind="equipment" value={equipment.status} />
      </div>

      <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
        {equipment.description}
      </p>

      <div className="flex flex-wrap gap-1.5">
        {equipment.capabilities.slice(0, 3).map((c) => (
          <span
            key={c}
            className="rounded-md border border-border/70 bg-secondary/70 px-2 py-0.5 text-[11px] text-secondary-foreground"
          >
            {c}
          </span>
        ))}
      </div>

      <div className="mt-auto space-y-2.5 border-t border-border pt-3.5 text-xs text-muted-foreground">
        <div className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5 shrink-0 text-primary/80" aria-hidden="true" />
            <span className="truncate font-medium text-foreground/85">
              {inst?.short_name ?? inst?.name ?? "Registered facility"}
            </span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 font-medium text-primary opacity-80 transition-opacity group-hover:opacity-100">
            Details
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {inst?.city ?? "India"}
            {distanceKm !== undefined ? ` · ${distanceKm} km` : ""}
          </span>
          {showRates ? (
            <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
              {formatINR(rateFor(equipment, tier))}
              <span className="text-[11px] font-normal text-muted-foreground">/hr</span>
            </span>
          ) : (
            <span className="rounded bg-accent px-2 py-0.5 text-[11px] font-medium text-primary">
              Sign in for rates
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function StatusDot({ status }: { status: EquipmentWithInstitution["status"] }) {
  return <StatusBadge kind="equipment" value={status} />;
}
