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
- Accounts are username-only: `usernameToEmail` maps to a private non-deliverable address, public signup is disabled, and accounts are created only by server functions (first teacher via one-time setup, others by the teacher) — children never need an email.
- Roles live in `user_roles` (teacher, mentor, student); staff = teacher or mentor via `is_staff()` in RLS; only the teacher manages accounts. Signed-in pages live under `src/routes/_authenticated/`.
- Club photo uploads go to the private `club-photos` bucket (public buckets are blocked by workspace policy); the browser makes short-lived signed links.
- The Pixel helper is an offline keyword matcher (`src/lib/helper.ts`) with no network calls — child-safe and predictable.
- Each sidebar section is its own route file; the shared top bar, sidebar, footer and helper wrap `<Outlet />` via `SiteLayout` in `__root.tsx`.
- Rules the user cares about (roster count, no student IDs, Day 6 placeholder, helper answers, prompt scoring) are covered in `src/test/club-rules.test.ts`; sign-in and permission rules in `src/test/accounts.test.ts`.
