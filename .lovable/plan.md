# Math Blog Club — Big Upgrade from the new zip

Everything new in the updated zip, plus fixes and a much smarter Pixel helper.

## 1. Team Projects section (new page)
- New "Team Projects" page in the sidebar, introduced as "Websites made by our team".
- Cards for the 4 live sites (math-bloom-champions, estimation-game-time, math-block-magic, numbers-games-and-glory). Each card has a short looping video preview recorded from the real site, a description, and an "Open website" button.
- The 3 handmade pages from the zip (Math Lavender, Math Fun, the first Math Blog Club page) are hosted inside the site. Each gets a video preview and a "Play it here" button.
- Lavanya's Maths Block Club gets a feature card using the description from her notes, credited to "Peer Educator: Lavanya".
- No other maker names are added, since none were given.

## 2. Learning Path with levels (new page)
- Five levels: Beginner, Explorer, Builder, Pro, Professional. Each level has 3–4 short lessons and a challenge quiz about prompts, AI safety, and the math from the club days.
- Finishing every lesson in a level unlocks a certificate. Each certificate shows the explorer's full name, the level and date, their top emoji, and is signed by Miss Sana Kashif.
- Certificates are saved to the explorer's Credentials shelf and can be printed.

## 3. Progress, luck and emojis
- Every finished challenge raises "luck". Higher luck gives better odds of rare emojis in an emoji draw, from common to legendary.
- Each explorer has a detailed progress report: path completed, current level, challenges done, score, certificates with small pictures, the emoji collection, and their top emoji shown at the top.
- Pixel writes a short description for each explorer and rewrites it whenever their progress changes.
- New Rankings page with two boards: Overall progress and Best emoji. Anyone, including visitors, can see it, as you chose.

## 4. One class chat
- One chat room for signed-in members only, with live updates. Visitors can't see it.
- The teacher and admin can delete any message, and mentors can hide messages.
- Messages are short and get a simple bad-word check.

## 5. Smarter Pixel helper
- Pixel becomes a real AI that answers any kid-friendly question in plain words, beyond the website and the ready-made choices.
- Pixel knows the whole site: days, people, roster names, projects, levels, and the signed-in explorer's own progress.
- Child-safe rules stay: kind, short answers, no personal details, it refuses unsafe topics, and no links to outside AI tools.
- If the AI is unavailable, Pixel falls back to the current offline answers.

## 6. New photos and fixes
- The 4 new club photos (Oct 8 and Nov 5) are added to Photos.
- The teacher's private planning notes from the PDF are removed from public view.
- Leftover items from the original brief are finished: the animated Journey line, swiping in Weak vs Strong, a backup picture when a photo fails, and focus return after closing pop-ups.
- Salman's founder badge gets his name on phones in a compact form.
- Every page is checked on desktop and phone.

## 7. Publish
- After everything passes, I'll run the security check, publish, and test sign-in on the public site, as you asked.

## Technical details
- New Cloud tables: `level_progress`, `challenge_results`, `certificates`, `emoji_collection`, `explorer_summary` (AI description + luck + score), and `chat_messages` (with realtime). Each table gets grants and RLS: owners write their own rows, and staff can read them. A public ranking view shows only names, scores and top emojis, so it never exposes IDs.
- The AI runs through a server function using the Lovable AI Gateway (default model), with a child-safety system prompt and site context built from `club-data.ts` and the user's progress. Requests are rate-limited, and Pixel falls back to `helper.ts` when the AI fails.
- Video previews are recorded with Playwright plus ffmpeg as short muted WebM/MP4 loops, uploaded as assets, and played with autoplay/muted/loop/playsinline. They respect reduced-motion with a poster image.
- The handmade HTML pages are served from `public/projects/` in a sandboxed frame.
- Tests are added for luck odds, level unlock rules, certificate fields, and ranking order.
