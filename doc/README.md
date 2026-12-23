# Command My Wear

A personal web app for choosing what to wear and what to pack from clothes you own.

**Resuming in a new chat?** Read [current progress](milestones.md), the [master prompt](master-prompt.md) and the [handover](handover.md).

## Hosted app and private sync

[Open the app](https://command-my-wear.vercel.app) or [go to Settings](https://command-my-wear.vercel.app/#settings). The interface is public. Each browser starts with its own local wardrobe. The hosted website cannot read the local development address's storage.

1. The hosted app has one approved owner address. In Settings, enter that address and choose **Send sign-in email**. Open the latest link in the same browser that requested it, or enter the one-time code there if the message includes one. Signing in alone grants no wardrobe access.
2. From the original browser with the existing clothes, open Settings on that same site. Check the piece count. Choose Upload this wardrobe and confirm.
3. On a trusted phone, sign in to the hosted app and choose Download cloud copy. Confirm to load it. Signing out leaves local data on the device.

Manual sync is the default. Refresh and download the latest version before editing on another device, then upload changes. Avoid independent edits across devices, as conflicting copies do not merge. Check with a disposable item before transferring personal photos.

**Automatic sync** is optional on each signed-in browser. Turning it on can send photos immediately, including original location metadata. It also retrieves newer copies when this device has no independent changes. Conflicting edits or local piece deletions pause automatic sync. Check Settings before continuing. Confirm a manual upload to remove deleted pieces from the cloud. Signing out disables automatic sync here.

## Travel

Open [Travel](https://command-my-wear.vercel.app/#travel) with at least one top and one bottom saved in that browser. Enter your destination and dates, optionally choose one piece to bring, then select **Plan outfits**. To use weather instead, select **Plan with destination weather** and choose a city. Change individual activities, swap a look or shoes and check off the packing list. Use the transit option to leave your first outfit out of the bag count.

One itinerary lives in this browser. Planning again replaces it. Trips are excluded from cloud sync. Keep a separate copy of essential travel details.

## Local prototype

Run `npm ci` and `npm run dev` from the project root. Open the local URL printed by Vite. Run `npm run build` to type-check and bundle. With the dev server on port 5173 and Chrome installed, run `npm run check` for the browser suite. Set BASE_URL for another address.

## Weather on Today

Choose a city on Today to see current conditions, local forecast time, high and low, wind, maximum precipitation probability and the next six hours. Click the city to change or clear it. Set manually works without a weather service and stays active until changed. Forecast times follow the selected city. The calendar follows your device.

City search and city coordinates go to [Open-Meteo](https://open-meteo.com/). Photos and preferences stay local. Set an optional Warmth in Wardrobe for tops to override name-based estimates. Run `npm run weather` with Vite on 127.0.0.1:5173 for the live browser test using a sample city. Screenshots are in ignored test-results.

## Keep a wear history

Choose **Wear this** on a personal look in Today or Saved. Switching replaces the primary choice for today. In [Calendar](http://127.0.0.1:5173/#calendar), pick today or a past date and use **Log outfit** to add an additional outfit from your own pieces. Remove a mistaken entry and use **Undo removal** to restore it. Open any personal piece in Wardrobe for its wear count and last worn date. History stays in this browser.

## Teach Today what you like

Open [Style](http://127.0.0.1:5173/#style) in the same browser as your wardrobe. Rate up to six top and bottom pairings per set. Swipe right to like, left to pass or choose Skip. Undo works within a set. Remove individual ratings or confirm a reset under Your preferences. Visit Today to see the updated ranking. Swiping in Today only browses.

## Why a pairing appears

Today shows the relevant likes, passes and recognized color relationships. Under Wardrobe, open a personal piece and choose More details → Fit. After you like two distinct pairs with the same combination of top and bottom fits, similar unrated pairs get a small boost. No API keys or paid tokens are needed.

## Try three photos

1. Open [Wardrobe](https://command-my-wear.vercel.app/#wardrobe) in your regular browser. Choose **Add pieces** and then **Take a photo**, **Choose from library** or **Add multiple photos**. Camera availability depends on your device.
2. Include one full garment per picture in diffuse light against a contrasting surface. Try a light top, dark trousers and a patterned piece. JPEG and PNG work well.
3. Keep the page open while photos finish. Each readable photo saves locally. When ready, select **Review pieces**. Swipe or use the arrows to browse. Choose a category for outfit planning, correct the suggested color if needed and optionally name the piece.
4. **Keep & next** saves the current details. **Finish** saves the last piece. **Finish later** closes review and discards unconfirmed edits. Saved photos and remaining review slots survive reload.
5. Tap any piece to change details. **Edit photo** reveals lighting, rotation, edge cleanup, original comparison and replacement as available. **Save changes** commits a replacement, so keep your own originals. **Delete** requires confirmation.

Clearing site data can erase this browser’s wardrobe. Today pairs tops and bottoms. Shoes are optional for previews.

### Photo processing pipeline

1. **Add pieces** saves originals in the current browser. New pieces start as Unsorted.
2. **Catalog processing** starts automatically on new photos unless you turn it off in Settings. Keep the page open. The first hosted run downloads a model of about 44 MB from Hugging Face and attempts to cache it. Processing stays in your browser. For earlier imports or interrupted batches, open [Wardrobe](https://command-my-wear.vercel.app/#wardrobe) in the same browser and select **Finish photos** or **Retry**. The app processes matching photos without cutouts, one at a time. It removes the background, crops and centers each piece, and suggests a color for review.
3. **Catalog** is the default for new cutouts. It evens out lighting and softens wrinkles when you view a piece. Open a piece and choose **Edit photo** to switch to Studio for lighting only, Natural for a lighter touch, or Off for the unfiltered cutout. Choose **Save changes** to keep your selection. Show original displays the untouched photo.
4. Set the category for outfit planning. For an optional backup, open **Settings**. Sign in if needed, check the piece count, select **Upload this wardrobe**, then **Confirm upload**. This transfers the whole local wardrobe, including original files and any embedded location data. No login is needed to process photos.

Existing cutouts retain their preset or display unfiltered if none was saved. If a cutout fails, the saved original remains available.

Cutouts remain experimental. Review the [BRIA RMBG 1.4 model terms](https://huggingface.co/briaai/RMBG-1.4) for non-commercial use. For local development only, run `npm run model` before starting Vite. The 44 MB weights are excluded from Git. Keep builds with these weights local. Normal wardrobe and outfit features work without the model.

## Project documents

Start with [current progress](milestones.md). For a visual introduction, open the [identity board](identity.html) in a browser.

| Question | Source of truth |
| --- | --- |
| Who is this for and what matters? | [Product vision](vision.md) |
| How should it look and feel? | [UI and brand identity](identity.md) |
| What does each action do? | [Features and flows](features.md) |
| How do photos, personal data and recommendations work? | [Technical plan](technical.md) |
| What is built and what comes next? | [Milestones](milestones.md) |
| How do we know it works? | [Evaluation scenarios](evaluation.md) |
| How should an assistant work on this project? | [Master prompt](master-prompt.md) |

The [project instructions](../AGENTS.md) point future coding sessions to the master prompt. Keep each decision in its owning document and link to it elsewhere.
