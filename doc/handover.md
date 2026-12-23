# Command My Wear · Next chat

## Paste into the next chat

> Continue Command My Wear in this repo. Follow AGENTS.md and read doc/README.md, doc/milestones.md, doc/master-prompt.md and doc/handover.md. Check the current branch and recent changes. Start with the next unfinished wardrobe validation task. Use isolated sample data, share screenshots of visible changes, update the docs and push verified work. Leave my browser and real wardrobe untouched. Ask before deploying to production.

## Where to resume

The [M1.5 release](https://github.com/harrrilan/command-my-wear/commit/61d914aa9212e4f9998261b047fed25c4f4218ec) shipped to [Wardrobe](https://command-my-wear.vercel.app/#wardrobe) and [Settings](https://command-my-wear.vercel.app/#settings). This is a snapshot. Check [milestones](milestones.md), `git status -sb` and recent commits for newer work. Keep existing edits intact.

**Next priority is making the first real batch reliable.** M1 remains open. Start with the owner's latest feedback if available. Otherwise extend the isolated upload checks to exercise ten mixed sample pieces, interruption and retry. Verify that each readable original survives exactly once, saved categories persist and only unfinished pieces return to review. Check a light shirt, a dark print and a narrow strap for missing edges or changed details. Record fixture limitations. Then measure gallery responsiveness at 200 fixtures and sync time with mocked storage before recommending a full import.

### What still needs the owner

- Physical iPhone Safari capture and real fabric quality are unverified. The owner can try three to five pieces in their usual Safari profile. Use [the photo walkthrough](README.md#try-three-photos). Ask for observations or a screenshot if needed. Do not control their browser.
- Real passwordless login and private file access still need validation. A previous link redirected to localhost and email requests hit a rate limit. Check the correct project's redirect settings if it recurs. Never request a code or link. Avoid repeated sends.
- A manual upload sends the **whole local wardrobe**, including original location metadata. Use disposable data in an isolated empty profile with automatic sync off, only with explicit permission. Check for an existing cloud copy before testing. Never clear the owner's site data or overwrite their wardrobe. See [W1–W3 and P1](evaluation.md). A passing mock does not establish live isolation or deletion. Bulk editing and archiving in the evaluation checklist are still targets.

## What already works

- **Add pieces** offers camera, library and batch selection. [Import](../src/Personal.tsx) stores originals in IndexedDB before on-device processing. Catalog removes the background, evens lighting and softens creases. The first hosted run fetches a roughly 44 MB model. Keep the original accessible. The owner prefers scripts and no paid AI calls.
- [Review](../src/Review.tsx) suggests color. The owner chooses category. Swiping browses, Keep & next saves, and Finish later leaves pending photos available while discarding unconfirmed field edits. Advanced adjustments live under Edit photo.
- [Settings](../src/Sync.tsx) holds account, storage and processing controls. [Sync](../src/cloud.ts) defaults to manual. Automatic sync requires per-browser consent and pauses on conflicts or local removal of cloud pieces. Browser profiles and origins have separate local wardrobes. Signing out leaves local data.
- [Today](../src/looks.ts) ranks up to three outfits using rules, preferences, weather and recent wear. Style, Saved, Calendar and [Travel](../src/Travel.tsx) are available. Trips stay local. Full sizing and shopping suggestions remain future work. Keep laundry management out of scope.

## Working agreement

Follow [AGENTS.md](../AGENTS.md) and the [master prompt](master-prompt.md). Use a subagent, update docs during work and push verified changes to GitHub. The last release approval covered M1.5 only. Obtain separate approval for the next production deployment. Keep private images, credentials, model files and generated screenshots out of the public repo.

Keep replies short. Give desktop and phone equal care. Preserve warm ivory, moss and Times-led typography. Share sample screenshots at visible UI milestones. Use isolated project test scripts. The owner asked to stop computer use in their own sessions.

## Verification

The M1.5 build and Chrome checks passed at release. Local coverage included 390, 768 and 1440 px layouts, photo edits, Weather and Travel. Hosted checks used a sample shirt and simulated Supabase for transfer, conflict and deletion safeguards. See [evaluation](evaluation.md) for coverage.

For local work check existing servers first. Use `npm run model` if the development model is missing. Start Vite with `npm run dev -- --host 127.0.0.1`. Run `CUTOUT=1 BASE_URL=http://127.0.0.1:5173 npm run check` and relevant suites such as `npm run sync`. For production-only model recovery checks, run `npm run build`, start `npm run preview -- --host 127.0.0.1` and run `node scripts/upload-check.mjs` against port 4173. Adjust BASE_URL if ports differ.
