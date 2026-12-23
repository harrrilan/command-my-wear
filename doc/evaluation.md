# Evaluation scenarios

## M1.1 prototype · passed

[Browser suite](../scripts/check.mjs) checks Today and Wardrobe at 390, 768 and 1440px, arrows, keyboard, simulated phone swipe, image loading, filtering, search, item detail, related looks, saving, removing, choosing and undo. It checks overflow and console errors. See [run instructions](README.md).

## M1.2 photo trial · passed

The same suite imports three valid PNG files and one unreadable file, verifies partial success, reloads, edits one item, reloads and searches by color, verifies image decoding, deletes with confirmation and reloads again. Each test uses disposable browser storage. Physical cameras and cloud sync are outside this check.

## S1 · Style Discovery

Run `npm run check` with Node 24 and the local development server. The ranking fixture checks six distinct pairs, promotion, demotion, deleted references and baseline restoration. Browser cases exercise a one-pair set, skip, undo, pass, like, reload, reset and retained bookmarks. Touch events are simulated at 390px. Real preference quality needs owner feedback.

## Local scoring

Ranking fixtures cover unknown colors, explicit contrast, passed-pair fallback, shared pieces, two matching fit votes and reset. Browser checks exercise the Fit field across reloads and inspect the explanation text. These verify rule behavior. They do not establish an improvement in personal taste matching.

## Weather dashboard

Use npm run weather to check live Tokyo search, six hourly entries, manual wet weather, reload, clearing settings, simulated forecast failure and horizontal overflow at 390, 768 and 1280px. The main suite covers warmth editing and personal explanation. Ranking checks cover cold, hot, wet, unknown and manual overrides.

## Sync and hosting

Run `npm run sync` with Vite on 127.0.0.1:5173 or set BASE_URL to the deployment. Simulated email tests cover the desktop PKCE callback, URL cleanup, an initially blank code field, resend cooldown, expired code rejection and a leading-zero mobile code. A simulated account and storage API check opt-in upload, download to a separate browser profile, image decode after reload and sign-out. The hosted weather suite uses a real sample city. Database role tests with rollback verified allowed-owner writes, secondary account isolation and anonymous table privilege denial. P1 remains pending until live authentication, file access and deletion are tested with disposable data.

## Wear history

Calendar checks cover exclusion of samples, multiple outfits on a single date, backdating, removal and undo, double-click prevention, reload and garment counts. The same four-piece fixture ranks yesterday’s liked pair first with only item penalties and a fresh pair first with the pair adjustment. Test reversed tap order, separate entries, one-pair fallback, tone learning and rain alternatives. Browser fixtures use sample illustrations in an isolated profile and check the recent pairing explanation after keyboard navigation. Date tests cover the year boundary, same-day stability, ranking adjustment and penalty expiry. This covers the logging portion of S2 only.

## Interim checks

The browser suite tests a personal pairing, bookmarking and daily choice across reloads. Optional `CUTOUT=1 npm run check` exercises a disposable local cutout with the model installed. Full M1.3 and M2 acceptance remains open.

## Product acceptance cases

All cases below are pending. Use synthetic or approved fixtures. For each run record build, device, input, expected and observed behavior, result and evidence in [milestones](milestones.md). Keep private images out of test artifacts.

| ID | Exercise | Pass condition |
| --- | --- | --- |
| W1 | Capture ten pieces including a white tee, dark print, thin strap and duplicate. Interrupt one upload. | No lost originals. Retry creates one item. Duplicate can be kept. Compare cutout with original and record edge or print errors. |
| W2 | Save a photo without tags. Bulk-edit a batch, then retry recognition. Reload on desktop after phone upload. | Photo alone saves. All manual edits persist across devices. Failed jobs remain recoverable. |
| W3 | Browse 200 fixtures at 390, 768 and 1440px. Filter, inspect, archive and undo with keyboard and touch. | Counts match fixtures. No clipped controls or gesture-only actions. |
| P1 | Disable cloud AI. Attempt to read a private image while signed out and from a different account. Delete the item. | No external AI calls. Unauthorized read fails. Original and derivative cease to be accessible. |
| S1 | Like relaxed looks, undo one, pass another and browse Today repeatedly. | Profile reflects only intentional feedback. Reset removes learned taste. Reference garments never enter inventory. |
| S2 | Provide enough distinct outfits, one unavailable shirt and a locked jacket. Swap shoes and double-click Wear this. | Three valid looks, lock preserved, unavailable shirt excluded, one wear event for the final selection. Undo restores counts. |
| S3 | Disable weather and leave only one valid look. | Show one look with manual context. No invented weather, garments or filler duplicates. |
| T1 | Plan seven days with a pinned jacket and a dinner. Check two pieces, then swap a day’s shoes. | Dinner covered or gap flagged. Jacket counted once. Unchanged checks survive. |
| F1 | Compare a favorite 52 cm flat chest width with a 106 cm garment circumference, then remove the chart label. | Explain the 2 cm circumference difference if methods match. With ambiguous units or method, withhold the size verdict. |

## Evaluate changes to the stylist or prompt

Run the same cases against the previous and proposed versions with identical inputs. For subjective changes, shuffle the order and ask which look the owner would wear. Record invalid suggestions, first-three choices, corrections, timing and cost. Reject any privacy or availability regression. Report sample size and uncertainty. A single good example cannot establish improvement.

For the master prompt, try a feature change, a docs-only change and a failed test in a disposable copy. Check that the right documents change, failures stay visible and status never advances on missing evidence. Compare against the same tasks without the prompt.

## Travel browser checks

Run npm run travel with Vite running, or supply BASE_URL. The isolated seven-day closet tests activity changes, a pinned jacket, deduplication, swaps, reload, transit, cancel, date limits and partial or failed simulated forecasts. The planner fixtures also cover small wardrobes and extended rotation. Screenshots use bundled illustrations. Live delivery, real clothing suitability and trip sync are outside this test.

## Hosted photo flow

Run node scripts/upload-check.mjs against a local production preview on port 4173 or set BASE_URL to the hosted site. It rejects a simulated corrupt model, retries an existing garment after reload, verifies a second automatic import with the cached model and opens the sign-in screen without transferring photos. Run npm run sync with the local model installed or against production. Mock storage checks original and cutout bytes separately in two browser profiles and confirms that Catalog survives the round trip. Use bundled samples only.

## Lighting and wrinkles

Run npm run check for the [synthetic lighting tests](../scripts/lighting.mjs). They compare gradient, shadow, white label, alpha, weave, dark fabric and crease contrast. With the local model installed and Vite running, set CUTOUT=1 to verify that new cutouts start in Catalog, Show original bypasses the preset, and a saved Studio override survives reload in the editor, Style, Today and Calendar. Inspect seams, labels, color and folds separately with private photos. One successful plain garment does not establish performance on prints.

## M1.5 review checks

Run `CUTOUT=1 npm run check` against development with the local model. Check mixed imports, keyboard browsing, partial saves, returning later, replacement and editing. Run `node scripts/upload-check.mjs` on a production preview for single selection, on-demand review, phone photo placement and persistence. Run `npm run sync` with mocked Supabase to check default-off consent, file reuse after rename and conflict protection. Physical camera capture, live owner isolation and large batches still need separate tests.
