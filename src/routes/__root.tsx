import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useNavigate,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, Search, RotateCcw, Compass } from "lucide-react";

import appCss from "../styles.css?url";
import { Toaster } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LabSyncLogo } from "@/components/LabSyncLogo";
import { CookieConsentProvider } from "@/lib/cookie-consent";
import { CookieConsent } from "@/components/CookieConsent";
import { AuthProvider } from "@/hooks/AuthProvider";

function NotFoundComponent() {
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState("");

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const trimmed = searchText.trim();
    if (trimmed) {
      navigate({ to: "/", search: { q: trimmed } });
    } else {
      navigate({ to: "/" });
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 py-16">
      <div className="panel w-full max-w-lg p-8 text-center sm:p-10">
        <div className="mb-6 flex justify-center">
          <Link to="/" aria-label="LabSync home">
            <LabSyncLogo variant="horizontal" size="md" />
          </Link>
        </div>

        <span className="inline-flex items-center rounded-full border border-primary/20 bg-accent px-3 py-1 font-mono text-xs font-semibold text-primary">
          ERROR 404
        </span>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Page not found
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          The route or instrument record you requested does not exist or may have moved. You can
          search the equipment directory or return to discovery.
        </p>

        <form onSubmit={handleSearch} className="mt-6 flex gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search SEM, XRD, Mumbai..."
              aria-label="Search equipment directory"
              className="pl-9"
            />
          </div>
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button asChild>
            <Link to="/">
              <Compass className="h-4 w-4" aria-hidden="true" />
              Return to Discover
            </Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (typeof window !== "undefined" && window.history.length > 1) {
                window.history.back();
              } else {
                navigate({ to: "/" });
              }
            }}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Go Back
          </Button>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  useEffect(() => {
    console.error("[LabSync] Route rendering error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 py-16">
      <div className="panel w-full max-w-md p-8 text-center">
        <div className="mb-6 flex justify-center">
          <LabSyncLogo variant="horizontal" size="md" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Unable to load this view
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          An unexpected error occurred while processing your request. Please try again or return to
          the equipment directory.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <Button
            type="button"
            onClick={() => {
              router.invalidate();
              reset();
            }}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
          <Button asChild variant="outline">
            <Link to="/">Return to Discover</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "LabSync — Research equipment. Intelligently connected." },
      {
        name: "description",
        content:
          "Scientific research infrastructure platform for discovering laboratory instruments, inspecting capabilities, and requesting equipment bookings across partner institutions.",
      },
      { property: "og:title", content: "LabSync — Research equipment. Intelligently connected." },
      {
        property: "og:description",
        content:
          "Discover, compare, and request laboratory instruments across universities and research facilities.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "/brand/labsync-logo-lockup.svg" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#26352F" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossOrigin: "anonymous",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@400;500;600&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/brand/labsync-favicon.svg", type: "image/svg+xml" },
      { rel: "alternate icon", href: "/favicon.ico" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <CookieConsentProvider>
        <AuthProvider>
          <Outlet />
          <Toaster position="top-right" />
          <CookieConsent />
        </AuthProvider>
      </CookieConsentProvider>
    </QueryClientProvider>
  );
}
