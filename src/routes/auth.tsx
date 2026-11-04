import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { KeyRound, LogIn, Sparkles, UserRound } from "lucide-react";
import { pageMeta } from "@/lib/seo";
import { PageHeader, Section } from "@/components/club/Bits";
import { PixelRobot } from "@/components/club/Art";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { getSetupStatus, setupFirstTeacher } from "@/lib/accounts.functions";
import { MIN_PASSWORD, canEditContent, isValidPassword, isValidUsername, ROLE_LABEL, mainRole, type ClubRole } from "@/lib/accounts";

function safeRedirect(v: unknown): string | undefined {
  return typeof v === "string" && v.startsWith("/") && !v.startsWith("//") ? v : undefined;
}

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>) => ({ redirect: safeRedirect(s["redirect"]) }),
  head: () => pageMeta("Sign in", "Club members sign in with their username: the teacher, mentors and Class 4C explorers."),
  component: AuthPage,
});

function AuthPage() {
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const auth = useAuth();
  const statusFn = useServerFn(getSetupStatus);
  const status = useQuery({ queryKey: ["setup-status"], queryFn: () => statusFn() });
  const [mode, setMode] = useState<"signin" | "setup">("signin");

  const goHome = async () => {
    const { data: u } = await supabase.auth.getUser();
    const { data } = await supabase.from("user_roles").select("role").eq("user_id", u.user?.id ?? "");
    const roles = (data ?? []).map((r) => r.role as ClubRole);
    await navigate({ to: redirect ?? (canEditContent(roles) ? "/teacher" : "/me") });
  };

  if (auth.ready && auth.userId) {
    const role = mainRole(auth.roles);
    return (
      <>
        <PageHeader eyebrow="🔑 Sign in" emoji="👋" title="You're signed in!" />
        <Section>
          <div className="card-fun mx-auto max-w-md p-8 text-center">
            <p className="text-lg">
              Hi <strong>{auth.profile?.display_name ?? "explorer"}</strong>
              {role && <> · {ROLE_LABEL[role]}</>}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {canEditContent(auth.roles) && (
                <Button asChild>
                  <Link to="/teacher">Teacher page</Link>
                </Button>
              )}
              <Button asChild variant={canEditContent(auth.roles) ? "outline" : "default"}>
                <Link to="/me">My page</Link>
              </Button>
              <Button variant="ghost" onClick={() => void auth.signOut()}>
                Sign out
              </Button>
            </div>
          </div>
        </Section>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="🔑 Sign in"
        emoji="🚀"
        title={mode === "setup" ? "Set up the teacher account" : "Club sign in"}
        intro={
          mode === "setup"
            ? "This only works once. The first account becomes the teacher, who then makes accounts for mentors and explorers."
            : "Explorers, mentors and the teacher sign in with the username and password the teacher gave them."
        }
      />
      <Section>
        <div className="mx-auto grid max-w-4xl items-center gap-10 md:grid-cols-[1fr_240px]">
          <div className="card-fun p-6 sm:p-8">
            {mode === "signin" ? (
              <SignInForm onDone={goHome} />
            ) : (
              <SetupForm
                onDone={async () => {
                  await status.refetch();
                  await goHome();
                }}
              />
            )}
            {status.data?.needsSetup && (
              <p className="mt-6 rounded-2xl bg-fun-amber-soft p-4 text-sm font-semibold text-fun-amber-ink">
                {mode === "signin" ? (
                  <>
                    No teacher account yet.{" "}
                    <button type="button" className="underline" onClick={() => setMode("setup")}>
                      Set up the teacher account
                    </button>
                  </>
                ) : (
                  <button type="button" className="underline" onClick={() => setMode("signin")}>
                    Back to sign in
                  </button>
                )}
              </p>
            )}
            <p className="mt-6 text-sm text-muted-foreground">
              Forgot your password? Ask your teacher to set a new one for you.
            </p>
          </div>
          <PixelRobot className="mx-auto hidden h-56 w-56 animate-float md:block" waving />
        </div>
      </Section>
    </>
  );
}

function SignInForm({ onDone }: { onDone: () => Promise<void> }) {
  const { signIn } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!username.trim() || !password) return setError("Please type your username and password.");
    setBusy(true);
    const err = await signIn(username, password);
    if (err) {
      setError(err);
      setBusy(false);
      return;
    }
    await onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <div className="space-y-2">
        <Label htmlFor="username" className="flex items-center gap-2 text-base font-bold">
          <UserRound className="h-4 w-4" aria-hidden="true" /> Username
        </Label>
        <Input id="username" autoComplete="username" autoCapitalize="none" value={username} onChange={(e) => setUsername(e.target.value)} maxLength={24} className="h-12 text-base" placeholder="e.g. soha.s" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password" className="flex items-center gap-2 text-base font-bold">
          <KeyRound className="h-4 w-4" aria-hidden="true" /> Password
        </Label>
        <Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} maxLength={72} className="h-12 text-base" />
      </div>
      {error && (
        <p role="alert" className="rounded-xl bg-destructive/10 p-3 font-semibold text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={busy}>
        <LogIn className="h-5 w-5" aria-hidden="true" /> {busy ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}

function SetupForm({ onDone }: { onDone: () => Promise<void> }) {
  const setupFn = useServerFn(setupFirstTeacher);
  const { signIn } = useAuth();
  const [name, setName] = useState("Miss Sana Kashif");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return setError("Please add the teacher's name.");
    if (!isValidUsername(username)) return setError("Usernames need 3–24 letters or numbers (dots and dashes are fine).");
    if (!isValidPassword(password)) return setError(`Passwords need at least ${MIN_PASSWORD} characters.`);
    setBusy(true);
    try {
      await setupFn({ data: { username, displayName: name, password } });
      const err = await signIn(username, password);
      if (err) throw new Error(err);
      await onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not set up the account.");
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <div className="space-y-2">
        <Label htmlFor="t-name" className="text-base font-bold">Teacher's name</Label>
        <Input id="t-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className="h-12 text-base" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="t-user" className="text-base font-bold">Choose a username</Label>
        <Input id="t-user" autoCapitalize="none" value={username} onChange={(e) => setUsername(e.target.value)} maxLength={24} className="h-12 text-base" placeholder="e.g. miss.sana" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="t-pass" className="text-base font-bold">Choose a password</Label>
        <Input id="t-pass" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} maxLength={72} className="h-12 text-base" />
        <p className="text-sm text-muted-foreground">At least {MIN_PASSWORD} characters. Keep it private.</p>
      </div>
      {error && (
        <p role="alert" className="rounded-xl bg-destructive/10 p-3 font-semibold text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={busy}>
        <Sparkles className="h-5 w-5" aria-hidden="true" /> {busy ? "Setting up…" : "Create teacher account"}
      </Button>
    </form>
  );
}
