import { describe, expect, it } from "vitest";
import { canEditContent, canManageAccounts, CREATABLE_ROLES, isValidPassword, isValidUsername, normalizeUsername, usernameToEmail } from "@/lib/accounts";
import { mergeDays, mergeWinners } from "@/lib/club-merge";
import { AWARDS, DAYS } from "@/lib/club-data";

describe("sign-in with a username only", () => {
  it("turns a username into a private login address, so no real email is needed", () => {
    expect(usernameToEmail("  Soha.Salman ")).toBe("soha.salman@mathblogclub.local");
  });
  it("cleans up usernames", () => {
    expect(normalizeUsername("Miss Sana")).toBe("miss.sana");
    expect(isValidUsername("ab")).toBe(false);
    expect(isValidUsername("soha.s")).toBe(true);
  });
  it("needs passwords of at least 6 characters", () => {
    expect(isValidPassword("12345")).toBe(false);
    expect(isValidPassword("123456")).toBe(true);
  });
});

describe("who can do what", () => {
  it("teacher and mentors can edit club content, explorers cannot", () => {
    expect(canEditContent(["teacher"])).toBe(true);
    expect(canEditContent(["mentor"])).toBe(true);
    expect(canEditContent(["student"])).toBe(false);
  });
  it("only the teacher manages accounts", () => {
    expect(canManageAccounts(["teacher"])).toBe(true);
    expect(canManageAccounts(["mentor"])).toBe(false);
    expect(canManageAccounts(["student"])).toBe(false);
  });
  it("the teacher can only hand out explorer and mentor accounts, never another teacher", () => {
    expect(CREATABLE_ROLES).toEqual(["student", "mentor"]);
  });
});

describe("teacher updates", () => {
  it("Day 6 stays a placeholder until the teacher adds notes", () => {
    expect(mergeDays(DAYS, []).find((d) => d.n === 6)?.placeholder).toBe(true);
    const day6 = mergeDays(DAYS, [{ day: 6, title: "Pit-stop day", notes: "We fixed our paper blueprints\nWe shared ideas" }]).find((d) => d.n === 6);
    expect(day6?.placeholder).toBe(false);
    expect(day6?.did).toEqual(["We fixed our paper blueprints", "We shared ideas"]);
  });
  it("award winners show only when the teacher enters them", () => {
    expect(mergeWinners(AWARDS, []).every((a) => a.winner === null)).toBe(true);
    const merged = mergeWinners(AWARDS, [{ award: "Best Teamwork", winner: "Team Rocket" }]);
    expect(merged.find((a) => a.title === "Best Teamwork")?.winner).toBe("Team Rocket");
    expect(merged.find((a) => a.title === "Best Presentation")?.winner).toBeNull();
  });
});
