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
- All club content (people, roster, days, awards, photos, playground cards) lives in `src/lib/club-data.ts`; pages only render it — keeps edits in one place.
- The Pixel helper is an offline keyword matcher (`src/lib/helper.ts`) with no network calls — child-safe and predictable.
- Each sidebar section is its own route file; the shared top bar, sidebar, footer and helper wrap `<Outlet />` via `SiteLayout` in `__root.tsx`.
- Rules the user cares about (roster count, no student IDs, Day 6 placeholder, helper answers, prompt scoring) are covered in `src/test/club-rules.test.ts`.
