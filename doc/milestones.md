# Production status

**M1.1 complete · M1.2 complete · M1.3 hosted processing live · M1.5 Wardrobe and Settings live · M2 in progress · [Hosted app](https://command-my-wear.vercel.app) · M1.4 live sign-in test pending · M3 first release live**

Git tracks main at https://github.com/harrrilan/command-my-wear. See [GitHub delivery rules](../AGENTS.md) for publishing and verification. The current deliverables are the [documentation set](README.md), [responsive identity study](identity.html) and [agent instructions](../AGENTS.md). The [prototype](../src/main.tsx) uses nine placeholder garment illustrations. Bookmarks and the daily choice persist in this browser. Personal pieces persist locally.

| Stage | State | Exit evidence required |
| --- | --- | --- |
| M0 · Product definition | Complete | Linked vision, UI direction, flows, technical proposal, prompt and evaluation plan |
| M1 · Wardrobe | In progress | Capture, review, save, edit and retrieve a private batch across devices. Pass W1–W3 and P1 |
| M2 · Daily stylist | In progress | Complete style discovery, choose, swap and log a look. Pass S1–S3 |
| M3 · Travel | First release live | Plan and revise a trip with a usable packing list. Pass T1 |
| M4 · Fit and shopping | Planned | Compare fit and wardrobe value with uncertainty. Pass F1 |

**First usable release target** — M1 and M2 together. Travel is available independently of sign-in.

## M1 delivery plan

| Step | State | Ready when |
| --- | --- | --- |
| M1.1 · Interactive prototype | Complete | Browse sample clothes in Wardrobe and switch between three sample looks in Today on desktop and phone. Check arrows, keyboard and swipe. |
| M1.2 · Local capture | Complete | Add one sample photo, correct its category and color, reload and edit the saved item. A photo alone is enough. |
| M1.3 · Batch processing | In progress | Process ten test photos locally, review cutouts, retry failures and keep originals. Check light, dark and patterned pieces with zero paid AI calls. |
| M1.4 · Private sync | In progress | Sign in, capture on a phone and review on desktop. Confirm isolation and deletion using test images before importing personal clothes. Run [W1–W3 and P1](evaluation.md). |
| M1.5 · Wardrobe experience | Live | Local layouts passed at 390, 768 and 1440px. Hosted upload and simulated sync checks passed. |

## Current sequence

1. Style Discovery and local pairing preferences (first release complete).
2. Local matching and explanation update complete. Wear history and calendar first release complete.
3. Weather dashboard complete. Travel released. Private sync validation still pending.
4. Check physical phone capture and real owner backup with a disposable piece. Keep cutouts optional.


## Change log

- [Next chat handover](handover.md) · Documented the M1.5 baseline, remaining checks and owner preferences. Local Markdown links verified. Documentation only. Next independent task is a ten-piece mixed import and recovery check using fixtures.

- M1.5 live · [Wardrobe](https://command-my-wear.vercel.app/#wardrobe) now offers Add pieces, on-device processing, resumable review and a compact editor. [Settings](https://command-my-wear.vercel.app/#settings) holds Catalog preferences and opt-in automatic sync. Manual transfer remains the default.
  - Local build, CUTOUT=1 checks, weather and travel passed. Review now stacks on phones after the initial layout squeezed the form beside the photo. The production test checks image position.
  - Hosted Chrome passed sample import, interrupted model recovery, cached processing, review and reload. Mocked Supabase checks on the hosted client covered round-trip photo bytes, consent, automatic updates, file reuse, conflict protection and manual approval for cloud removal. No personal photos or real account were used.
  - Next, check physical Safari capture, mixed fabrics and real owner sign-in and restore with a disposable item. Measure sync latency before importing the full wardrobe. Vite reports a main bundle over 500 kB minified.

- M1.3 hosted processing live · New imports use automatic Catalog processing with an opt-out. Wardrobe offers manual retry and the confirmed cloud upload path. Build and local regression checks passed at 390, 768 and 1440px. Production Chrome passed corrupt download recovery, model caching, automatic processing and simulated Supabase backup and restore of original and cutout bytes. Next, verify Safari on a physical phone, a mixed batch and a live owner backup with a disposable item.

- M1.3 · Catalog now defaults on new local cutouts. Existing settings unchanged. Build and CUTOUT=1 passed at 390, 768 and 1440px, including Studio override after reload. Next, verify a mixed batch of light, dark and patterned pieces. Hosted processing followed in the next update.

- M1.3 lighting and wrinkle correction implemented locally · Three reversible presets and Off. In one isolated JPG test, the lightness gap between two sampled fabric patches dropped from 49 to 3 levels with Studio. Catalog visibly softened body wrinkles. Some sleeve folds and edge fringe remain. Original bytes verified after reload. Build, synthetic tests, CUTOUT=1 at 390, 768 and 1440px, simulated sync and travel checks passed. No personal test images published. Next, check dark, light and patterned garments before broader adoption. Hosted segmentation remains pending.

- M1.3 isolated development test · A portrait JPEG imported upright via Add photos. Local cutout completed in about five seconds and survived reload. Original bytes matched. Sleeves and hem retained, minor edge fringe and a strong fabric shadow remained. No external photo transfer. Batch acceptance and hosted cutouts still pending. Next, repeat with side lighting.

- M3 first release · Travel and M2 rotation published to Vercel. Build, local sync simulation, and hosted travel and recommendation suites passed. Verified T1 with sample garments at 390, 768 and 1440px including preserved checks after shoe swaps, a dinner, a pinned jacket and partial or failed simulated forecasts. Live Kyoto forecast request returned 16 days. One trip per browser. Next, verify M1.4 with a real sign-in when email is available and review travel suggestions with personal garments.

- M2 rotation implemented · Recent pairings fade over three days, repeated tone preferences influence new looks and rain changes shoe selection. No laundry tracking. Build and ranking tests passed. The same sample closet now puts a fresh combination ahead of yesterday’s liked look. Chrome at 390, 768 and 1440px verified sample recommendations and navigation. Released with M3. Personal fit feedback pending.

- M1.4 passwordless client implemented · Build, regression suite and local simulated sign-in and transfer passed at 1280 and 390 px for sync. Published 5696e6e to the production Vercel alias. Hosted sync tests passed with simulated authentication and storage. Supabase confirmed one matching owner, a private bucket and a negative unauthenticated owner check. Next, verify real email delivery and the return URL in the requesting browser, then test with one disposable item. Auth template and redirect settings require dashboard access.

- M1.4 deployment · Vercel production live. Hosted dashboard, mock two-browser transfer, build and browser regression suite passed. Real account confirmation, live object transfer, cross-account file denial and deletion checks remain open. No personal data uploaded.

- M1.4 started · Verified the supplied Supabase project was healthy and empty. Private bucket and owner policies applied. Transactional role checks passed. Personal transfers remain opt-in.

- M2 weather dashboard complete · Live city forecast, manual fallback and weather-adjusted outfits passed build, ranking and Chrome checks at phone, tablet and desktop widths. Physical phone untested. Next, private synchronization.

- M2 wear history · Local calendar, primary and additional entries, removal and undo, piece stats and three-day rotation adjustment. Verified production build, date and ranking checks and Chrome at 390, 768 and 1440px. Physical devices, multiple concurrent tabs and outfit locks remain unverified or unimplemented. Next focus on weather with a manual fallback.

- M2 scoring · Added optional fit labels, preference and tone explanations, and pass priority. Build and browser checks passed at three widths. No LLM calls or image work. Actual preference quality still needs personal use.

- M2 Style Discovery · Implemented local pair feedback, undo, individual removal, reset and ranking. S1 core checks passed in Chrome at 390, 768 and 1440px including simulated phone swipes. Physical touch and long-term preference quality remain unverified. Next, improve scoring explanations and fit inputs.

- M2 first pass · Local combinations, optional shoes, swap bottoms and persistent bookmarks and daily selection. Verified three personal combinations and a reversible swap. Build and browser suite passed. Next focus on style feedback and wear history.
- M1.3 hosted processing live by owner · Six temporary local cutouts processed. Residual background and orientation issues remain. No further image refinement requested. Originals retained. Ten-image acceptance check pending.

- M1.3 started · Test local cutouts against complex backgrounds and preserve manually edited fields.

- M1.2 complete · [Trial guide](README.md). Build passed. Chrome at 390, 768 and 1440px saved three PNG fixtures alongside one corrupt file, retained photos and edits after reload and persisted confirmed deletion. Real phone photos and HEIC support unverified.
- M1.2 started · Trial a few photos in browser storage, separate from fixtures. No cloud uploads.

- M1.1 handoff · Added mandatory commit, push and remote verification for completed work. M1.2 introduces real photo input. Keep sample images separate from personal uploads.

- M1.1 complete · Two subagents contributed garment illustrations and browser tests. Fixed a missing favicon and incorrect shirt pattern. Production build and [prototype checks](evaluation.md) passed in Chrome at 390, 768 and 1440px. Swipe was simulated. Physical devices and other browsers remain untested. No personal data, AI service or Supabase connection used.

- Planning update · Recorded the owner-supplied Supabase target and split M1 into four testable steps. No connection or app tests run.
- M0 revision · Retained palette, redesigned the type and three-look layout, added coding and UI guidance and proposed script-first processing. Inspected desktop and tablet Chrome previews plus a 390px frame. Touch gestures and physical devices remain untested. No cloud resources provisioned.
- M0 · Established planning documents and identity study. Verification covers document structure and local links only. No product scenarios run.
