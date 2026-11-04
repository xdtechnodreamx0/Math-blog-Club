import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { KeyRound, Send, Trash2, UserPlus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { createClubAccount, removeClubAccount, resetClubPassword } from "@/lib/accounts.functions";
import { CREATABLE_ROLES, MIN_PASSWORD, ROLE_EMOJI, ROLE_LABEL, isValidPassword, isValidUsername, mainRole, normalizeUsername, type ClubRole } from "@/lib/accounts";
import { useAuth } from "@/hooks/use-auth";
import { Panel } from "@/components/teacher/ContentEditors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Account = { id: string; username: string; display_name: string; role: ClubRole | null };

function useAccounts() {
  return useQuery({
    queryKey: ["accounts"],
    queryFn: async (): Promise<Account[]> => {
      const [p, r] = await Promise.all([
        supabase.from("profiles").select("id, username, display_name").order("display_name"),
        supabase.from("user_roles").select("user_id, role"),
      ]);
      if (p.error) throw p.error;
      return (p.data ?? []).map((x) => ({
        ...x,
        role: mainRole((r.data ?? []).filter((y) => y.user_id === x.id).map((y) => y.role as ClubRole)),
      }));
    },
  });
}

/* ---------------- Accounts ---------------- */

export function AccountsManager() {
  const qc = useQueryClient();
  const { userId } = useAuth();
  const accounts = useAccounts();
  const createFn = useServerFn(createClubAccount);
  const resetFn = useServerFn(resetClubPassword);
  const removeFn = useServerFn(removeClubAccount);

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"student" | "mentor">("student");
  const [resetFor, setResetFor] = useState<string | null>(null);
  const [newPw, setNewPw] = useState("");

  const suggested = normalizeUsername(name.trim().split(/\s+/).slice(0, 2).join(".")).slice(0, 24);
  const finalUsername = username || suggested;

  const create = useMutation({
    mutationFn: () => createFn({ data: { displayName: name, username: finalUsername, password, role } }),
    onSuccess: (res) => {
      toast.success(`Account made! Username: ${res.username}`);
      setName("");
      setUsername("");
      setPassword("");
      void qc.invalidateQueries({ queryKey: ["accounts"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not create the account."),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return void toast.error("Please add the person's name.");
    if (!isValidUsername(finalUsername)) return void toast.error("Usernames need 3–24 letters or numbers (dots and dashes are fine).");
    if (!isValidPassword(password)) return void toast.error(`Passwords need at least ${MIN_PASSWORD} characters.`);
    create.mutate();
  };

  const reset = async (id: string) => {
    if (!isValidPassword(newPw)) return void toast.error(`Passwords need at least ${MIN_PASSWORD} characters.`);
    try {
      await resetFn({ data: { userId: id, password: newPw } });
      toast.success("New password set");
      setResetFor(null);
      setNewPw("");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not change the password.");
    }
  };

  const remove = async (a: Account) => {
    if (!window.confirm(`Remove the account for ${a.display_name}? Their saved prompts are removed too.`)) return;
    try {
      await removeFn({ data: { userId: a.id } });
      toast.success("Account removed");
      void qc.invalidateQueries({ queryKey: ["accounts"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not remove the account.");
    }
  };

  return (
    <Panel title="Accounts" intro="Make a username and password for each explorer or mentor, then give it to them on paper. No email is needed.">
      <form onSubmit={submit} className="grid gap-4 rounded-2xl bg-muted/50 p-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="ac-name">Name shown on their page</Label>
          <Input
            id="ac-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            placeholder="e.g. Soha Salman"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ac-user">Username</Label>
          <Input id="ac-user" autoCapitalize="none" value={username} onChange={(e) => setUsername(normalizeUsername(e.target.value))} maxLength={24} placeholder={suggested || "e.g. soha.salman"} />
          {!username && suggested && <p className="text-xs text-muted-foreground">Leave empty to use “{suggested}”.</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="ac-pass">Password</Label>
          <Input id="ac-pass" value={password} onChange={(e) => setPassword(e.target.value)} maxLength={72} placeholder={`At least ${MIN_PASSWORD} characters`} autoComplete="off" />
        </div>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Role</legend>
          <div className="flex gap-2">
            {CREATABLE_ROLES.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={role === r}
                onClick={() => setRole(r as "student" | "mentor")}
                className={`h-9 rounded-full border-2 px-4 text-sm font-bold ${role === r ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`}
              >
                {ROLE_EMOJI[r]} {ROLE_LABEL[r]}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="sm:col-span-2">
          <Button type="submit" disabled={create.isPending}>
            <UserPlus className="h-4 w-4" /> {create.isPending ? "Making account…" : "Make account"}
          </Button>
        </div>
      </form>

      <div className="mt-6 overflow-x-auto rounded-2xl border">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted/60">
            <tr>
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Username</th>
              <th className="px-4 py-2">Role</th>
              <th className="px-4 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {accounts.isLoading && (
              <tr>
                <td colSpan={4} className="px-4 py-4 text-muted-foreground">Loading…</td>
              </tr>
            )}
            {accounts.data?.map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-2 font-semibold">{a.display_name}</td>
                <td className="px-4 py-2 font-mono">{a.username}</td>
                <td className="px-4 py-2">{a.role ? `${ROLE_EMOJI[a.role]} ${ROLE_LABEL[a.role]}` : "—"}</td>
                <td className="px-4 py-2">
                  {resetFor === a.id ? (
                    <div className="flex items-center justify-end gap-2">
                      <Input value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="New password" aria-label={`New password for ${a.display_name}`} className="h-8 w-40" autoComplete="off" />
                      <Button size="sm" onClick={() => void reset(a.id)}>Set</Button>
                      <Button size="sm" variant="ghost" onClick={() => setResetFor(null)}>Cancel</Button>
                    </div>
                  ) : (
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => { setResetFor(a.id); setNewPw(""); }} aria-label={`New password for ${a.display_name}`}>
                        <KeyRound className="h-4 w-4" />
                      </Button>
                      {a.id !== userId && (
                        <Button size="sm" variant="ghost" onClick={() => void remove(a)} aria-label={`Remove ${a.display_name}`}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

/* ---------------- Private staff notes ---------------- */

export function StaffNotes() {
  const qc = useQueryClient();
  const { profile } = useAuth();
  const [body, setBody] = useState("");
  const notes = useQuery({
    queryKey: ["staff-notes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("staff_notes").select("id, body, author_name, author_id, created_at").order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return data;
    },
  });
  const { userId, roles } = useAuth();

  const add = async (e: FormEvent) => {
    e.preventDefault();
    const text = body.trim();
    if (!text) return;
    const { error } = await supabase.from("staff_notes").insert({ body: text, author_name: profile?.display_name ?? "Staff", ...(userId ? { author_id: userId } : {}) });
    if (error) return void toast.error("Could not save the note.");
    setBody("");
    void qc.invalidateQueries({ queryKey: ["staff-notes"] });
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("staff_notes").delete().eq("id", id);
    if (error) return void toast.error("Could not remove the note.");
    void qc.invalidateQueries({ queryKey: ["staff-notes"] });
  };

  return (
    <Panel title="Private notes" intro="Only the teacher and mentors can see these. Use them for reminders and planning.">
      <form onSubmit={add} className="space-y-3">
        <Label htmlFor="sn-body" className="sr-only">New note</Label>
        <Textarea id="sn-body" value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} rows={3} placeholder="e.g. Bring extra crayons on Day 8" />
        <Button type="submit">
          <Send className="h-4 w-4" /> Add note
        </Button>
      </form>
      <ul className="mt-6 space-y-3">
        {notes.data?.length === 0 && <li className="text-muted-foreground">No notes yet.</li>}
        {notes.data?.map((n) => (
          <li key={n.id} className="rounded-2xl bg-muted/50 p-4">
            <p className="whitespace-pre-line">{n.body}</p>
            <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
              <span>
                {n.author_name} · {new Date(n.created_at).toLocaleDateString()}
              </span>
              {(n.author_id === userId || roles.includes("teacher")) && (
                <button type="button" onClick={() => void remove(n.id)} className="font-bold underline">
                  Remove
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/* ---------------- Explorers' prompt notebooks ---------------- */

export function PromptNotebooks() {
  const accounts = useAccounts();
  const prompts = useQuery({
    queryKey: ["all-prompts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("student_prompts").select("id, user_id, prompt, stars, created_at").order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return data;
    },
  });
  const nameOf = (id: string) => accounts.data?.find((a) => a.id === id)?.display_name ?? "Explorer";

  return (
    <Panel title="Prompt notebooks" intro="Prompts the explorers saved on their own page, newest first.">
      <ul className="space-y-3">
        {prompts.data?.length === 0 && <li className="text-muted-foreground">No saved prompts yet.</li>}
        {prompts.data?.map((p) => (
          <li key={p.id} className="rounded-2xl bg-muted/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-bold">{nameOf(p.user_id)}</span>
              <span aria-label={`${p.stars} of 6 stars`}>{"⭐".repeat(p.stars) || "—"}</span>
            </div>
            <p className="mt-1">{p.prompt}</p>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
