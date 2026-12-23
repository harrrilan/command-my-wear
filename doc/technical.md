# Technical plan

**Supabase target for M1.4** — owner-supplied project URL stored in the ignored .env.local under VITE_SUPABASE_URL. The browser also uses VITE_SUPABASE_PUBLISHABLE_KEY. Both values are public client configuration at build time. Never supply a service key.

## Private sync

[Migration](../supabase/migrations/202612220001_wardrobe.sql) creates an administrator-managed single owner list, a private bucket and a versioned snapshot. Registering a Supabase user is separate from authorization. Only the confirmed account matching the private list may access its own snapshot and UID folder. The list begins empty. Keep personal email values out of migrations. Check the Supabase site URL and allowed redirects for the hosted and local origins before owner onboarding.

[Passwordless email](https://supabase.com/docs/guides/auth/auth-email-passwordless) uses signInWithOtp for first and returning visits. Allow exact return URLs https://command-my-wear.vercel.app/ and http://127.0.0.1:5173/ in Supabase Auth. The app removes callback parameters and exchanges the PKCE code once in the requesting browser. To enable numeric codes, include `{{ .Token }}` in both Confirm signup and Magic Link templates. Test both templates and delivery to the intended mailbox before onboarding. Never share a link or code. This changes the client only.

[Manual transfer](../src/cloud.ts) uploads original files including embedded metadata and any cutouts. It includes user labels, personal bookmarks, votes and history, excluding sample looks and weather. Upload compares revisions. Download checks the local baseline and stages files before replacing garments in one IndexedDB transaction. Settings use separate localStorage writes. Local copies survive sign-out. Avoid concurrent tab edits. Failed uploads can leave unreferenced private objects. A subsequent successful upload attempts to remove files dropped from the previous snapshot. There is no automated conflict merge or backup retention guarantee.

[Automatic sync](../src/Sync.tsx) is off by default and keyed by owner in localStorage. It checks after edits, focus and reconnection, deferring during processing or open dialogs. File hashes permit reuse across metadata edits and detect replacements under the same garment ID. An empty or unchanged browser may retrieve a newer revision and reload. Independent changes, legacy baselines and removals of cloud pieces require intervention. No automatic merging. Checking hashes reads all photos sequentially and may be slow on large collections. Trips stay local.

[Import](../src/Personal.tsx) marks each new IndexedDB row with needsReview before processing. [Review](../src/Review.tsx) keeps drafts in memory, clearing the flag per saved row. Replacing a photo clears old derivatives only on save. The Settings route accepts both #settings and legacy #sync.

[Publish script](../scripts/publish.sh) builds and explicitly stages client assets, sample garments and index.html for the Vercel project. It requires separate authorization for production releases. Experimental model weights and private environment files are excluded.

## Stack · React, TypeScript and Vite implemented for M1.1

The prototype uses in-memory state, local SVGs and CSS. Touch handlers switch the active look. M1.2 stores original photo blobs and editable metadata in IndexedDB. Imports decode locally one at a time. Supported formats depend on the browser. An optional ONNX Runtime Web worker runs a pinned local BRIA RMBG 1.4 model sequentially, stores a derived PNG and suggests a color. The editor can switch back to the original. Cleanup quality is experimental. Production downloads the [pinned model](../src/model.ts) directly from the publisher on first processing without credentials, referrer or photos. It verifies the SHA-256 digest before caching and again before reuse. A cache failure permits in-memory processing. Interrupted processing preserves originals and permits manual retry. The autoCatalog preference stays local. Development uses the local model from npm run model. Manual and optional automatic sync are available after owner setup. Outfit combinations use TypeScript rules independent of the model. Bookmarks and daily selections store item IDs in localStorage.

- React, TypeScript and Vite for one responsive web app. Begin with IndexedDB for local photo drafts. Browser storage alone cannot sync devices and can be cleared.
- Run image scripts in the browser. Use Canvas for resize, crop, transparency and dominant color. Try a simple edge-connected background mask on plain surfaces. For difficult edges, benchmark a locally cached segmentation model in a worker. Check licensing, model download size, memory and speed on a phone before selection. Offer manual crop and original fallback. Category can start as one tap.
- Use [Supabase Auth](https://supabase.com/docs/guides/auth), Postgres and [private Storage](https://supabase.com/docs/guides/storage/buckets/fundamentals) when testing sync. Restrict data access to the verified owner. Apply [row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security) to exposed rows and owner-scoped policies to storage objects. Verify denial from another account as well as anonymous requests. Use only the publishable key in the client.
- Estimate storage before syncing originals. For example, 200 items at 4 MB per original and 0.5 MB per derivative total about 900 MB before extra photos. Measure representative files and check current quotas. Use thumbnails for browsing. Keep original backup an explicit choice.

**Default budget: zero paid AI calls.** Scripts, local inference and outfit rules should handle ordinary use. Never silently fall back to an API. A future optional cloud request needs an explicit opt-in and cost limit. Hosting, storage and network costs are separate.

## Weather

Open-Meteo geocoding and forecast requests run directly in the browser only after city input or selection. Persist a city or manual conditions in weatherSetting. Refresh live data every 30 minutes while Today is open. Manual mode supplies no fabricated hourly readings. A failed request drops the forecast adjustment.

Below 16°C apparent temperature favor warm tops. At 23°C or above favor light tops. Add three points for matches and subtract three for the opposite. Use the owner's optional Warmth before keyword inference. At precipitation probability of 40% or more, current precipitation or manual wet mode, subtract two for suede, canvas or sandals named in a pairing. Advice can suggest additional layers that are not in inventory. Scoring and explanations remain local.

## Local wear history

The wearLog array in localStorage uses local YYYY-MM-DD dates and slash-separated garment IDs. Primary entries have a stable daily ID. Additional outfits have independent IDs. Read earlier personal daily choices when no log exists. Sample selections stay in memory. Display current garment names and images without duplicating private photos. Wear counts include every logged outfit containing the piece.

Subtract 1.5, 1 or 0.5 points per top or bottom last worn one, two or three days earlier, respectively. Use only the strongest applicable penalty per item. For a top and bottom in the same entry subtract another 6, 4 or 2 points at those ages. Use the most recent shared entry regardless of tap order or footwear. Today's entries leave the current rotation stable. No penalty changes Style Discovery or excludes a piece. This is a first-pass heuristic.

## Style feedback

The browser stores one vote per ordered top and bottom ID pair under styleVotes. Renaming a piece or rotating shoes preserves feedback. Only current candidate pairs contribute. Ranking and explanations run entirely in local TypeScript. There is no LLM call. The photo model is separate. Recognized light and dark labels add 2 for contrast or 1 for a shared tone. Unknown tones receive no color points. Daily variation contributes 0–0.8. A like adds 5. Unrated combinations gain 0.4 per shared liked piece occurrence, capped at two per garment, plus 1 if at least two distinct liked pairs share the same ordered fit labels. Empty fits never qualify. Two distinct liked pairs with the same ordered light/dark tones add 1 to matching unrated pairs. Unknown tones never qualify. In wet conditions, rotate shoes without suede, canvas or sandal labels when possible. Otherwise keep the existing caution. Unpassed pairs always precede passed pairs. Within each group, unused tops, bottoms and shoes receive 6, 3 and 1 respectively. Explanations use the same factors on the displayed pieces after swaps.

Future scoring experiment (unvalidated) weights taste 30%, color 20%, proportions 20%, weather and occasion 15%, recent wear 10% and texture 5%. Collect fit and context first. Compare first-three acceptance with the current baseline before adopting these weights.

## From camera to closet

1. Show a local preview. Recommend diffuse daylight and a plain contrasting surface. Use a darker background for white garments. Check for blur or clipped edges without blocking save.
2. Normalize orientation, remove location metadata from working copies and create a smaller preview. Keep the original private. Record a stable capture ID so retried uploads cannot duplicate the item.
3. Segment the garment with a foreground mask. Keep the original pixels inside the mask, crop with padding, center and export a transparent derivative. Only rotate or adjust exposure when reliable. Let the user compare with the original, fix a crop or revert. Inspect holes, thin straps, white edges and dark prints.
4. Suggest category and color from the garment region. Prefer local processing when quality and device performance allow. If the owner opts in, send a minimized garment crop to a vision service for uncertain tags. Leave brand and size unknown without evidence. Keep manual corrections on every retry.
5. Render on warm paper or a contrasting neutral surface. Compose outfits with the actual cutouts. Image generation is optional for separate inspiration imagery. Never replace an inventory image with a synthesized garment.

Prototype masking on representative real garments before selecting a model. Compare edge quality, latency, memory and per-item cost on both device classes. This chat's image tools do not automatically run inside the app. Any remote editing or recognition needs its own integration, credentials, budget and consent.

## Storage and trust

Use an authenticated web client, owner-scoped database, private image storage and resumable processing jobs. Phone captures should appear in desktop review under the same account. Separate local preview, uploaded, processing, ready and failed states. Indicate unsynced work. Retry only failed stages. Use version checks to avoid silently overwriting edits from a second device.

Keep service keys server-side. Restrict image access to the owner, use short-lived reads and keep raw photos, measurements and coordinates out of logs. Explain storage sync separately from external AI processing. Default external AI off, offer manual alternatives and set a spending limit before enabling paid jobs. For personal outfit photos, offer face cropping and deletion after review. Allow export, deletion of originals and derivatives, and reset of learned preferences. Document backup retention before real data is used.

## Minimum records

| Record | Essential relationships |
| --- | --- |
| Item | Owner, ID, photo, optional category and color, availability, optional details |
| Asset and job | Item or reference, original, mask, preview, state, retry ID, processing version |
| Outfit | Ordered item IDs, context, saved state, optional locked pieces |
| Wear event | Date, final item IDs, unique confirmation ID, undo state |
| Preference | Source, attribute, feedback, time, explicit override |
| Trip | Dates, activities, constraints, day outfits, packing state by item |
| Fit reference | Body or garment, measurement, unit, method, date |

## Recommendation rules

Filter for owned, available, suitable pieces first. Form a top and bottom or one-piece plus shoes, then optional layers and accessories. Respect locks. Rank by stated taste, fit balance, weather, occasion and recent wear. Prefer distinct silhouettes or main garments among the top three. A small rule-based baseline should work without cloud AI.

Give explicit preferences priority over inferred ones. Repeated choices can update a preference gradually. Treat a pass as weak evidence and a weather-related swap as contextual. Ignore mere navigation. Explain choices using known item facts. For trips, apply availability across days and recompute after swaps. Test against the [evaluation cases](evaluation.md).

## Local travel planning

[Travel](../src/Travel.tsx) stores one travelPlan in localStorage with dates, activities, weather snapshots, garment IDs and checked IDs. It references IndexedDB photos without duplicating them. The [planner](../src/trip.ts) reuses the daily ranking rules, scores hints in garment names and fit for activities, rewards reuse and reduces consecutive repeats. Ordinary tops lose reuse priority after two wears and bottoms after three. These are preferences, never availability rules. An extra pin still enters the bag. Swaps recompute checks by ID. No wardrobe edits, automatic wear logging or trip sync.

Optional Open-Meteo search sends a city query, then coordinates for 16 days of local apparent highs and peak precipitation probability. At least 50% counts as wet. Match dates in the destination calendar. Missing days receive no weather weighting. Replan for fresh data. Offline planning works with the app already open.

## Cutout lighting

[Lighting](../src/lighting.ts) estimates the 62nd percentile per channel within opaque pixels and corrects slowly varying deviations using a blurred, weighted grid. The three strengths are 58%, 94% and 100%, with capped shifts. Catalog additionally suppresses mid-scale brightness variations away from strong edges using local averages. No geometric warping or generative reconstruction. This heuristic cannot infer calibrated white balance or distinguish every printed pattern from a shadow.

The [preview queue](../src/preview.ts) processes visible cutouts serially in a local worker. Blob identity and preset key the memory cache. Original photo and raw cutout remain separate. Only the preset string is added to stored garment metadata. CSS supplies the display shadow. Failure falls back to the raw cutout.
