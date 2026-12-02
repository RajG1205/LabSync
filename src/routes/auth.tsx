import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Loader2,
  Lock,
  ShieldCheck,
  FlaskConical,
} from "lucide-react";
import { toast } from "sonner";
import { supabase, isMockSupabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { LabSyncLogo } from "@/components/LabSyncLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type AuthSearch = {
  redirect?: string | undefined;
  mode?: "signin" | "signup" | undefined;
};

function sanitizeRedirect(raw: unknown): string {
  if (typeof raw !== "string") return "/dashboard";
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/dashboard";
  return raw;
}

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): AuthSearch => ({
    redirect: typeof search["redirect"] === "string" ? search["redirect"] : undefined,
    mode: search["mode"] === "signup" ? "signup" : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign in — LabSync" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content:
          "Sign in or create a LabSync researcher account to view institutional rates and book instruments.",
      },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { redirect: rawRedirect, mode } = Route.useSearch();
  const redirectTarget = sanitizeRedirect(rawRedirect);
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const [tab, setTab] = useState<"signin" | "signup">(mode === "signup" ? "signup" : "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [organization, setOrganization] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && user) {
      navigate({ to: redirectTarget as "/" });
    }
  }, [authLoading, user, navigate, redirectTarget]);

  async function handleSignIn(e: FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    if (!email.trim() || !password) {
      setErrorMessage("Please enter your email and password.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(false);

    if (error) {
      setErrorMessage(error.message);
      return;
    }
    toast.success("Signed in to LabSync");
    navigate({ to: redirectTarget as "/" });
  }

  async function handleSignUp(e: FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    if (fullName.trim().length < 2) {
      setErrorMessage("Please enter your full name.");
      return;
    }
    if (password.length < 6) {
      setErrorMessage("Password must be at least 6 characters.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          displayName: fullName.trim(),
        },
      },
    });
    setBusy(false);

    if (error) {
      setErrorMessage(error.message);
      return;
    }
    if (organization.trim()) {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user?.id;
      if (userId) {
        const { error: profileError } = await supabase
          .from("profiles")
          .update({ organization: organization.trim() })
          .eq("id", userId);
        if (profileError) {
          console.warn(
            "[auth] Account created, but organization profile update failed:",
            profileError.message,
          );
        }
      }
    }
    toast.success("Account created", {
      description: "Welcome to LabSync.",
    });
    navigate({ to: redirectTarget as "/" });
  }

  async function handleDemoLogin(demoEmail: string, demoPassword: string, label: string) {
    setErrorMessage(null);
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: demoEmail,
      password: demoPassword,
    });
    setBusy(false);
    if (error) {
      setErrorMessage(error.message);
      return;
    }
    toast.success(`Signed in as ${label}`);
    navigate({ to: redirectTarget as "/" });
  }

  async function handleGoogleAuth() {
    setErrorMessage(null);
    if (isMockSupabase) {
      setErrorMessage("Google sign-in is only available when connected to Supabase.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}${redirectTarget}`,
      },
    });
    if (error) {
      setBusy(false);
      setErrorMessage(error.message);
    }
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[440px_1fr]">
      <aside className="hidden flex-col justify-between bg-[#26352F] p-10 text-slate-100 lg:flex">
        <div>
          <Link to="/" aria-label="Return to LabSync directory">
            <LabSyncLogo variant="primary" surface="dark" size="md" showTagline />
          </Link>

          <div className="mt-14 space-y-6">
            <h1 className="text-2xl font-semibold leading-snug tracking-tight text-white">
              Verified access to institutional research infrastructure.
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              Sign in to view institutional tier rates, reserve live instrument windows, and track
              your sample processing status from submission to report delivery.
            </p>

            <ul className="space-y-3.5 pt-2 text-sm text-slate-200">
              {[
                "Live slot availability across partner research labs",
                "Server-verified pricing by researcher, startup, and industry tier",
                "Role-based facility approvals and maintenance scheduling",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#D6A17E]"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-white/10 pt-6 text-xs text-slate-400">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Protected by Supabase Auth and Row Level Security.</span>
        </div>
      </aside>

      <main className="flex flex-col justify-center px-6 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Discover
            </Link>
            <div className="lg:hidden">
              <LabSyncLogo variant="horizontal" size="sm" />
            </div>
          </div>

          <div className="panel p-6 sm:p-8">
            <Tabs
              value={tab}
              onValueChange={(v) => {
                setTab(v as "signin" | "signup");
                setErrorMessage(null);
              }}
            >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="signin">Sign in</TabsTrigger>
                <TabsTrigger value="signup">Create account</TabsTrigger>
              </TabsList>

              {errorMessage && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 px-3.5 py-2.5 text-xs font-medium text-destructive"
                >
                  {errorMessage}
                </div>
              )}

              <TabsContent value="signin" className="mt-5">
                <GoogleAuthSection onClick={handleGoogleAuth} disabled={busy} />
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="signin-email">Institutional or work email</Label>
                    <Input
                      id="signin-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="researcher@institution.edu"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="signin-password">Password</Label>
                    <Input
                      id="signin-password"
                      type="password"
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                    />
                  </div>

                  <Button type="submit" className="w-full" disabled={busy}>
                    {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                    Sign in
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="signup" className="mt-5">
                <GoogleAuthSection onClick={handleGoogleAuth} disabled={busy} />
                <form onSubmit={handleSignUp} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="signup-name">Full name</Label>
                    <Input
                      id="signup-name"
                      type="text"
                      autoComplete="name"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Dr. Arjun Rao"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="signup-org">Institution / Organization (optional)</Label>
                    <Input
                      id="signup-org"
                      type="text"
                      autoComplete="organization"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="IIT Bombay"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="signup-email">Email</Label>
                    <Input
                      id="signup-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="researcher@institution.edu"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="signup-password">Password</Label>
                    <Input
                      id="signup-password"
                      type="password"
                      autoComplete="new-password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                    />
                  </div>

                  <Button type="submit" className="w-full" disabled={busy}>
                    {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                    Create LabSync account
                  </Button>
                </form>
              </TabsContent>
            </Tabs>

            <div className="mt-6 border-t border-border pt-5">
              <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {isMockSupabase ? "Local Demo Mode Accounts" : "Quick Demo Accounts"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Sign in instantly as a Customer, Faculty / Institute manager, or Admin (manages
                both):
              </p>
              <div className="mt-3 grid gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    handleDemoLogin("customer@labsync.dev", "password123", "Arjun Rao (Customer)")
                  }
                  className="justify-start gap-2"
                >
                  <FlaskConical className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span>Customer Demo</span>
                  <span className="ml-auto font-mono text-[10px] text-muted-foreground">
                    customer@labsync.dev
                  </span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    handleDemoLogin(
                      "faculty@labsync.dev",
                      "password123",
                      "Dr. Meera Nair (Faculty / Institute)",
                    )
                  }
                  className="justify-start gap-2"
                >
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span>Faculty / Institute Demo</span>
                  <span className="ml-auto font-mono text-[10px] text-muted-foreground">
                    faculty@labsync.dev
                  </span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    handleDemoLogin("admin@labsync.dev", "password123", "Priya Sharma (Admin)")
                  }
                  className="justify-start gap-2"
                >
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span>Admin Demo (All Access)</span>
                  <span className="ml-auto font-mono text-[10px] text-muted-foreground">
                    admin@labsync.dev
                  </span>
                </Button>
              </div>
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-muted-foreground">
            By continuing, you agree to the{" "}
            <Link to="/terms" className="text-primary underline-offset-4 hover:underline">
              Terms &amp; Conditions
            </Link>{" "}
            and{" "}
            <Link to="/privacy" className="text-primary underline-offset-4 hover:underline">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </main>
    </div>
  );
}

function GoogleAuthSection({ onClick, disabled }: { onClick: () => void; disabled: boolean }) {
  return (
    <div className="mb-4">
      <Button
        type="button"
        variant="outline"
        className="w-full gap-2.5"
        onClick={onClick}
        disabled={disabled}
      >
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            fill="#EA4335"
          />
        </svg>
        Continue with Google
      </Button>

      <div className="relative my-4">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
          <span className="bg-card px-2.5 text-muted-foreground">or continue with email</span>
        </div>
      </div>
    </div>
  );
}
