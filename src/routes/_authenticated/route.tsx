import { useEffect, useState } from "react";
import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  CalendarCheck,
  Compass,
  Cpu,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRole";
import { LabSyncLogo } from "@/components/LabSyncLogo";
import { AppFooter } from "@/components/AppFooter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { user, loading: authLoading, signOut } = useAuth();
  const { isAdmin, isFaculty, loading: rolesLoading } = useRoles();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate({ to: "/auth", search: { redirect: pathname } });
    }
  }, [authLoading, user, navigate, pathname]);

  useEffect(() => {
    if (!authLoading && !rolesLoading && user && isAdmin && !isFaculty) {
      if (pathname === "/dashboard" || pathname === "/bookings") {
        navigate({ to: "/admin" });
      }
    }
  }, [authLoading, rolesLoading, user, isAdmin, isFaculty, pathname, navigate]);

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-md space-y-4">
          <div className="flex justify-center">
            <LabSyncLogo variant="horizontal" size="md" />
          </div>
          <Skeleton className="h-32 w-full rounded-xl" />
          <p className="text-center text-xs text-muted-foreground">
            Verifying workspace session...
          </p>
        </div>
      </div>
    );
  }

  const displayName =
    (user.user_metadata?.["full_name"] as string | undefined) ||
    user.email?.split("@")[0] ||
    "Researcher";

  const showWorkspace = !isAdmin || isFaculty;
  const workspaceItems = [
    ...(showWorkspace
      ? [
          { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
          { to: "/bookings", label: "My Bookings", icon: CalendarCheck },
        ]
      : []),
    ...(isFaculty ? [{ to: "/facility", label: "Facility Portal", icon: Cpu }] : []),
    ...(isAdmin ? [{ to: "/admin", label: "Admin Console", icon: ShieldCheck }] : []),
  ] as const;

  const directoryItems = [
    { to: "/", label: "Discover Equipment", icon: Compass },
    { to: "/recommend", label: "AI Assistant", icon: Sparkles },
  ] as const;

  async function handleSignOut() {
    await signOut();
    setMobileNavOpen(false);
    navigate({ to: "/" });
  }

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between bg-[#26352F] p-5 text-slate-200">
      <div>
        <Link
          to="/"
          className="inline-flex items-center px-1"
          onClick={() => setMobileNavOpen(false)}
        >
          <LabSyncLogo variant="horizontal" surface="dark" size="sm" />
        </Link>

        <div className="mt-8 space-y-6">
          <div>
            <p className="px-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Workspace
            </p>
            <nav aria-label="Workspace navigation" className="mt-2 space-y-1">
              {workspaceItems.map((item) => {
                const active = pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileNavOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-[#B66B49] text-white"
                        : "text-slate-300 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div>
            <p className="px-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Directory
            </p>
            <nav aria-label="Directory shortcuts" className="mt-2 space-y-1">
              {directoryItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileNavOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 pt-4">
        <div className="px-2">
          <p className="truncate text-sm font-medium text-white">{displayName}</p>
          <p className="truncate text-xs text-slate-400">{user.email}</p>
          <span className="mt-2 inline-flex items-center rounded border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-sky-300">
            {isAdmin ? "Admin" : isFaculty ? "Faculty / Institute" : "Customer"}
          </span>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleSignOut}
          className="mt-3 w-full justify-start text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
          Sign out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="flex flex-1">
        <aside className="hidden w-64 shrink-0 border-r border-border lg:block">
          {sidebarBody}
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur-md lg:hidden">
            <Link to="/" aria-label="LabSync home">
              <LabSyncLogo variant="compact" size="sm" />
            </Link>
            <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" aria-label="Open workspace menu">
                  <Menu className="h-4 w-4" aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-0">
                <SheetHeader className="sr-only">
                  <SheetTitle>Workspace navigation</SheetTitle>
                </SheetHeader>
                {sidebarBody}
              </SheetContent>
            </Sheet>
          </header>

          <main className="flex-1">
            <Outlet />
          </main>
        </div>
      </div>

      <AppFooter />
    </div>
  );
}
