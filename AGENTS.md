<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Project rules
- Built-in club content (people, roster, days, awards, photos, playground cards) lives in `src/lib/club-data.ts`; teacher-editable parts (day notes, award winners, roster, uploaded photos) live in Cloud tables and are merged over it via `getClubContent` + `src/lib/club-merge.ts` — pages still work if the database is empty.
- Sign-in goes through server functions in `src/lib/accounts.functions.ts`: the private `club_logins` table (service-role only) holds one slot per staff person and per roster explorer, bcrypt password hashes for staff, the explorer's chosen username and a `signed_in` lock; the server checks it, then issues a normal session for a hidden auth user with a fresh random secret — public signup stays disabled and no child needs an email or password.
- Roles live in `user_roles` (admin, teacher, mentor, student); what each role may do is the `POWERS` map in `src/lib/accounts.ts`, mirrored by RLS (`is_staff()` = mentor/teacher/admin, `is_lead()` = teacher/admin) and re-checked in every privileged server function. Signed-in pages live under `src/routes/_authenticated/`.
- Club photo uploads go to the private `club-photos` bucket (public buckets are blocked by workspace policy); the browser makes short-lived signed links.
- Pixel answers through a public server function (`src/lib/pixel.functions.ts` → `pixel-ai.server.ts`, Lovable AI Gateway) with a child-safety system prompt and site facts; the offline matcher in `src/lib/helper.ts` is the fallback whenever AI fails.
- Learning Path progress, scores, luck, emoji draws and certificates are written only by authed server functions in `src/lib/learning.functions.ts` (service role, grades answers server-side); rankings are read publicly via the `public_rankings()` function, which exposes names, scores and emojis only.
- The class chat (`chat_messages`, realtime) is members-only; a trigger fills author name/role; mentors can hide, teacher/admin can delete; `src/lib/chat-filter.ts` blocks unkind words, numbers, emails and links.
- Each sidebar section is its own route file; the shared top bar, sidebar, footer and helper wrap `<Outlet />` via `SiteLayout` in `__root.tsx`.
- Rules the user cares about (roster count, no student IDs, Day 6 placeholder, helper answers, prompt scoring) are covered in `src/test/club-rules.test.ts`; sign-in and permission rules in `src/test/accounts.test.ts`.
- Site looks (Day/Night/Party/Study) are `data-mode` on `<html>`, set before paint by `MODE_BOOT_SCRIPT` and saved in localStorage; each mode only overrides the design tokens in `src/styles.css`, and Study mode hides `.decor` and stops animation.
