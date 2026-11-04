// Account rules shared by the browser and the server. No network calls here.

export type ClubRole = "teacher" | "mentor" | "student";

export const ROLE_LABEL: Record<ClubRole, string> = {
  teacher: "Teacher",
  mentor: "Mentor",
  student: "Explorer",
};

export const ROLE_EMOJI: Record<ClubRole, string> = {
  teacher: "🍎",
  mentor: "🧑‍🏫",
  student: "🧒",
};

// Children sign in with a username only, so every account uses a private,
// made-up address that never receives email.
const LOGIN_DOMAIN = "mathblogclub.local";

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ".").replace(/[^a-z0-9._-]/g, "");
}

export function isValidUsername(raw: string): boolean {
  return /^[a-z0-9][a-z0-9._-]{2,23}$/.test(normalizeUsername(raw));
}

export function usernameToEmail(raw: string): string {
  return `${normalizeUsername(raw)}@${LOGIN_DOMAIN}`;
}

export const MIN_PASSWORD = 6;

export function isValidPassword(pw: string): boolean {
  return pw.length >= MIN_PASSWORD && pw.length <= 72;
}

/** Teacher and mentors can edit club content and open the teacher page. */
export function canEditContent(roles: readonly ClubRole[]): boolean {
  return roles.includes("teacher") || roles.includes("mentor");
}

/** Only the teacher can create, reset or remove accounts. */
export function canManageAccounts(roles: readonly ClubRole[]): boolean {
  return roles.includes("teacher");
}

/** Which roles a teacher may hand out when creating an account. */
export const CREATABLE_ROLES: ClubRole[] = ["student", "mentor"];

export function mainRole(roles: readonly ClubRole[]): ClubRole | null {
  if (roles.includes("teacher")) return "teacher";
  if (roles.includes("mentor")) return "mentor";
  if (roles.includes("student")) return "student";
  return null;
}
