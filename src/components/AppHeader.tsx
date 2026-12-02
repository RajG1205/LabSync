import { useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  CalendarCheck,
  Cpu,
  ShieldCheck,
  Sparkles,
  Compass,
  LogOut,
  Menu,
  ChevronDown,
  User as UserIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRole";
import { LabSyncLogo } from "@/components/LabSyncLogo";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const PUBLIC_NAV = [
  { to: "/", label: "Discover", icon: Compass },
  { to: "/recommend", label: "AI Assistant", icon: Sparkles },
  { to: "/how-it-works", label: "How It Works" },
  { to: "/about", label: "About" },
] as const;

export function AppHeader() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const { user, loading: authLoading, signOut } = useAuth();
  const { isAdmin, isFaculty } = useRoles();
  const showWorkspace = Boolean(user && (!isAdmin || isFaculty));
  const [mobileOpen, setMobileOpen] = useState(false);

  const displayName =
    (user?.user_metadata?.["full_name"] as string | undefined) ||
    user?.email?.split("@")[0] ||
    "Account";
  const initials = displayName
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  async function handleSignOut() {
    await signOut();
    setMobileOpen(false);
    navigate({ to: "/" });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            to="/"
            className="flex items-center focus-visible:rounded-md"
            aria-label="LabSync Home"
          >
            <LabSyncLogo variant="horizontal" size="sm" />
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            {PUBLIC_NAV.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-accent text-primary"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  {"icon" in item && item.icon ? (
                    <item.icon className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : null}
                  {item.label}
                </Link>
              );
            })}

            {user && (
              <>
                <span className="mx-1.5 h-4 w-px bg-border" aria-hidden="true" />
                {showWorkspace && (
                  <>
                    <Link
                      to="/dashboard"
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                        pathname === "/dashboard"
                          ? "bg-accent text-primary"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                      )}
                    >
                      <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                      Dashboard
                    </Link>
                    <Link
                      to="/bookings"
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                        pathname === "/bookings"
                          ? "bg-accent text-primary"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                      )}
                    >
                      <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Bookings
                    </Link>
                  </>
                )}
                {isFaculty && (
                  <Link
                    to="/facility"
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                      pathname === "/facility"
                        ? "bg-accent text-primary"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                    )}
                  >
                    <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                    Facility
                  </Link>
                )}
                {isAdmin && (
                  <Link
                    to="/admin"
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                      pathname === "/admin"
                        ? "bg-accent text-primary"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                    )}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Admin
                  </Link>
                )}
              </>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {!authLoading && user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="hidden gap-2 sm:inline-flex">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                    {initials || <UserIcon className="h-3.5 w-3.5" />}
                  </span>
                  <span className="max-w-[140px] truncate text-xs font-medium">{displayName}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-0.5">
                    <p className="text-sm font-medium text-foreground">{displayName}</p>
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {showWorkspace && (
                  <>
                    <DropdownMenuItem asChild>
                      <Link to="/dashboard">
                        <LayoutDashboard className="mr-2 h-4 w-4" aria-hidden="true" />
                        My Dashboard
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/bookings">
                        <CalendarCheck className="mr-2 h-4 w-4" aria-hidden="true" />
                        My Bookings
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}
                {isFaculty && (
                  <DropdownMenuItem asChild>
                    <Link to="/facility">
                      <Cpu className="mr-2 h-4 w-4" aria-hidden="true" />
                      Facility Portal
                    </Link>
                  </DropdownMenuItem>
                )}
                {isAdmin && (
                  <DropdownMenuItem asChild>
                    <Link to="/admin">
                      <ShieldCheck className="mr-2 h-4 w-4" aria-hidden="true" />
                      Admin Console
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleSignOut}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : !authLoading ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Button asChild variant="ghost" size="sm">
                <Link to="/auth">Sign in</Link>
              </Button>
              <Button asChild size="sm">
                <Link to="/auth" search={{ mode: "signup" }}>
                  Get started
                </Link>
              </Button>
            </div>
          ) : null}

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-80">
              <SheetHeader className="border-b border-border pb-4 text-left">
                <SheetTitle>
                  <LabSyncLogo variant="horizontal" size="sm" />
                </SheetTitle>
              </SheetHeader>

              <div className="mt-6 flex flex-col gap-1">
                {PUBLIC_NAV.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                      pathname === item.to
                        ? "bg-accent text-primary"
                        : "text-foreground hover:bg-secondary",
                    )}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>

              {user ? (
                <div className="mt-6 border-t border-border pt-5">
                  <p className="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Workspace
                  </p>
                  <div className="mt-2 flex flex-col gap-1">
                    {showWorkspace && (
                      <>
                        <Link
                          to="/dashboard"
                          onClick={() => setMobileOpen(false)}
                          className={cn(
                            "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium",
                            pathname === "/dashboard"
                              ? "bg-accent text-primary"
                              : "text-foreground hover:bg-secondary",
                          )}
                        >
                          <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                          My Dashboard
                        </Link>
                        <Link
                          to="/bookings"
                          onClick={() => setMobileOpen(false)}
                          className={cn(
                            "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium",
                            pathname === "/bookings"
                              ? "bg-accent text-primary"
                              : "text-foreground hover:bg-secondary",
                          )}
                        >
                          <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                          My Bookings
                        </Link>
                      </>
                    )}
                    {isFaculty && (
                      <Link
                        to="/facility"
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium",
                          pathname === "/facility"
                            ? "bg-accent text-primary"
                            : "text-foreground hover:bg-secondary",
                        )}
                      >
                        <Cpu className="h-4 w-4" aria-hidden="true" />
                        Facility Portal
                      </Link>
                    )}
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium",
                          pathname === "/admin"
                            ? "bg-accent text-primary"
                            : "text-foreground hover:bg-secondary",
                        )}
                      >
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                        Admin Console
                      </Link>
                    )}
                  </div>
                  <div className="mt-4 border-t border-border pt-4">
                    <p className="px-3 text-xs text-muted-foreground truncate">{user.email}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-3 w-full justify-start text-destructive"
                      onClick={handleSignOut}
                    >
                      <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
                      Sign out
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="mt-6 flex flex-col gap-2 border-t border-border pt-5">
                  <Button asChild onClick={() => setMobileOpen(false)}>
                    <Link to="/auth">Sign in</Link>
                  </Button>
                  <Button asChild variant="outline" onClick={() => setMobileOpen(false)}>
                    <Link to="/auth" search={{ mode: "signup" }}>
                      Create account
                    </Link>
                  </Button>
                </div>
              )}
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
