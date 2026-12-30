# MoveMAI After Class · v4.21 public demo

The web root is `dist/`. No account, API key, package manager, database or server functions are needed. Use an HTTP server, e.g. `python3 -m http.server 8080 --directory dist`, then open the root page. On Vercel use the supplied headers. No environment variables are required.

## What you can try

* **Move Quest** is an illustrated park game. Press Start, Right and Up to reach the pond. Only then is Random next stop available. The arrows move an avatar in a fictional graph. There is no position request, real destination, route guidance, physical verification or reward.
* **Move Play** uses on-screen controls for six games. The camera and motion sensors are off. Touch scores and practice coins do not establish physical activity.
* **Prompt Move** includes sixteen sports, local animated examples and timers. It cannot assess form or confirm exercise. Stop if uncomfortable. These examples need professional review before instructional use.
* **Move Match** lists 39 public sports venues in Khon Kaen. Only the public directory and city overview use real geography. The optional online basemap requests tiles from OpenStreetMap after opt-in, revealing the connecting IP and viewed map area. Other external references open on demand. Practice groups and plans are local, with no other users, invitations, bookings or presence data.
* **MoveMate** has eight companions. Saves, language, practice coins, scores, plans and preferences use browser storage. Anyone sharing this browser profile may see saved progress. Use a separate profile or private window on shared devices. Clearing this site's storage deletes local progress.

## Inventory and dependencies

`SHA256SUMS` lists every hosted file. The four files outside the web root are this README, the checksum list, `vercel.json` and `demo-check.mjs`. There are no npm runtime dependencies or remote script imports. First-party HTML, CSS, JS, art and interaction logic are served directly. See [credits](dist/relay/credits.txt) for artwork, photo sources and font notices.

* Bundled Three.js viewer and Microsoft Rocketbox adaptations, both MIT. See [Three](dist/relay/warmup-v2/three-license.txt) and [Rocketbox](dist/relay/warmup-v2/LICENSE-Microsoft-Rocketbox.md). Coach assets include two GLBs and local MP4 demonstrations.
* Locally served fonts and notices in [arcade licenses](dist/relay/arcade/licenses), [credits](dist/relay/credits.txt) and [island license](dist/island/LICENSE.txt).
* Public directory [sources per venue](dist/relay/venues.json), city overview [data and provenance](dist/relay/match-context.mjs) © OpenStreetMap contributors, ODbL 1.0. Two unmodified venue photos with Wikimedia Commons source and credit in the notices. No venue availability is implied.

## Verification

Run `sha256sum -c SHA256SUMS` and `node --test demo-check.mjs` (Node 22+). Tests cover the first flag, further draws, blocked sensor capabilities, Gift Catch and local plans. The demo set excludes accounts, route surveys, capture runtimes, private sessions and test fixtures from the web root.

Browser checks used a local HTTP build. From the lobby in desktop Chrome and 320×568 Thai and 390×844 English frames, the two-step pond route showed 2, 1 and arrival before a new four-step destination. At 320 px, Bloom Reach paused, resumed and finished 8/8 in touch mode. Practice balance changed from 40 to 48 and remained 48 after reload. Checked the companion picker, the 16-sport selector, and the local-only My Party sheet with 39 venues. These checks do not validate physical devices, exercise, field access or real navigation.
