import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  SlidersHorizontal,
  Sparkles,
  ArrowRight,
  X,
  Building2,
  FlaskConical,
  MapPin,
} from "lucide-react";
import { useCatalog } from "@/hooks/useCatalog";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { FounderSection } from "@/components/FounderSection";
import { EquipmentCard } from "@/components/EquipmentCard";
import { EmptyState, ErrorState } from "@/components/ds/PagePrimitives";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  TIERS,
  parseSearchQuery,
  parseResolutionNm,
  haversineKm,
  type TierId,
} from "@/lib/labsync";

type DiscoverSearch = {
  q?: string | undefined;
};

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): DiscoverSearch => ({
    q: typeof search["q"] === "string" ? search["q"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "LabSync — Research equipment. Intelligently connected." },
      {
        name: "description",
        content:
          "Discover SEM, TEM, AFM, XRD, HPLC, CNC and analytical instruments across universities and research laboratories. Inspect specifications, availability, and book instrument time.",
      },
      { property: "og:title", content: "LabSync — Research equipment. Intelligently connected." },
      {
        property: "og:description",
        content: "Find, compare, and request laboratory instruments across partner institutions.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Discover,
});

const QUERY_PRESETS = ["SEM within 150 km of Mumbai", "1 nm resolution", "XRD thin film", "HPLC"];

const RESOLUTION_FILTERS = [
  { value: "all", label: "Any resolution" },
  { value: "0.5", label: "≤ 0.5 nm" },
  { value: "1", label: "≤ 1 nm" },
  { value: "5", label: "≤ 5 nm" },
] as const;

function Discover() {
  const { q: initialQ } = Route.useSearch();
  const [q, setQ] = useState(initialQ ?? "");
  const [category, setCategory] = useState("all");
  const [city, setCity] = useState("all");
  const [resolutionCeiling, setResolutionCeiling] = useState("all");
  const [tier, setTier] = useState<TierId>("student");
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialQ !== undefined) setQ(initialQ);
  }, [initialQ]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const { data, isLoading, isError, refetch, ratesVisible } = useCatalog();

  const categories = useMemo(
    () => Array.from(new Set((data ?? []).map((e) => e.category))).sort(),
    [data],
  );
  const cities = useMemo(
    () =>
      Array.from(
        new Set((data ?? []).map((e) => e.institutions?.city).filter(Boolean) as string[]),
      ).sort(),
    [data],
  );
  const institutionCount = useMemo(
    () => new Set((data ?? []).map((e) => e.institution_id)).size,
    [data],
  );

  const parsedQuery = useMemo(() => parseSearchQuery(q), [q]);

  const origin = useMemo(() => {
    if (!parsedQuery.originCity) return undefined;
    return (data ?? [])
      .map((e) => e.institutions)
      .filter((i): i is NonNullable<typeof i> => !!i)
      .find((i) => i.city.toLowerCase().includes(parsedQuery.originCity!.toLowerCase()));
  }, [data, parsedQuery.originCity]);

  const results = useMemo(() => {
    const needle = parsedQuery.keywords.trim().toLowerCase();
    const maxNmFilter =
      resolutionCeiling !== "all" ? Number(resolutionCeiling) : parsedQuery.maxResolutionNm;

    const filtered = (data ?? []).filter((e) => {
      if (category !== "all" && e.category !== category) return false;
      if (city !== "all" && e.institutions?.city !== city) return false;
      if (onlyAvailable && e.status !== "available") return false;

      if (maxNmFilter != null) {
        const resNm = parseResolutionNm(e.resolution);
        if (resNm == null || resNm > maxNmFilter) return false;
      }

      if (origin && parsedQuery.radiusKm != null && e.institutions) {
        const dist = haversineKm(origin, e.institutions);
        if (dist > parsedQuery.radiusKm) return false;
      }

      if (!needle) return true;
      const specText = Object.entries(e.specs ?? {})
        .map(([k, v]) => `${k} ${String(v)}`)
        .join(" ");
      const hay = [
        e.name,
        e.category,
        e.manufacturer,
        e.model ?? "",
        e.description,
        e.resolution ?? "",
        specText,
        e.capabilities.join(" "),
        e.institutions?.name ?? "",
        e.institutions?.short_name ?? "",
        e.institutions?.city ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return needle.split(/\s+/).every((token) => hay.includes(token));
    });

    if (origin) {
      return [...filtered].sort((a, b) => {
        if (!a.institutions || !b.institutions) return 0;
        return haversineKm(origin, a.institutions) - haversineKm(origin, b.institutions);
      });
    }
    return filtered;
  }, [data, parsedQuery, category, city, resolutionCeiling, onlyAvailable, origin]);

  const hasActiveFilters =
    q.trim().length > 0 ||
    category !== "all" ||
    city !== "all" ||
    resolutionCeiling !== "all" ||
    onlyAvailable;

  function resetFilters() {
    setQ("");
    setCategory("all");
    setCity("all");
    setResolutionCeiling("all");
    setOnlyAvailable(false);
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <AppHeader />

      <main className="flex-1">
        <section className="border-b border-border bg-card grid-backdrop">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-accent px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-primary">
                Research equipment. Intelligently connected.
              </div>
              <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#26352F] sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
                Discover and reserve institutional laboratory instruments.
              </h1>
              <p className="mt-3.5 max-w-2xl text-base leading-relaxed text-muted-foreground">
                Search registered electron microscopes, diffractometers, spectrometers, and
                fabrication systems across partner universities and national labs. Inspect verified
                capabilities and live availability before requesting a session.
              </p>
            </div>

            <div className="mt-7 flex max-w-4xl flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  ref={searchInputRef}
                  value={q}
                  maxLength={160}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setQ("");
                  }}
                  aria-label="Search laboratory equipment"
                  placeholder="Search by instrument, model, spec, or 'SEM within 150 km of Mumbai'..."
                  className="h-12 bg-background pl-10 pr-16 text-sm shadow-[var(--shadow-soft)] sm:text-base"
                />
                {q ? (
                  <button
                    type="button"
                    onClick={() => setQ("")}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
                    /
                  </kbd>
                )}
              </div>

              <Button asChild size="lg" className="h-12 shrink-0">
                <Link to="/recommend">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  AI Experiment Assistant
                </Link>
              </Button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="font-medium text-foreground/80">Try:</span>
              {QUERY_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setQ(preset)}
                  className="rounded-full border border-border bg-background px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                >
                  {preset}
                </button>
              ))}
            </div>

            {!isLoading && data && data.length > 0 && (
              <div className="mt-8 flex flex-wrap gap-6 border-t border-border/80 pt-5 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <FlaskConical className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <strong className="font-semibold text-foreground tabular-nums">
                    {data.length}
                  </strong>{" "}
                  registered instruments
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <strong className="font-semibold text-foreground tabular-nums">
                    {institutionCount}
                  </strong>{" "}
                  partner institutions
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <strong className="font-semibold text-foreground tabular-nums">
                    {cities.length}
                  </strong>{" "}
                  cities covered
                </span>
              </div>
            )}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
          <div className="panel flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="flex items-center gap-1.5 px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                Filter
              </span>

              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="w-[165px] bg-background" aria-label="Filter by category">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={city} onValueChange={setCity}>
                <SelectTrigger className="w-[160px] bg-background" aria-label="Filter by city">
                  <SelectValue placeholder="Location" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All locations</SelectItem>
                  {cities.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={resolutionCeiling} onValueChange={setResolutionCeiling}>
                <SelectTrigger
                  className="w-[155px] bg-background"
                  aria-label="Filter by resolution"
                >
                  <SelectValue placeholder="Resolution" />
                </SelectTrigger>
                <SelectContent>
                  {RESOLUTION_FILTERS.map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {ratesVisible && (
                <Select value={tier} onValueChange={(v) => setTier(v as TierId)}>
                  <SelectTrigger
                    className="w-[225px] bg-background"
                    aria-label="Select pricing tier"
                  >
                    <SelectValue placeholder="Pricing tier" />
                  </SelectTrigger>
                  <SelectContent>
                    {TIERS.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.label} tier
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              <Button
                type="button"
                size="sm"
                variant={onlyAvailable ? "default" : "outline"}
                onClick={() => setOnlyAvailable((v) => !v)}
              >
                Available only
              </Button>

              {hasActiveFilters && (
                <Button type="button" size="sm" variant="ghost" onClick={resetFilters}>
                  Reset
                </Button>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-border pt-2.5 text-xs text-muted-foreground lg:border-t-0 lg:pt-0">
              <span className="font-mono tabular-nums">
                {isLoading
                  ? "Loading catalog..."
                  : `${results.length} instrument${results.length === 1 ? "" : "s"}`}
              </span>
            </div>
          </div>

          {isError && (
            <ErrorState
              className="mt-6"
              title="Could not load equipment catalog"
              description="The registry service could not be reached. Please retry in a moment."
              onRetry={() => refetch()}
            />
          )}

          {!isError && (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {isLoading
                ? Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-64 rounded-xl" />
                  ))
                : results.map((e) => (
                    <EquipmentCard
                      key={e.id}
                      equipment={e}
                      tier={tier}
                      showRates={ratesVisible}
                      distanceKm={
                        origin && e.institutions ? haversineKm(origin, e.institutions) : undefined
                      }
                    />
                  ))}
            </div>
          )}

          {!isLoading && !isError && results.length === 0 && (
            <EmptyState
              className="mt-6"
              icon={<Search className="h-5 w-5" aria-hidden="true" />}
              title="No matching instruments found"
              description="Try broadening your keywords, clearing active filters, or describing your experimental goal to the AI Assistant."
              action={
                <>
                  {hasActiveFilters && (
                    <Button type="button" variant="outline" onClick={resetFilters}>
                      Clear all filters
                    </Button>
                  )}
                  <Button asChild>
                    <Link to="/recommend">
                      Open AI Experiment Assistant
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </>
              }
            />
          )}
        </section>
      </main>

      <FounderSection />
      <AppFooter />
    </div>
  );
}
