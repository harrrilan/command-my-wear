# Features and flows

Milestone IDs follow the [release plan](milestones.md). M1.1 supports browsing three fixture looks, bookmarking, choosing and undoing an outfit, searching nine garments by name or color, filtering by category and opening related looks. State resets on reload. M1.2 adds single or multiple photo import, local persistence, optional name, category and color, editing, search and confirmed deletion. Personal pieces and sample pieces are separate. The earlier M1.1 reset behavior is superseded by local bookmarks and daily selection. Today now ranks up to three combinations by color contrast and variety. Obvious trouser names in Unsorted can participate without changing inventory. Shoes are optional for previews. Swap bottoms cycles alternatives when a top appears once. Unbookmarked swaps reset on reload. The other flows below remain targets.

## M1.4 · Manual private sync

Sync supports passwordless email sign-in for new and returning users, explicit upload and download confirmations, cloud version inspection and sign-out. Each browser retains its own local data. Automatic syncing, merging edits and live owner verification remain outside this first implementation.

## M1 · Add and find clothes

- On either device, add one photo or select many. Support continuous camera capture where available, a file picker everywhere and drag-and-drop on desktop. Show a thumbnail immediately and allow the next capture.
- Save with a photo alone. Suggest category and color. Show one compact row per photo in review, with an expand action for brand, tagged size, fit, fabric, season, notes and purchase details. Derive wear count and last worn from history.
- Begin with tops, bottoms, one-pieces, outerwear, shoes, accessories and unsorted. Allow manual correction, multi-select edits, undo and per-photo retry. A suspected duplicate offers compare, keep both or discard the new copy.
- Save all ready items together. Keep failures visible and preserve the originals. Unsorted pieces stay searchable and can be classified later.
- Wardrobe supports search, category and color filters, availability, edit, archive and delete. Add a label photo optionally for size and care details later. A white shirt needs enough contrast to inspect its edges.

## M2 · Discover style and dress today

**First visit.** Start with recent outfit photos, a short swipe session, both or neither. For photos, suggest editable observations such as “wide trousers” and “short jacket.” Ask which aspects to keep. A photo can express taste without adding any garments to inventory.

**Style session, implemented.** Style presents up to six distinct owned top and bottom pairs, prioritizing unrated options. With no pairs, it links to Wardrobe. With one pair it ends after one card. Only intentional likes and passes train preferences. A pass moves a pair behind all unpassed pairs. Fit and color edits can also change ranking. A new rating replaces the old one. Skip leaves existing preferences intact. Undo restores the previous state during a set. Forget removes a rating and restarts the set. The reset requires confirmation. Bookmarks and wear choices stay separate.

**Future style session.** Show six varied looks by default, one at a time. Swipe right for “Like”, left for “Pass”, or use labeled buttons. Offer undo, skip and optional reasons such as fit or color. Show a short editable summary. Sample looks carry an Inspiration label and never count as owned items.

**Weather dashboard, implemented.** Today combines forecast and daily outfits. Choose a city or enter feels-like temperature in Celsius and expected rain or snow. No GPS permission required. Forecast errors offer retry, city change or manual entry. Weather adjusts ranking and clothing advice. Sample looks remain separate.

**Daily rotation, implemented.** Yesterday’s pairings move down, even when logged in a different order or with different shoes. This fades over three days. Repeated likes can favor similar light and dark combinations. In wet weather, prefer alternatives to shoes labeled suede, canvas or sandals. A missing label cannot establish water resistance.

**Today.** Show weather if available, an optional occasion and up to three distinct outfits. Aim for a familiar favorite, a variation and a slightly bolder option. Show one sentence explaining the top choice. Swipe horizontally to browse, or use arrows and keys. Browsing sends no taste signal. Keep the same choices on refresh unless availability changes or the user requests a new set.

**Wear history, implemented.** Personal looks in Today and Saved set the primary entry for the local day. Undo choice removes it. Calendar accepts additional distinct outfits and backdated entries, including individual pieces. Duplicate sets on one date are rejected. Samples stay outside personal history. A missing piece is marked unavailable after deletion. Only the most recent removal can be undone before another history change or reload.

**Further outfit controls.** Tap a garment to swap it, lock a favorite or build around an item from Wardrobe. Preserve locks and state why a combination cannot work. “Save” bookmarks a look. “Wear this” records the final pieces for the selected day. Allow undo and a second intentional outfit on the same day. Show history in Calendar. Skip a look or swap bottoms if something is unavailable. No laundry tracking.

**When there is too little data.** Show fewer valid looks and say what would help, for example “Add shoes to finish this look.” Allow a partial preview. Offer manual weather and occasion controls. Never assume office attendance or location.

### On-device processing and cloud backup

New uploads run Catalog processing by default. Turning it off saves originals only and the preference stays in this browser. Create cutouts processes the current filtered set of unprocessed originals. Upload to cloud opens Sync and requires owner sign-in and explicit confirmation for the full wardrobe. Transfers wait until local processing finishes.

### Local photo finishes

Lighting applies only to cutouts. Newly created cutouts use Catalog by default. Existing pieces retain their saved settings. A saved preset follows the piece into recommendations, history and trips. Natural reduces a portion of broad shading, Studio corrects most of it and Catalog additionally softens creases. Choose Off for patterns, color blocks, intentional shading or dark garments when corrections look inaccurate. Fine folds and strong creases may remain. The original and unfiltered cutout remain accessible.

## M3 · Trips

**Implemented.** Plan one destination for 1–21 inclusive days from owned pieces. Choose one must-have. Select Everyday, Walking, Dinner or Transit for each day. Change a look or just shoes without altering other dates. The photo checklist counts each physical item once, shows planned use and keeps checks for unchanged pieces. Optionally wear the first look in transit. Missing garments and dates outside forecast coverage have visible notices.

**Future.** Add baggage preferences, multiple pins and trip history. Count socks and underwear manually if unscanned. Flag missing pieces, uncertain weather and impossible constraints. Optimize for activity coverage first, then fewer items. Show the trade-off when a pinned item increases the load. Keep a saved plan usable without live weather.

## M4 · Fit and shopping

Store optional body measurements separately from tagged sizes and measured garments. Record units, measurement method, preferred fit and favorite reference pieces. Accept a size-chart screenshot or pasted details. Compare like measurements, distinguish flat width from circumference and show where evidence is missing.

For a proposed purchase, show similar owned items, compatible outfits, what gap it fills and a size suggestion only when justified. Keep wishlist items outside owned inventory. Allow “skip this purchase” as an outcome. Later candidates include cost per wear, underused pieces, care label reading and inspiration matching.
