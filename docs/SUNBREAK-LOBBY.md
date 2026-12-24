# Sunbreak Park · MoveMAI
Sunbreak Park is the home lobby; the app remains **MoveMAI**. It is not a separate launch destination or a new account system.

## Design decisions
- [Nintendo Switch Sports](https://nintendoswitchsports.nintendo.com/): Spocco Square gives matches a physical place; the avatar remains identifiable across the sports. We use a single original Khon Kaen park, not a scroll of four marketplace cards. Four tactile mode keys choose a destination. One action opens its existing route.
- [Animal Crossing: Pocket Camp Complete](https://www.nintendo.com/en-gb/Games/Smart-device-games/Animal-Crossing-Pocket-Camp-Complete-2711347.html) and [Adopt Me!](https://www.playadopt.me/): companions and a place to return to make collection visible. The selected companion occupies the park's platform; the Buddy Room is directly reachable from the HUD. No decorative/fabricated player balances, paid shop, fake presence or progress.
- [Magnific game UI index](https://www.magnific.com/free-photos-vectors/game-ui/2): index for the difference between isometric scenery, menu states, and popups. None of its assets are distributed. Game UI Database was requested but its crawler refused access; no screen attribution is claimed.
- The map and facility screens are their own tasks. Sunbreak Park is artwork, **not** the geography of Khon Kaen, a school gate or a source of location data.

## Data & UI
- Keeps the established browser language and companion keys; URL language takes precedence. The four existing route rewrites remain untouched. Buddy Room route is supplied by the room subsystem.
- 10 switchable companions: two studio renders and eight illustrations as labeled. No fake 3D controls. Project-owned Milo and British Shorthair artwork is unchanged.
- The branded launch state counts only the scenery and currently selected raster companion. It closes on load/error, skips cached assets, provides a skip button and respects reduced motion. No timers, synthetic percentages or autoplay sound.
- Brand, PWA start route, offline page and credits agree. Prompt is self-hosted under SIL OFL; no Google Fonts network request is required at build time. The HUD requests no sensor permissions.
- Verify merged Buddy Room and mode integrations before deployment; the home does not certify payouts or establish live tracking or matches.

## Browser acceptance
Test the production build via `node scripts/qa-sunbreak.cjs` (requires a local Playwright install and its Chromium, or set `MOVEMAI_CHROMIUM` to the installed headless executable). To save evidence to a chosen directory, set `MOVEMAI_QA_OUTPUT`; a different `MOVEMAI_QA_PORT` allows parallel runs. Tests exercise 320×690, 390×844, 768×1024 and 1280×800, all four route responses, selected equipment and CTA, saved companion and language, keyboard dialog dismissal/focus return, actual launch loading on a held scene request, skip and failed-asset reduced-motion fallback. They do not certify camera/GPS on physical phones. No test-server dependency ships to players.
