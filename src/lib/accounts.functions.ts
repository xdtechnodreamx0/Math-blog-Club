import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { CREATABLE_ROLES, MIN_PASSWORD, isValidUsername, normalizeUsername, usernameToEmail } from "@/lib/accounts";

const username = z.string().trim().refine(isValidUsername, "Usernames need 3–24 letters or numbers.");
const password = z.string().min(MIN_PASSWORD, `Passwords need at least ${MIN_PASSWORD} characters.`).max(72);
const displayName = z.string().trim().min(1, "Please add a name.").max(60);

async function teacherExists() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { count, error } = await supabaseAdmin
    .from("user_roles")
    .select("id", { count: "exact", head: true })
    .eq("role", "teacher");
  if (error) throw new Error("Could not check the club accounts.");
  return (count ?? 0) > 0;
}

async function createAccount(input: { username: string; displayName: string; password: string; role: "teacher" | "mentor" | "student" }) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const uname = normalizeUsername(input.username);
  const { data: taken } = await supabaseAdmin.from("profiles").select("id").eq("username", uname).maybeSingle();
  if (taken) throw new Error("That username is already taken. Try another one.");

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email: usernameToEmail(uname),
    password: input.password,
    email_confirm: true,
    user_metadata: { username: uname, display_name: input.displayName },
  });
  if (error || !data.user) throw new Error(error?.message ?? "Could not create the account.");
  const id = data.user.id;

  const { error: pErr } = await supabaseAdmin.from("profiles").insert({ id, username: uname, display_name: input.displayName });
  const { error: rErr } = pErr ? { error: pErr } : await supabaseAdmin.from("user_roles").insert({ user_id: id, role: input.role });
  if (pErr || rErr) {
    await supabaseAdmin.auth.admin.deleteUser(id);
    throw new Error("Could not finish creating the account.");
  }
  return { id, username: uname };
}

async function assertTeacher(supabase: { rpc: (fn: "has_role", args: { _user_id: string; _role: "teacher" }) => PromiseLike<{ data: boolean | null }> }, userId: string) {
  const { data } = await supabase.rpc("has_role", { _user_id: userId, _role: "teacher" });
  if (!data) throw new Error("Only the teacher can manage accounts.");
}

/** Public: tells the sign-in page whether the first teacher account still needs creating. */
export const getSetupStatus = createServerFn({ method: "GET" }).handler(async () => {
  try {
    return { needsSetup: !(await teacherExists()) };
  } catch {
    return { needsSetup: false };
  }
});

/** Public, but only works once: creates the very first teacher account. */
export const setupFirstTeacher = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ username, displayName, password }).parse(input))
  .handler(async ({ data }) => {
    if (await teacherExists()) throw new Error("The teacher account is already set up. Please sign in.");
    return createAccount({ ...data, role: "teacher" });
  });

export const createClubAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ username, displayName, password, role: z.enum(CREATABLE_ROLES as ["student", "mentor"]) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertTeacher(context.supabase, context.userId);
    return createAccount(data);
  });

export const resetClubPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid(), password }).parse(input))
  .handler(async ({ data, context }) => {
    await assertTeacher(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.updateUserById(data.userId, { password: data.password });
    if (error) throw new Error("Could not change the password.");
    return { ok: true };
  });

export const removeClubAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertTeacher(context.supabase, context.userId);
    if (data.userId === context.userId) throw new Error("You can't remove your own teacher account.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("student_prompts").delete().eq("user_id", data.userId);
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.userId);
    if (error) throw new Error("Could not remove the account.");
    return { ok: true };
  });
