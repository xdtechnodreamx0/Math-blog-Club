import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { usernameToEmail, type ClubRole } from "@/lib/accounts";

type Profile = { id: string; username: string; display_name: string };

type AuthState = {
  ready: boolean;
  userId: string | null;
  profile: Profile | null;
  roles: ClubRole[];
  signIn: (username: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<ClubRole[]>([]);

  const load = useCallback(async (id: string | null) => {
    setUserId(id);
    if (!id) {
      setProfile(null);
      setRoles([]);
      setReady(true);
      return;
    }
    const [p, r] = await Promise.all([
      supabase.from("profiles").select("id, username, display_name").eq("id", id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", id),
    ]);
    setProfile(p.data ?? null);
    setRoles((r.data ?? []).map((x) => x.role as ClubRole));
    setReady(true);
  }, []);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION" || event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        // Defer so the auth client finishes its own work before we query.
        setTimeout(() => void load(session?.user.id ?? null), 0);
      }
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      void router.invalidate();
      if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
    });
    return () => sub.subscription.unsubscribe();
  }, [load, router, queryClient]);

  const signIn = useCallback(async (username: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email: usernameToEmail(username), password });
    if (!error) return null;
    if (/invalid/i.test(error.message)) return "That username or password doesn't match. Please try again.";
    return "Sign-in didn't work right now. Please try again.";
  }, []);

  const signOut = useCallback(async () => {
    await queryClient.cancelQueries();
    queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== "club-content" });
    await supabase.auth.signOut();
    await router.navigate({ to: "/auth", search: { redirect: undefined }, replace: true });
  }, [queryClient, router]);

  return <AuthContext.Provider value={{ ready, userId, profile, roles, signIn, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
