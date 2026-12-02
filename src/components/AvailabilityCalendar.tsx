import { Fragment, useMemo, useState } from "react";
import { addDays, format, isSameDay, startOfDay } from "date-fns";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { hourSlots } from "@/lib/labsync";
import { cn } from "@/lib/utils";

export type BusySlot = { starts_at: string; ends_at: string; kind: string };

function slotState(busy: BusySlot[], date: Date, hour: number) {
  const start = new Date(date);
  start.setHours(hour, 0, 0, 0);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const hit = busy.find((b) => new Date(b.starts_at) < end && new Date(b.ends_at) > start);
  if (hit) return hit.kind;
  if (end.getTime() < Date.now()) return "past";
  return "free";
}

const LEGEND = [
  {
    key: "free",
    label: "Available",
    text: "Open",
    cls: "bg-card border-border text-muted-foreground",
  },
  {
    key: "pending",
    label: "Pending",
    text: "Hold",
    cls: "bg-amber-50 border-amber-300 text-amber-800",
  },
  {
    key: "reserved",
    label: "Reserved",
    text: "Booked",
    cls: "bg-accent border-primary/40 text-primary",
  },
  {
    key: "maintenance",
    label: "Maintenance",
    text: "Maint.",
    cls: "bg-rose-50 border-rose-300 text-rose-800",
  },
];

export function AvailabilityCalendar({
  busy,
  onSelect,
  selected,
  disabledReason,
}: {
  busy: BusySlot[];
  onSelect: (date: Date, hour: number) => void;
  selected: { date: Date; hour: number } | null;
  disabledReason?: string;
}) {
  const [offset, setOffset] = useState(0);
  const days = useMemo(
    () => Array.from({ length: 5 }, (_, i) => addDays(startOfDay(new Date()), offset + i)),
    [offset],
  );
  const hours = hourSlots();

  const rangeLabel = `${format(days[0]!, "d MMM")} – ${format(days[days.length - 1]!, "d MMM yyyy")}`;

  return (
    <div className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-primary">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">Live availability</h3>
            <p className="text-xs text-muted-foreground">
              {disabledReason ? disabledReason : `Select an open hour (${rangeLabel})`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Previous 5 days"
            disabled={offset === 0}
            onClick={() => setOffset((o) => Math.max(0, o - 5))}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Next 5 days"
            onClick={() => setOffset((o) => o + 5)}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto p-5">
        <div className="grid min-w-[560px] grid-cols-[64px_repeat(5,1fr)] gap-1.5">
          <div />
          {days.map((d) => (
            <div key={d.toISOString()} className="pb-1.5 text-center">
              <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {format(d, "EEE")}
              </div>
              <div className="text-sm font-semibold text-foreground tabular-nums">
                {format(d, "d MMM")}
              </div>
            </div>
          ))}

          {hours.map((h) => (
            <Fragment key={`h-${h}`}>
              <div className="pr-2 text-right font-mono text-[11px] leading-8 text-muted-foreground tabular-nums">
                {String(h).padStart(2, "0")}:00
              </div>
              {days.map((d) => {
                const state = slotState(busy, d, h);
                const isSelected = selected && isSameDay(selected.date, d) && selected.hour === h;
                const disabled = state !== "free" || Boolean(disabledReason);
                const slotText =
                  state === "free"
                    ? isSelected
                      ? "Selected"
                      : "Open"
                    : state === "pending"
                      ? "Pending"
                      : state === "reserved"
                        ? "Booked"
                        : state === "maintenance"
                          ? "Maint."
                          : "—";

                return (
                  <button
                    key={`${d.toISOString()}-${h}`}
                    type="button"
                    disabled={disabled}
                    aria-label={`${format(d, "EEEE d MMM")} at ${String(h).padStart(2, "0")}:00 — ${state}`}
                    onClick={() => onSelect(d, h)}
                    className={cn(
                      "h-8 rounded-md border px-1 text-[10px] font-medium transition-colors",
                      state === "free" &&
                        !disabledReason &&
                        "border-border bg-card text-muted-foreground hover:border-primary hover:bg-accent hover:text-primary",
                      state === "free" &&
                        disabledReason &&
                        "cursor-not-allowed border-border/60 bg-muted/40 text-muted-foreground/60",
                      state === "pending" && "border-amber-300 bg-amber-50 text-amber-800",
                      state === "reserved" && "border-primary/30 bg-accent text-primary",
                      state === "maintenance" && "border-rose-300 bg-rose-50 text-rose-800",
                      state === "past" && "border-transparent bg-muted/50 text-muted-foreground/40",
                      isSelected && "border-primary bg-primary text-primary-foreground",
                    )}
                  >
                    {slotText}
                  </button>
                );
              })}
            </Fragment>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 border-t border-border bg-secondary/40 px-5 py-3">
        {LEGEND.map((l) => (
          <span key={l.key} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span
              className={cn(
                "inline-flex h-4 items-center rounded border px-1 text-[9px] font-medium",
                l.cls,
              )}
            >
              {l.text}
            </span>
            {l.label}
          </span>
        ))}
      </div>
    </div>
  );
}
