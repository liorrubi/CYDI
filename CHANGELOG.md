# Changelog

## 0.61.0 - 2026-12-01

Android 0.61.0 (versionCode 92) and web 0.61.0. Coins, purchases, Collection progress, achievements, streaks and
settings you already have stay exactly as they are.

- **New mode: Classic Run.** An endless memory run for one player: shapes come one after another and get harder as
  your hits grow. 60% or more is a hit; a miss costs one of your hearts. You start with 3 hearts and can hold 5, and
  5 hits in a row win one back. Gold flags on the run's track pay coins every 5 hits (+15, +30, +45 ... up to 600 a
  day), and a miss never moves you back.
- **Continue when you run out of hearts:** up to 3 times a run, +2 hearts each, for 150, then 300, then 500 coins.
  After a Continue you get another look at the shape you just missed and a fresh try at it. Your wallet balance is
  always shown during a run.
- **A short visual tutorial** before your first run, which you can skip or replay any time from the "?" button.
- **13 Run achievements** and Run sharing; Classic shapes you complete or improve during a run count on your
  Classic map too.
- **Drawing Streak:** the day's coins are now saved together with the day itself, so closing the app at the wrong
  moment can no longer lose a streak reward.
- **Run has no between-rounds ads.** In the Android app, where ads are available, two optional rewarded ads can be
  offered: a Continue (+2 hearts) instead of paying coins, and tripling a run's milestone coins at its end. Both are
  controlled from the server and can be switched off at any time. Classic's ads work exactly as before.
- **A few bounded usage numbers for Classic Run (no new identifiers):** each round's number in its run, and once
  per finished run its length, Continues offered and taken (coins or ad), whether the ×3 applied and a range of
  runs played. The privacy policy is updated to say so.

## 0.60.0 - 2026-11-30

Android 0.60.0 (versionCode 83) and web 0.60.0. Coins, purchases, achievements and streaks you already have stay exactly
as they are.

- **Streak Saves for streaks worth keeping:** a Save can now be bought once your streak reaches 3 days (Day 3 still
  gives you one free). A 1- or 2-day streak that misses a day simply starts again instead of asking for 300 coins.
  Saves you already hold keep working as before.
- **Tomorrow at a glance:** the streak message after your 5th drawing now also shows what tomorrow pays.
- **Optional streak reminder (Android):** after your first streak day you can ask for one reminder the next day,
  at about the time you usually play. It only appears if you say yes, comes at most once a day, only while that
  day's streak drawings are not done, and can be turned off in Settings. It is a notification created on your
  phone - nothing is sent anywhere to deliver it. Switched on from the server later; until then nothing changes.
- **A few bounded usage numbers on existing events (no new identifiers or events):** whether a player came back
  on the first and seventh day after first opening the game (with their ad test group and reminder choice),
  the reminder choice itself, the streak length when a Save is bought, Saves used on a streak day, and the
  number of games played (as a range) when a between-games ad opportunity comes up. The privacy policy is updated
  to say so.

## 0.59.3 - 2026-10-25

Web 0.59.3 only. Android stays 0.59.0 (versionCode 67); no game, Worker logic, data or settings change.

- **Deep-dive tables fit narrow phones:** on the twelve challenge pages with a scoring breakdown, the "scored example" table is
  about 330px wide and was clipped by up to roughly 50px on a 320px-wide screen, hiding part of its last column. Both tables now
  scroll sideways inside their own frame, so every column can be reached and the page itself never scrolls sideways. Layout only -
  no copy, scoring, route or page-source change; wider screens look exactly as before.

## 0.59.2 - 2026-10-25

Web 0.59.2 only. Android stays 0.59.0 (versionCode 67); no game, Worker logic, data or settings change.

- **Seven challenge pages get their own guides:** the Dog, Cat, Triangle, Lightning Bolt, Gear, Star and Heart practice pages
  were still one shared template with a paragraph swapped. Each now explains its own shape: how the scorer shares its comparison
  points across that shape's parts, a scored example with the attempt drawn over the target and a table of what each typical
  mistake costs, and three drills taken from the shape's geometry. The numbers come from the game's real scorer, computed at
  build time and committed, so the pages run no scorer and make no request. Copy and static images only - no new page, route,
  script or analytics; titles, canonicals and the sitemap are unchanged.

## 0.59.1 - 2026-10-11

Web 0.59.1 only. Android stays 0.59.0 (versionCode 67); no game, Worker logic, data or settings change.

- **Drawing Streak on the website:** /whats-new has an October 2026 entry for the Drawing Streak, and /how-to-play has a short
  "The Drawing Streak" section after "The Daily Challenge" (a day counts at 5 drawings in any mix of modes; coins every day,
  bigger rewards and a celebration on days 3, 7, 14 and 30, Ember Ink for the first 30-day streak; a Streak Save covers a
  missed day). Copy only - no new page, route, script or analytics.

## 0.59.0 - 2026-10-09

Android 0.59.0 (versionCode 67) and web 0.59.0. Coins you already have, and everything you already own, stay exactly as they are.

- **Drawing Streak:** play on consecutive days to build a streak. A day counts when you finish **5 drawings** in
  any mix of modes - Classic, Daily, Multiplayer, 2 Players, Special and the rest each count as one. Every day pays
  a few coins, with bigger rewards and a celebration on days 3, 7, 14 and 30, and a new exclusive **Ember Ink**
  for your first 30-day streak. Your streak and today's progress (0/5 to 5/5) are on Home; tap it for the
  details. A **Streak Save** (earned along the way, or 300 coins) covers a missed day automatically.
- **One streak:** the Drawing Streak replaces the old visit streak. The five streak achievements keep their
  coins and Mega cards and now follow your Drawing Streak; achievements you already earned stay earned, and
  progress you had from visits counts as your starting point, so nothing goes backwards. They are paid the
  moment your streak reaches them, in any mode, with their Mega card, and the day's celebration lists everything
  you earned. The streak is also shown at the top of Achievements.
- **New prices:** Purple, Green and Orange Ink now cost 750, Rainbow Ink 6,000 and Diamond Blue 9,000.
  Categories are priced by how many you've unlocked: 1,000 for your first, 1,250 for the second and 1,500 after
  that - the price is shown on the map.
- **Paid chests:** watching an ad to double a paid chest now adds up to 500 coins. The free Daily Chest still
  doubles in full.
- **Small screens:** on shorter phones, tablets in landscape and laptop-height browser windows, the drawing screen
  keeps Back but hides the header icons while you draw, so the drawing and Done fit without scrolling in every
  mode; the results screen fits better too. On phones the game now stays in portrait (tablets still rotate),
  and the coin offer shows Watch and Keep side by side, both on screen.
- **Built in but switched off for now:** a richer coin offer after Classic games, an "Unlock now" ad for a
  category you're just short of, and a **Streak Rescue**: if you miss a single day without a Streak Save, one
  optional ad on the day you come back can keep a streak of 3 days or more (at most once a week, no coins).
  All three are turned on from the server later and change nothing until then.
- **A few bounded usage numbers on existing events (no new identifiers, permissions or SDKs):** streak coins
  (with the streak day as a range and the kind of play that completed the day), Streak Save purchases and the
  first time a streak reaches 3, 7 and 30 days.

## 0.58.0 - 2026-10-08

Android 0.58.0 (versionCode 59) and web 0.58.0. Nothing changes for players until it is switched on: the new ink trial ships turned off, and the ad frequency stays exactly as it is today.

- **Try a premium ink, built but switched off:** when it is turned on, a rewarded ad can unlock
  Rainbow Ink (and later Diamond Blue) for 5 plays, with a small preview of the real ink. It never
  adds ad opportunities in Classic: it takes turns with the usual coin offer on the same moments.
  In Play Together and 2 Players it only appears after you leave the finished game, never between
  rounds or on the results screen where a rematch starts. The ink is only borrowed - buying it in
  the Shop works exactly as before, at the same price, and owning it ends the trial straight away.
- **A small "plays left" tag** shows while a trial ink is on your pen. After the 5th play the game offers
  to watch an ad for 5 more plays - again each time they run out, up to a limit set from the server - or to
  keep it for the normal Shop price (or look it up in the Shop when you still need coins). Once the limit is reached
  it offers only the purchase or the Shop.
  In Play Together and 2 Players this card appears back on the menu / setup screen, never inside a game.
- **Built-in controls:** the trial is turned on, rolled out and tuned from the server without a new
  app version, and can be turned off at any time without taking back a trial already earned.
- **A few bounded usage numbers on existing data (no new identifiers, permissions or SDKs):** which
  offer a rewarded slot showed (coins or ink) and the trial's steps (unlocked, first used, finished,
  how many times plays were added (1, 2, 3, 4, 5+), kept or not, looked up in the Shop), and on a trial ink's Shop purchase whether its trial was
  never received, still running or finished.

## 0.57.0 - 2026-10-03

Android 0.57.0 (versionCode 57) and web 0.57.0. Nobody sees more ads: the ad frequency stays as it is today (same share of players, one break after every 7 games, at most 2 per session).

- **Closing a Watch Ad early no longer leaves the game stuck:** if the ad is closed before the reward,
  the offer ends within a moment (no reward, no "Loading ad..." for a minute and a half, no "ads
  aren't available" message) and you can keep your coins or try again. A reward that was earned is
  still paid exactly once.
- **Coin ads are always x3, and say how many coins:** the old +100 variant is retired. The buttons now
  read `KEEP 35` and `WATCH AD FOR 105` with the coin icon, and the hints around them show the same
  numbers. The coins you already earned stay credited and the ad adds only the difference.
- **Sturdier ad error handling:** a "no ad available" answer is recognised even when the ad SDK
  reports it late or only as a message.
- **Play Together and 2 Players game lengths:** 3, 5 or 10 rounds (default 5); the 15-round option is gone
  from the new app. Games with older app versions that still use 15 rounds keep working.
- **Ad-frequency tests, built but switched off:** the app can now be told remotely to try several
  break frequencies on separate groups of players (3 to 10 games between breaks, 1 to 5 breaks per
  session, within fixed safety limits; these are limits, not settings in use). It ships inactive: nothing changes until it is turned on,
  and it is controlled from the server without a new app version.
- **A few more bounded usage numbers on existing data (no new identifiers, permissions or SDKs):** a short
  summary of how deep a play session went around ad breaks, whether the game after a break was finished,
  which Play Together game of the day it was, and which ad-test group a game belongs to when a test is on.

## 0.56.0 - 2026-10-01

Android 0.56.0 (versionCode 55) and web 0.56.0. Ads load more reliably; nobody sees more ads.

- **Rewarded ads are ready more often:** the ad now loads in the background with a proper
  lifecycle (one load at a time, late loads accepted while still useful, expired ads
  refreshed, app background/foreground handled). Tapping Watch Ad shows a ready ad at once,
  waits only a few seconds for one that is still loading, and otherwise says so straight away.
  The x3 / +100 offer, its timing and its reward values are unchanged.
- **Interstitial ads are ready more often:** the load starts two games before the break, gets
  one retry if it failed, and the break itself never waits for it. How often an ad can appear
  is unchanged (same share of players, one break after every 7 games, at most one per session).
- **Privacy cap fix:** the ad content-rating limit (Teen) is now set once at startup and no
  longer reset by the first rewarded load.
- **Better ad diagnostics:** a few extra bounded fields on existing ad events (error code,
  load time bucket, why an ad was not ready). No new events, identifiers or requests.
- **Remote controls (no new APK needed later):** interstitial share of players 0-100%,
  sessions cap, a separate share for a second break, and a switch to fall back to the previous
  rewarded loading behaviour. Launch values stay at 50% / every 7 games / 1 per session.

## 0.55.3 - 2026-09-29

Web only - nothing changes for players, and Android (0.55.0 / vc53) needs no release.

- **Website analytics no longer double-send with several tabs open:** every open
  playcydi.com page used to pick up and resend the other open pages' pending analytics
  events, so N tabs at once sent 1+2+...+N copies (13 tabs: 91 instead of 13). Each page
  now keeps its own pending events and takes over another page's only once that page has
  closed or stopped. Same requests, same event ids, same retry and recovery; no new
  events, identifiers or requests.
- **Dashboard wording:** the private analytics dashboard's version table now says what a
  gap between Analytics Engine and the exact ledger can mean (resent copies that Analytics
  Engine counted, or missing events in either path).
- **Worker type check is clean again** (the daily share path moved to a browser-free
  module); the served code is unchanged.

## 0.55.2 - 2026-09-29

Web and Worker only - nothing changes for players, and Android (0.55.0 / vc53) needs no
release. The private analytics dashboard (`/admin/analytics`) is rebuilt on the report it
already loaded, and it now costs less to use.

- **Reading the numbers correctly:** a context banner names the range, whether today is
  still running, and which store each day came from (exact ledger, Analytics Engine, or
  the older sampled Durable Object days), with the analytics changes the range crosses.
- **New views from existing data:** versions & rollout (platform x app version), a
  rewarded funnel with explicit denominators (rates on full-data days only) and the x3 vs
  +100 arms, an interstitial funnel, acquisition split into website traffic and Android
  installs, a coin-economy summary, and release markers on the daily trend.
- **Cheaper:** each range is loaded once per session (Reload refetches), and Load economy
  asks for the economy block alone - 8 Analytics Engine queries instead of 14. A normal
  page load is unchanged at one report request.
- **Report fixes (read path only):** the website's visit sources are now separated from
  Android installations, which the old "where visits came from" table mixed in.

## 0.55.1 - 2026-09-29

Web only - Android is unchanged (0.55.0 / vc53 stays the Play release) and needs no
release. **playcydi.com/join works again.** The Play Together lobby tells guests to
"Enter it at playcydi.com/join", but since 0.54.1's real 404s that bare address
answered 404: only invite links (`/join/<CODE>`) were on the Worker's list of real
routes. `/join` now opens Play Together straight on its join form - room code and
nickname - and joining runs the same code as before; an invite link still arrives
with the code filled in.

- `JOIN_PATH` joins the app's own web addresses (`src/app/webPaths.ts`), so the
  Worker's route list and App.tsx read the same constant; nothing else about the
  404 rules changed, and look-alikes (`/joinx`, `/join/abc`, `/JOIN`) are still
  real 404s.
- The page is the app shell, so the Worker serves it with `x-robots-tag: noindex` -
  a utility screen, never a second copy of the homepage in the index.
- Reload and Back/Forward on `/join` land on the join form again.

## 0.55.0 - 2026-09-29

*Entry added on 29 Sep 2026 from the release commits (b980cb4, 78e5f8c, 3b9b854, 9e9492b);
the release shipped without one.*

Android 0.55.0 (versionCode 53) and web 0.55.0.

- **Rewarded Ads Experiment v1** on the Classic result offer: arm A "x3" (control) triples
  the round's coins, arm B "plus100" adds a flat 100; stable 50/50 assignment. Same cadence
  for both arms (first offer after 3 Classic games in a session, then every 5). Replaces
  the periodic x3 bonus on this offer; chest, shop, Special, Mega and Artist keep x2.
  Reward funnel events carry the arm, and a new `reward_continuation` records the next
  Classic game after an offer.
- **One ad per result screen:** a due, loaded treatment interstitial reserves the result
  screen and the rewarded offer stays pending; once an offer renders, that checkpoint
  records `suppressed`. Rewarded events also carry the interstitial arm.
- **Mobile viewport fix:** on Android the prerendered crawlable block no longer sits under
  the app, so rounds no longer inherit scroll offsets; every round start brings the game to
  the top of the viewport.
- Privacy policy wording for the rewarded ad ("optional bonus Coins"); result-screen copy
  "You earned N Coins" for already-credited coins.

## 0.54.2 - 2026-09-28

Web only - Android is unchanged and needs no release. Five challenge pages get a
deeper, shape-specific treatment: the circle, and the four animal pages whose
rendered text still overlapped most after 0.54.1 (owl, pig, snail, bear).

**How the scorer reads the shape.** Each deepened page shows how the 128 comparison
points split across the shape's parts - a part's share of the line is its share of
the points - so a player can see what the score is really made of: on the owl the
eyes take 35%, almost as much as the body outline; on the snail the spiral alone is
30%; on the pig the eyes are only 8%.

**A scored example of the signature mistake.** The same attempt, drawn with one
fixed, slight wobble, scored with and without that shape's most common mistake,
with an overlay of the attempt on the target (owl 93 -> 66 for small, wide-set eyes;
pig 88 -> 61 for a small, high snout; snail 94 -> 73 for a spiral of 1.2 turns
instead of 2.2; bear 88 -> 64 for drifting ears; circle 92 -> 66 unclosed, 73 at 58%
of the size). Plus three practice drills per page, taken from the shape's real
proportions.

**Precomputed, never scored on a page.** `src/content/scoredExamples.ts` builds the
attempts from the real generators and runs the real `scoreAttempt()` at build time;
`scripts/generateScoredExamples.ts` writes the committed `scoredExamplesData.ts` and
the five `/images/seo/*-scored-example.svg` overlays. Pages and the Worker read only
the committed numbers - no API, Durable Object, analytics or scoring call on load -
and `scoredExamples.test.ts` fails if the committed numbers or images drift from the
scorer, or if anything a page loads imports it.

Rendered overlap between the 13 challenge pages: median 0.52 -> 0.40; owl, pig,
snail and bear now 0.38-0.41 against each other (were 0.66-0.69). The What's new
entry for 28 September mentions the five pages.

## 0.54.1 - 2026-09-28

Web only - the Android app is unchanged and needs no release. The site's pages now
say on screen what they only used to say to crawlers, unknown addresses stop
impersonating the homepage, and there is a page that shows the game is maintained.

**Every challenge page explains its own shape, on screen.** The page-specific copy
of the 13 practice pages (the four "perfect" and accuracy pages and the nine "from
memory" ones) lived only in the Worker's crawlable block, which the app removes
when it renders - so a visitor, or any crawler that runs JavaScript, saw one
template with the shape's name swapped in. Measured on the live site, any two
challenge pages overlapped by 90-94% of their rendered text, and
`/drawing-accuracy-test` rendered character for character the same as
`/draw-a-perfect-circle`. The copy now lives in `src/content/challengePageCopy.ts`,
read by both the Worker and `SeoPracticePage.tsx`: each page renders its own h1,
its own lede and an "About this challenge" section (with the geometry diagram on
circle, star and heart). The crawlable HTML is unchanged apart from one word.
Rendered overlap is now 0.38-0.69, and the accuracy test is its own page.

**Real links between challenges.** The "More shapes" strip on a practice page was
six fixed shapes with no link, the same six everywhere; it is now four linked
challenge cards (same category first), and the "Practice" breadcrumb leads to the
`/drawing-challenges` hub instead of the game's shape map.

**Unknown addresses are a real 404.** The assets binding's SPA fallback answered
any path with the prerendered homepage and a 200 - an unbounded set of duplicates
of `/`. The Worker now returns a small `noindex` "Page not found" page instead,
decided from the one ASSETS fetch the request already made (`worker/notFound.ts`),
with the list of real routes built from the app's own route constants (`/play` and
`/play/classic` moved to `src/app/webPaths.ts` so the Worker can read them). No
KV, Durable Object or analytics access, and no extra request.

**What's new.** A new prerendered page, `/whats-new`, lists the player-facing
changes since August with their dates, linked from the site footer and from About.

## 0.54.0 - 2026-09-27

*Entry added on 29 Sep 2026 from the release commit (9f36247); the release shipped without one.*

Web and Android 0.54.0 (Android versionCode 52). Phase 3 client analytics (batched
delivery, exact-event outbox with eventId dedup) and coin-economy analytics reach the web
and the Android app; the Worker had to be live before the Android build reached users.

## 0.53.1 - 2026-09-25

**/s/gear, the Gear Short's campaign alias.** The Short is public, so the alias
exists and points at the page shipped in 0.53.0, `/draw-a-gear-from-memory`,
carrying `utm_source=youtube`, `utm_medium=shorts`, `utm_campaign=cydi_shorts` and
the Short's own video id as `utm_content`.

The id is `bQG9L8gnRUQ`, taken from the published video's own link - capitals and
lowercase alternating around two digits, so the test pins its exact case next to the
redirect, the landing path and the attribution it resolves to.

Fourth Short in the experimental mid-action format, after the star, the lightning
bolt and the triangle. Its drawing came from the capture tool's target tracer rather
than a person, which is why the title asks whether the shape looks easy instead of
claiming anyone scored 88.

The eight earlier aliases are untouched, `/s/` stays out of the sitemap and
disallowed in robots.txt, and an unknown slug still lands on a clean homepage with
no tags.

## 0.53.0 - 2026-09-25

**A challenge page for the gear.** `/draw-a-gear-from-memory` joins the practice
pages, with its card on the drawing-challenges hub. It opens `gear-8` - the
eight-toothed cog the Short actually shows.

The copy is about the specific thing a gear costs a memory: nobody remembers a
number. You remember "a gear" and then draw however many teeth feel right, which is
almost never eight. Even with the count right the spacing drifts, and the flat tops
round off under a fast hand.

Same architecture as the others, no new drawing or scoring code: a real catalogue
target, the normal study countdown, one attempt, the game's own score, and a round
that persists nothing - no coins, no best score, no unlock. Deep in Geometric, so a
new visitor has not reached it and needs the practice exception;
`src/seo/landingPages.test.ts` pins the new path in the list allowed to use one.

The Short this page belongs to is published separately; its `/s/gear` alias follows
in its own release, so the alias never exists while its destination 404s.

## 0.52.2 - 2026-09-24

Web release that ships together with the Worker half of Android 0.53.0 (below) - one
deployment, since the Worker serves the site. Web-visible changes only:

- **Play Together** sends its platform and app version with create, join lookups and the
  room socket; a deliberate "busy" refusal from the server now shows its own message, and
  Create is debounced with a 15 s -> 30 s -> 60 s -> 120 s backoff (no automatic retry).
  The new minimum-version gate never applies to the website.
- **Analytics** batches flush every 30 s instead of 15 s (still immediately when the tab
  is hidden or closed); Shop purchases are sent as `shop_purchase_with_coins`.
- **Privacy policy**: Android full-screen ads between games, and the app version Play
  Together sends.
- **Worker**: `/api/config/ads/interstitial` (fail-closed, nothing published), the
  Play Together minimum-version gate (OFF, no config), the four `interstitial_*`
  analytics events, Android `appVersionCode`, and `app_open` / `result_shared`
  permanently exempt from load shedding.

## Android 0.53.0 - unreleased (versionCode 48 release candidate; 46/47 were Stage-0 debug builds)

**Rewarded bonus is never lost on the way out.** After a rewarded ad had genuinely
granted the ×2/×3 bonus, only the offer's own Continue credited it; Next Shape, Try
Again and Back to Map dropped it and recorded `reward_skipped` for an ad the player had
watched. Every exit now settles an earned bonus exactly once, with the same bonus-round
bookkeeping, and `reward_skipped` is left to offers that were genuinely not earned.
Rewarded loading and showing are unchanged.

**Play Together resilience.** Create, `/info` and the room socket send the platform and
app version (never an ID). The Worker can refuse outdated Android builds with
`multiplayer_update_required` (426, or close code 4426 on the socket) BEFORE any RoomDO
is touched - a KV-controlled gate, OFF by default, keyed on Android versionCode so the
website is never affected, and cached so room operations pay no KV read each. The app
then stops reconnecting for good and shows an Update button. The cost guard's
`multiplayer_capacity` refusal now gets its own message, and Create is debounced and
backs off 15 s -> 30 s -> 60 s -> 120 s with no automatic retry.

**Quota safety.** `app_open` and `result_shared` are permanently never shed (they were
protected only by a KV override during the 24 Sep emergency); EMERGENCY shedding is
otherwise unchanged. The client flushes analytics every 30 s instead of 15 s. Shop
purchases are sent as `shop_purchase_with_coins` (the Worker already stores the legacy
name under it).

**Interstitial production unit wired** (production builds only; debug builds keep
Google's test unit). Still dark until the separate remote config enables it.

The privacy policy now says Play Together sends the app version and platform, and why.

Android-only so far; the web keeps its own APP_VERSION and will number this change
when it ships there.

**Stage-0 fix (vc47).** On vc46 the 120 s safety timeout after the ad's Showed
callback released gameplay while the ad was still up - the Mi 8's WebView never fires
visibilitychange under an interstitial - so the next round started behind it. The
timeout now only frees the ad state and leaves the player on the Result screen; their
next tap continues. A late Dismissed is still reported and changes nothing else.

**Interstitial A/B experiment, built and dark.** Android may show a full-screen ad
between normal Shape Challenge games - only when the player continues with Next
Shape or Try Again, never Back to Map, never in Practice, Pass & Play, Play
Together, Daily, Mega, Artist Pack or Special. Everything is behind its own
fail-closed config, `GET /api/config/ads/interstitial`, deliberately a separate
route: released clients validate `/api/config/ads` strictly, so changing that
object would have turned rewarded ads off on every installed build.

- Remote controls: `enabled` (live - the interstitial-only emergency switch),
  `rolloutPercent` (0-50), `gamesBetweenAds` (5/7/10/12/15/20),
  `maxOpportunitiesPerSession` (1/2/3), and server-side country eligibility from
  the Cloudflare-observed network country (the client only ever sees
  `countryEligible`). Unknown/unsupported countries are never eligible.
- Assignment: a stable hash of the persisted installationId. Treatment is buckets
  [0, p), control the equal-sized mirror [50%, 50% + p), so 5 -> 20 -> 50 only ever
  adds installations. No persisted id means unassigned.
- Cadence: `eligibleGamesSinceLastOpportunity` is persisted and advanced only by a
  completed eligible game, so no app open, config fetch or cold start can create an
  opportunity. Every outcome (control, not_ready, shown, show_failed, suppressed)
  consumes it, symmetrically in both arms.
- Its own ad state (idle/loading/ready/showing), one preload from cadence-1, no
  waiting at the checkpoint, `shown` only from the SDK's Showed callback,
  `interstitial_dismissed` only from its Dismissed callback, and the next round
  starts only after the ad releases gameplay. A rewarded ad shown in the same result
  cycle suppresses the opportunity. Rewarded itself is unchanged.
- Analytics: `interstitial_checkpoint`, `interstitial_continuation`,
  `interstitial_load_failed`, `interstitial_dismissed`, with bounded arm/outcome,
  cadence and failure-reason breakouts (from the numeric GMA error code, never the
  SDK message).

**Android analytics now reports the installed release.** `appVersion` on Android is
the package's own versionName (Capacitor `App.getInfo()`), plus `appVersionCode`,
read at bootstrap; before it is known Android reports `unknown`, never the web
bundle's `APP_VERSION`. Web is unchanged. The same native versionName is now what
`first_open` compares with Play's install version (it compared APP_VERSION, so any
drift between the two silently stopped first_open), and what Settings shows on
Android, with the versionCode.

The privacy policy now discloses full-screen ads between games on Android.

**Not deployed.** The Worker half (the config route and the new events/counters)
must ship before this build reaches any user; until then a batch simply skips the
new events and the missing route keeps the experiment off.

## 0.52.1 - 2026-09-24

**/s/triangle, the Triangle Short's campaign alias.** The Short is public, so the
alias exists and points at the page shipped in 0.52.0,
`/draw-a-triangle-from-memory`, carrying `utm_source=youtube`, `utm_medium=shorts`,
`utm_campaign=cydi_shorts` and the Short's own video id as `utm_content`.

The id is `ZbkTMF7LTTE`, taken from the published video's own link - four capitals
with a digit buried in them, then three more, so the test pins its exact case next
to the redirect, the landing path and the attribution it resolves to.

Third Short in the experimental mid-action format, after the star and the lightning
bolt. Its drawing came from the capture tool's target tracer rather than from a
person, which is why neither the Short nor its copy claims a human scored it.

The seven earlier aliases are untouched, `/s/` stays out of the sitemap and
disallowed in robots.txt, and an unknown slug still lands on a clean homepage with
no tags.

## 0.52.0 - 2026-09-24

**A challenge page for the triangle.** `/draw-a-triangle-from-memory` joins the
practice pages, with its card on the drawing-challenges hub.

The copy is about the gap this shape actually exposes: the triangle is the shape
people are most confident about and least accurate at. Freehand the base tilts,
the apex drifts off the centre line, the two sides come out unequal, and the edges
bow where the hand meant to go straight.

Same architecture as the others, no new drawing or scoring code: a real catalogue
target, the normal study countdown, one attempt, the game's own score, and a round
that persists nothing - no coins, no best score, no unlock. Third in Geometric, so
a brand-new visitor has not reached it and needs the practice exception;
`src/seo/landingPages.test.ts` pins the new path in the list allowed to use it.

The Short this page belongs to is published separately; its `/s/triangle` alias
follows in its own release, so the alias never exists while its destination 404s.

## 0.50.0 - 2026-09-24

**Android now knows where its installs come from.** The app asks Google Play once per
installation which campaign led to the install, through Google's own Install Referrer
library, and reports the same five short labels the website has always used for a
visit - source, medium, campaign, content, term. Nothing Android-specific was invented:
the Play referrer is a query string, so the existing normalizer parses it, clips it to
its closed alphabet and collapses `com.google.android.youtube` onto `youtube` exactly
as it already does for a link.

Two events, and they answer different questions. `install_attributed` says referrer
data was retrieved and was usable; it legitimately fires for an existing installation
the first time it runs this build, so it is not an install count. `first_open` is the
install count, as close as local state can get: it fires when Play reports that the
version originally installed on the device is the version now running, and a marker
says we have not counted it before.

**`first_open` is not exact, and the code says so rather than implying otherwise.**
Clearing app data removes the marker while Play's metadata is unchanged, so the event
can repeat while the original version still matches. An earlier draft tried to bound
that with a 24-hour freshness window and was wrong in the other direction - it silently
dropped every install first opened the next day, which on Play is most of them. The
age survives only as `installAge`, a five-bucket diagnostic that makes the inexactness
visible instead of invisible. It never decides whether the event fires.

A debug build never contacts the service at all. That is the only protection that
holds: a sideloaded APK does not reliably report FEATURE_NOT_SUPPORTED, and a device
that once carried a Play build can still be handed stale Play metadata for the package.
For the same reason, Install Referrer is not used to decide whether an install came
from Play - absence proves nothing there and presence proves nothing.

No device identifiers are involved: no advertising ID, no App Set ID, no SSAID. The
privacy policy gained a paragraph covering the app's install attribution, and the
library merges one normal-protection permission,
`com.google.android.finsky.permission.BIND_GET_INSTALL_REFERRER_SERVICE`.

Also in this release, previously prepared as 0.49.2 but never distributed: the rewarded
ad is warmed at the preview to drawing transition instead of at the offer's own mount,
so the load has the whole drawing phase to finish. Measured at 2.97s on the test device
- inside the 8s timeout, far outside what a player waits at the "Watch Ad" button.
Practice rounds are excluded, because one can never reach the offer.

## 0.49.2 - 2026-09-23

**The rewarded ad is warmed at drawing start instead of at the offer.** Until now
DoubleCoinsOffer asked for the ad from its own mount effect - once the offer was
already on screen - and a rewarded video needs seconds the player does not spend
there. The request now goes out at the preview -> drawing transition, so the load
has the whole drawing phase to finish and the offer's own preload becomes a no-op
when the ad is already waiting.

Measured on the device: the load took 2.97 seconds. Comfortably inside the 8-second
timeout, and far longer than anyone stares at a "Watch Ad" button.

Practice rounds are excluded. One can never reach the offer - `resolveShapeRound`
returns `persist: null`, so no coins are earned and the offer never renders - and
warming for it would be a request nothing could ever show. No other eligibility is
predicted: a failed round and a replay at equal star tier also end without an offer,
but both are outcomes of the attempt rather than properties of it.

Nothing else about ads changes. Reward amounts, the offer UI, the ad units, UMP
consent, the remote kill switch, the load timeout and the cached-ad behaviour are
all exactly as they were, and every gate still lives inside `preloadRewardedAd`.
There are no banners or interstitials.

Android also starts classifying debug builds as internal analytics on its own, from
the APK's `android:debuggable` rather than a localStorage flag that a reinstall used
to wipe along with the installation id.

## 0.49.1 - 2026-09-23

**/s/lightning, the Lightning Short's campaign alias.** The Short is public, so the
alias now exists and points at the page that shipped in 0.49.0:
`/draw-a-lightning-bolt-from-memory`, carrying `utm_source=youtube`,
`utm_medium=shorts`, `utm_campaign=cydi_shorts` and the Short's own video id as
`utm_content`.

The id is `UWZ8uIOM3XU`, taken from the published video's own link - three capital
runs around a lone lowercase u, with an O sitting next to a digit, so the test pins
its exact case alongside the redirect, the landing path and the attribution.

This Short is the second in the experimental mid-action format, published to test
whether the star's reach came from the format or from the subject. Keeping its
traffic on its own alias is what makes that comparison readable.

The six earlier aliases are untouched, `/s/` stays out of the sitemap and disallowed
in robots.txt, and an unknown slug still lands on a clean homepage with no tags.

## 0.49.0 - 2026-09-23

**A challenge page for the lightning bolt.** `/draw-a-lightning-bolt-from-memory`
joins the practice pages, with the drawing-challenges hub card that makes it findable
without the video. It is the first one for a Symbols shape - every earlier page was
geometric or an animal.

The page copy is about what a bolt actually costs a memory: it is not symmetrical,
the step between the two arms sits off-centre, and people add zigzags that are not
in the target because a bolt feels busier than it is.

Same architecture as the others, no new drawing or scoring code: a real catalogue
target, the normal study countdown, one attempt, the game's own score, and a round
that persists nothing - no coins, no best score, no unlock - so it is playable while
Symbols is still locked. `src/seo/landingPages.test.ts` pins the new path in the list
of pages allowed to use the practice exception.

The Short this page belongs to is published separately; its `/s/lightning` alias
follows in its own release, so the alias never exists while its destination 404s.

## 0.48.4 - 2026-09-22

**An empty auction was being reported as a broken SDK.** A rewarded load that AdMob
answers with `ERROR_CODE_NO_FILL` reached analytics as `sdk_error`, because the reason
mapping was a single binary test - "timed out", or else the catch-all. Having no ad to
serve therefore looked exactly like a broken integration.

It was not a theory: on 22 September, 41 failures in one day read as SDK faults, and
no-fill had been ruled out early precisely because the reason said otherwise. A logcat
capture on the device settled it - `AdMob.prepareRewardVideoAd` -> plugin error
`"No fill."` -> `I/Ads: Ad failed to load : 3`.

`classifyLoadFailure()` now tells the three apart. Our own timeout wording is checked
first, so a load we abandoned stays a `timeout`; the SDK's "No fill." becomes
`no_fill`; everything else is still `sdk_error`. The plugin hands JS no numeric code -
its Android side rejects with a Throwable, not a code - so the message text is the only
signal that crosses the bridge, and matching it is the whole change. Load-only on
purpose: a show displays an ad that already loaded, so no-fill cannot surface there.

**This is a diagnosis, not a fix.** No-fill is a normal auction outcome for a
low-volume app, and nothing here makes an ad appear. What changes is that the daily
report will now say "no inventory" instead of sending us after a phantom SDK bug.

**Android returns after eighteen web-only releases.** 0.41.0-0.48.3 were website and
SEO work, so the app has been on 0.40.0 since 1 September. This release carries no new
native code - the Capacitor shell, plugins and configuration are untouched - and almost
nothing users will notice. What it does carry is instrumentation the app has been
missing: correct rewarded-failure reasons, and real `appVersion`/`appBuild` on every
event instead of the `unknown` bucket every report has been reading around.

Rewarded preloading still happens where it always has, when the offer mounts. Moving it
earlier is a separate, already-tested change held back on purpose: it can only help
when there is inventory to win, it cannot create fill, and it would raise request
volume by about a third at the exact moment fill is measurably zero. It waits for a
week of correctly-labelled data.

## 0.48.3 - 2026-09-22

**/s/cat was pointing at the wrong video.** The mapping carried
`utm_content=N4H7VTj59A0`, which is a different published Short - `Can You Beat This
Score?` - so every click from the Cat Short has been filed under a creative the
viewer never watched. The Cat Short is `28ntXVUs-cs`, read from the live channel
rather than from our own records, which is how the mix-up survived this long.

Only the id changed. `/s/cat` still lands on `/draw-a-cat-from-memory` with the same
`utm_source=youtube`, `utm_medium=shorts` and `utm_campaign=cydi_shorts`, the Cat
challenge page is untouched, and no other alias moved.

**Historical analytics are deliberately left alone.** Rows already recorded under
`N4H7VTj59A0` are a true record of what the redirect did at the time; rewriting them
would destroy that. Read Cat traffic as `N4H7VTj59A0` before this release and
`28ntXVUs-cs` after it.

`worker/campaignLinks.test.ts` now pins the correct id, refuses the retired one
anywhere in the map, requires every alias to name a distinct video, and asserts that
no alias ever reaches the sitemap - the class of mistake this was.

## 0.48.2 - 2026-09-22

**/s/star, the Star Short's campaign alias.** The Short is public, so the alias
now exists. Unlike the five before it, its destination was already here:
`/draw-a-perfect-star` has been an indexed page since long before the Shorts
series, so this release adds a way in rather than a page - nothing about the star
page, the challenges hub or any other alias changed.

The tags are the usual ones - `utm_source=youtube`, `utm_medium=shorts`,
`utm_campaign=cydi_shorts` - with the Short's own video id as `utm_content`. The
id is `vcbiASLg-Gk`, taken from the published video's own link: it carries two
capital runs and a hyphen, and lowercasing it or misreading one character would
file every click under a video that does not exist.
`worker/campaignLinks.test.ts` pins the redirect, the landing path, the
attribution the tags resolve to, and the id's exact case.

The five earlier aliases are untouched, `/s/` stays out of the sitemap and
disallowed in robots.txt, and an unknown slug still lands on a clean homepage with
no tags.

## 0.48.1 - 2026-09-22

**/s/snail, the Snail Short's campaign alias.** The Short is public, so the alias
now exists and points at the challenge the video showed:
`/draw-a-snail-from-memory`, carrying `utm_source=youtube`, `utm_medium=shorts`,
`utm_campaign=cydi_shorts` and the Short's own video id as `utm_content`.

The id is `w8zzhQOdSas`, taken from the published video's own link rather than
read off a screen - a lone capital Q and O sit inside a run of lowercase next to a
digit, and one wrong character would file every click under a video that does not
exist. `worker/campaignLinks.test.ts` pins the redirect, the landing path and the
attribution the tags resolve to.

The four earlier aliases are untouched, `/s/` stays out of the sitemap and
disallowed in robots.txt, and an unknown slug still lands on a clean homepage with
no tags.

## 0.48.0 - 2026-09-22

**The snail gets its own challenge page: /draw-a-snail-from-memory.** The Snail
Short goes out today and lands on the challenge it showed. Same build as the
pig's and the owl's: the real catalogue Snail (`ani-snail`), the normal study
countdown, the target disappearing, one attempt, and the game's own score.

A practice round, so it grants and costs nothing - no coins, no best score, no
unlock, no round counters - and it plays whether or not Animals has been reached
in the Shape Challenge.

Its copy is about the spiral, which is the one part of this shape a memory cannot
fake: it has a real number of turns, it starts at the outer edge and ends at the
centre, and it is the first thing that gets smoothed into a vague swirl. The
other common miss is the shell's position - it sits on top of the foot rather
than trailing behind it.

Snail joins the hub at `/drawing-challenges` from the same one list both sides of
that page read.

## 0.47.1 - 2026-09-21

**/s/pig, the Pig Short's campaign alias.** The Short is public, so the alias now
exists and points at the challenge the video showed: `/draw-a-pig-from-memory`,
carrying `utm_source=youtube`, `utm_medium=shorts`, `utm_campaign=cydi_shorts`
and the Short's own video id as `utm_content`.

The id is `yfj8ZejJdVs`, taken from the published video's own link rather than
read off a screen - three scattered capitals and a digit that reads as a letter
at small sizes, and one wrong character would file every click under a video that
does not exist. `worker/campaignLinks.test.ts` pins the redirect, the landing path
and the attribution the tags resolve to.

`/s/cat`, `/s/dog`, `/s/bear` and `/s/owl` are untouched, `/s/` stays out of the
sitemap and disallowed in robots.txt, and an unknown slug still lands on a clean
homepage with no tags.

## 0.47.0 - 2026-09-21

**The pig gets its own challenge page: /draw-a-pig-from-memory.** The Pig Short
goes out today and lands on the challenge it showed. Same build as the owl's and
the bear's: the real catalogue Pig (`ani-pig`), the normal study countdown, the
target disappearing, one attempt, and the game's own score.

A practice round, so it grants and costs nothing - no coins, no best score, no
unlock, no round counters - and it plays whether or not Animals has been reached
in the Shape Challenge.

Its copy is about the snout, because on a pig that is the whole identity: it is
larger and sits lower on the face than memory puts it, and the usual miss is a
neat small oval floating in the middle of the head. The ears are the other one -
they fold forward as triangles rather than standing up as points.

Pig joins the hub at `/drawing-challenges` from the same one list both sides of
that page read.

## 0.46.1 - 2026-09-20

**/s/owl, the Owl Short's campaign alias.** The Short is public, so the alias now
exists and points at the challenge the video showed: `/draw-an-owl-from-memory`,
carrying `utm_source=youtube`, `utm_medium=shorts`, `utm_campaign=cydi_shorts`
and the Short's own video id as `utm_content`.

The id is `FuEiFnzQuSY`, taken from the published video's own link rather than
read off a screen - it alternates case in a way nobody would reproduce by eye,
and one wrong character would file every click under a video that does not exist.
`worker/campaignLinks.test.ts` pins the redirect, the landing path and the
attribution the tags resolve to, as it does for the cat, the dog and the bear.

`/s/cat`, `/s/dog` and `/s/bear` are untouched, `/s/` stays out of the sitemap and
disallowed in robots.txt, and an unknown slug still lands on a clean homepage with
no tags.

## 0.46.0 - 2026-09-20

**The owl gets its own challenge page: /draw-an-owl-from-memory.** The Owl Short
goes out today, and it lands on the challenge it showed rather than on a home
screen. Same build as the bear's and the cat's: the real catalogue Owl
(`ani-owl`), the normal study countdown, the target disappearing, one attempt,
and the game's own score.

A practice round, so it grants and costs nothing - no coins, no best score, no
unlock, no round counters - and it plays whether or not Animals has been reached
in the Shape Challenge.

Its copy is about the two things a memory actually loses on an owl: the ear tufts
are corners of the head outline rather than shapes added to it, and the eyes are
far larger than anyone remembers - drawing them too small and too far apart is
the single change that stops a drawing reading as an owl.

Owl joins the hub at `/drawing-challenges` from the same one list both sides of
that page read, so the card and the crawlable link arrive together.

## 0.45.1 - 2026-09-19

**/s/bear, the Bear Short's campaign alias.** The Short went public today, so the
alias now exists and points at the challenge the video showed:
`/draw-a-bear-from-memory`, carrying `utm_source=youtube`, `utm_medium=shorts`,
`utm_campaign=cydi_shorts` and the Short's own video id as `utm_content`.

The id is `OTByR2NtJk4` and it was taken from the published video's own link,
never read off a screen: it has two capitals in a row and a lone lowercase y, and
a single wrong character would file every click under a video that does not
exist. `worker/campaignLinks.test.ts` now pins the whole round trip - the
redirect, the landing path and the attribution the tags resolve to - for the bear
the same way it already did for the cat and the dog.

Nothing else changes: `/s/cat` and `/s/dog` are untouched, `/s/` stays out of the
sitemap and disallowed in robots.txt, and an unknown slug still lands on a clean
homepage with no tags at all.

## 0.45.0 - 2026-09-19

**The bear gets its own challenge page: /draw-a-bear-from-memory.** The Bear
Short goes out today, and every Short now lands on the challenge it showed
rather than on a home screen the viewer then has to navigate. Built exactly like
the cat's and the dog's: the real catalogue Bear (`ani-bear`), the normal study
countdown, the target disappearing, one attempt, and the game's own score.

It is a practice round, so it grants and costs nothing - no coins, no best score,
no unlock, no round counters - and it plays whether or not Animals has been
reached in the Shape Challenge, which is the whole point of a page a stranger
arrives on.

The page is also a real SEO asset rather than a redirect target: its own title,
description, H1 and self-referencing canonical, its own copy about what a bear
actually costs a memory (the ears sit high on the head outline, and the muzzle is
the feature that moves), and an entry in the sitemap.

Bear also joins the hub at `/drawing-challenges`, from the same one list both
sides of that page read, so the card and the crawlable link arrive together. The
hub's description now says "an animal" instead of naming one - the animal
challenges are arriving a Short at a time, and a list in a meta description goes
stale on every release.

## 0.44.1 - 2026-09-18

Web only, and nothing in the game changes.

**A branded install link: /android.** It is a permanent (301) redirect to the
Google Play listing, so anywhere the Android link is shown - the Facebook Page's
links, a post, a reply in a forum - it reads `playcydi.com` instead of a bare
store URL. Implemented in the Worker next to the campaign aliases
(`worker/index.ts`, `worker/seoPages.ts`); the store URL itself is still the one
`PLAY_STORE_URL` constant the rest of the site uses.

Only `utm_*` parameters travel with the visitor, so a tagged install link keeps
its campaign; everything else in the query string is dropped. An incoming `id`
in particular never reaches Play, which reads the app to install from exactly
that parameter - forwarding it would have turned our own link into an installer
for whatever app the URL named. `worker/androidRedirect.test.ts` pins that down.

The route has no page of its own, so it stays out of the sitemap and is
disallowed in robots.txt, the same treatment `/s/` gets.

## 0.44.0 - 2026-09-18

Web only. The cat catches up with the dog.

**A cat challenge page: /draw-a-cat-from-memory.** The Cat Short went out before
the rule that every Short lands on its own challenge, so its alias has been
pointing at the home screen ever since. The page opens the real catalogue cat as
a practice round - study, hide, draw, score - built on the same practice flow as
the other four, so no new drawing code exists and scoring is untouched. It
persists nothing: no coins, no best score, no completion, no unlock, and it
plays whether or not Animals has been bought.

**/s/cat now lands there.** Only the destination moved; the tags are exactly the
ones the Cat Short has always carried, `utm_content=N4H7VTj59A0` included. This
does NOT consume one of the ten pre-authorized Short mappings - the cat predates
that grant, and the dog is still #1 of the ten.

**The hub lists five.** Cat sits between Heart and Dog on /drawing-challenges,
same card, same preview treatment, same grid.

## 0.43.3 - 2026-09-18

Web only. The "Browse categories" row at the bottom of every practice page was
twelve filled pills with a hover state - they read as buttons, they were plain
spans, and a practice page is the one place that could not honour a press
anyway: it holds no progression state and must not imply any.

They are now plain muted names separated by middots, with one real link under
them - "Explore all 276 shapes" to /draw-shapes-online, where unlocked and
locked categories, the unlock cost and the coin balance actually live. The names
are still a list, still in catalogue order, and still in the rendered page for
search engines. No progression or unlock logic was touched, and no coin or lock
state was added to a practice page.

## 0.43.2 - 2026-09-18

Web only, copy. The challenges hub now says what it is not: one muted line under
the hero - "Practice mode - individual challenges only. The full CYDI game has
276 shapes across 12 categories, progression, multiplayer and more." - with a
small ghost CTA beside it, "Play the full game", into Classic. Someone arriving
from a Short had no way to tell that the four cards were a corner of a much
larger game.

Copy and CTA share one row where there is width for it, so the cards move down
by about 100px on a desktop and not at all in kind: the counts come from the
live catalogue, and the CTA is the same ghost button the practice pages already
use.

## 0.43.1 - 2026-09-18

Web only, presentation only. `/drawing-challenges` shipped yesterday as a
standalone white content document, which is not what the rest of the site looks
like: walking Home → Practice shapes left the CYDI design language behind at the
first click.

It is now rendered by the site itself. The page moved from the content-page
system to the landing-page system, so it is built from `SiteShell`,
`.site-hero`, `.site-shapegrid` and `.site-shapecard` - the same shell, heading
hierarchy and card the practice pages already use - and each card previews its
target with `SiteShape`, the game's own shape renderer, on the light drawing
surface those cards already have. Nothing new was invented to make it fit.

The four challenges now come from one shared list
(`src/content/drawingChallenges.ts`), read both by the Worker for the crawlable
block and by the page for its cards, so the links a crawler follows and the
cards a visitor taps cannot become different sets. The grid is `auto-fit`, so
Spiral, Snail, Bear, Pig and Owl will drop into it without the page being
touched again.

Everything else is deliberately identical: same URL, same title, description,
canonical, H1, sitemap entry and internal links; same four destinations; same
practice behaviour. `/s/dog`, attribution and progression are untouched.

## 0.43.0 - 2026-09-18

Web only. The single-shape challenges now have a home of their own:
**`/drawing-challenges`**.

Until now the only directory of them was a list inside the shape hub's crawlable
block, which meant it either sat at the very bottom of the game screen - after
the categories, Artist Packs and Reset Progress - or was invisible to anyone
running JavaScript. Neither is a destination. The new page is a proper one: a
card per challenge, each with the real target drawn from the game's own
generator, a line about what the shape asks of you, and a link into it. It is a
plain server-rendered content page (`worker/contentPages.ts`), so it carries its
own title, description, canonical and sitemap entry, and needs no JavaScript at
all.

- **Home page**: the existing `Practice shapes →` line now leads there.
- **Shape hub**: the practice list is gone from the bottom of the screen and is
  replaced by one line - `Practice individual drawing challenges →` - so the
  page keeps the internal link without wearing the whole directory. The hub's
  crawlable block no longer carries a second copy of the list either, which
  leaves exactly one practice directory on the site.
- Each challenge page links back to the hub, and the takeover in
  `src/site/crawlableBlock.ts` is back to what it always was: remove the block,
  no special cases.

Adding the next challenge is one entry in the hub's list plus its own page.
Nothing here touches progression: these rounds still cost nothing, unlock
nothing and are playable whether or not their category is bought. `/s/dog` and
every other campaign alias are unchanged.

## 0.42.2 - 2026-09-18

Web only. One line on the home page - `Practice shapes →`, under "More
challenges" - now leads to the shape hub's practice list, so the four
single-shape challenges are reachable from the front door instead of only from
the hub itself or a direct link.

The heading of that list carries an id (`#practice-shapes`), which the home page
links to and which the client re-aims at after it trims the crawlable block: the
browser scrolls to the anchor against the full server-rendered page, and the app
then removes most of that block and renders the game above it, which moves the
target by more than a screen. Nothing was duplicated onto the home page and the
hero, its two buttons and the "More challenges" block are untouched.

## 0.42.1 - 2026-09-18

Web only. The shape hub's "Practice individual shapes" list is now on screen for
visitors, not just in the HTML for crawlers.

The Worker has always served that list inside the crawlable block, and the app
removed the whole block once it took the page over - so the four practice links
(circle, star, heart, and now the dog) were markup nobody with JavaScript ever
saw. On `/draw-shapes-online` only, the takeover now keeps the list and its
heading and drops the rest of the block, including its `<h1>`, so the page still
has exactly one (`src/site/crawlableBlock.ts`). It is the Worker's own markup
that stays, so there is one copy of the list on the page and nothing to keep in
step by hand; it sits where it was already sitting, below the game. Every other
page still hands over exactly as before.

## 0.42.0 - 2026-09-18

Web only. The Dog Short now has somewhere to send people that continues the
video instead of ending it.

**A dog challenge page: `/draw-a-dog-from-memory`.** It opens the real catalogue
Dog as a practice round - study the outline, watch it disappear, draw it back,
get the normal score - and it reuses the practice flow the star and heart pages
already run on (`src/seo/landingPages.ts`), so there is no second drawing engine
and no change to scoring. The round persists nothing: no coins, no best score,
no completion, no category unlock, and the result screen says so. That matters
here because Dog sits inside Animals, a category most visitors have not
unlocked; a practice round is how the page can promise that shape and keep the
promise without handing anything out.

The page carries its own title, description, canonical, H1 and FAQ block like
the other shape pages (`worker/seoPages.ts`), is in the sitemap, and is linked
from the shape hub's practice list. It is one page, for one experiment - not a
page per shape.

**`/s/dog` lands on it.** Campaign aliases can now name a destination path
(`worker/campaignLinks.ts`), so `/s/dog` redirects to the dog page carrying the
Dog Short's tags instead of dropping the viewer on the home screen. The path
comes from the server-side map, never from the request, for the same reason the
tags do. `/s/cat` is untouched and still lands on the homepage, `/s/` stays out
of `robots.txt`, and the attribution and session behaviour behind all of it is
unchanged.

## 0.41.0 - 2026-09-17

Web only. CYDI could not answer the one question that matters after posting a
video - "did that send anyone, and did they play?" - because nothing in the
stack recorded where a visit came from. The first-party analytics had no
referrer or campaign field at all, and the Cloudflare Web Analytics beacon in
`index.html` has never actually loaded, because its build-time token was never
set and the guard there fails closed. This release adds the first-party half.
The beacon is deliberately left as it is.

**Where a visit came from is now recorded, as five short labels.** Source,
medium, campaign, content and term are worked out once when a visit lands -
from the campaign tags on the link, and failing that from the domain that
linked to us - and then ride along with every event of that visit next to the
platform and version fields (`src/services/analyticsAttribution.ts`,
`analyticsAttributionStore.ts`). Every spelling of YouTube collapses onto one
label, including the `android-app://` referrer a link opened from the YouTube
app produces; a visit with no tag and no external referrer is "direct".

**Only labels are kept.** A referrer is cut down to its bare host before
anything is stored, so no full address - neither the one you arrived at nor the
one you came from - ever leaves the device. The privacy policy has a matching
paragraph.

**Attribution lasts exactly one session.** It holds for the whole visit,
including across the separate documents the SEO pages are and across a reload
that drops the tags from the address bar, and it is gone once the session
rolls over. A tab left open for a week cannot keep crediting the campaign that
opened it.

**The report answers it per source, campaign and video.** Arrivals and the
game funnel are broken down by all three, and installations and sessions are
counted per source, so "42 sessions from the Short, 18 of them played" is one
request. Admin → `/admin/analytics` gains a "Where visits came from" card that
opens with that sentence already written out for the video currently being
promoted.

**`/s/cat`** redirects to the homepage carrying that video's tags - a link
short enough to read off a phone screen and type, which the full tagged URL is
not, and which a raw video id would not be either. The tags come from a map in
the Worker, never from the slug, so an unknown alias lands on a clean homepage
instead of inventing a campaign.

Nothing about existing data changed. The new field is optional end to end:
events from builds already in the field are counted exactly as before and get
no source row rather than a made-up one, and day buckets already in storage
read unchanged. No migration. Android sends no attribution at all - there is no
link or referrer inside the app, and calling that "direct" would bury the
website's own direct traffic under the entire app audience.

## 0.40.0 - 2026-08-28

Two halves. The public site gets the pages it never had, and the Android app
gets a visual refresh. The web half went out first, on its own - it never
reaches the app, which loads its HTML from inside the APK and never routes
through the Worker. The Android half is versionCode 30.

**/privacy was serving an empty shell.** The policy has always existed, but only
inside a React component, so the published URL answered with 2.4 KB of empty SPA
shell and no policy text in it at all - invisible to anything that does not run
JavaScript. The text now lives in one place (`src/content/privacyPolicyHtml.ts`)
and is rendered twice: server-side by the Worker for the public URL, and by the
in-app page for `npm run dev` and the Android WebView. Not one word of the policy
changed - the extraction was verified word for word.

**Four new pages**, served as complete documents rather than the app shell, so
there is nothing to execute before the text is there: `/how-to-play`, `/about`,
`/contact` and `/terms`. `/how-to-play` is the substantial one - the round loop,
what each part of the score actually measures and what it is worth, the size
ceiling, stars, difficulty, coins, the Daily Challenge and both multiplayer
modes, plus a worked example scored by the game's own scorer while the page is
being served.

**Navigation.** Every public page now carries the same header/footer links,
including the game pages, where they sit inside the copy block that already
lived below the canvas. Gameplay layout is untouched by design and was measured
to prove it: canvas geometry is identical with the nav, without it, and with the
whole block removed.

**Corrected claims on the existing SEO pages.** The copy said the four scored
components "all count" towards the total; they do not - shape match is 70%, size
20%, coverage and smoothness 5% each. "A large library of shapes" is now the real
276 across 12 categories. Every number the public pages state now comes from
`src/content/publicFacts.ts`, which imports the game's real value where a Worker
can reach it and is pinned to it by a test where it cannot - so a figure on the
site cannot silently drift away from the game again.

Also: two new illustrations generated from the real shape generators (a circle
guide and an attempt-over-target overlay), and the sitemap grew from 8 URLs to 13.

**Android: one look across the core loop.** Home, the round itself and every
result screen now share the same visual language. Studying a shape and then
drawing it happen on a single surface that no longer changes under you, and the
shape you are asked to remember is drawn as a solid line so it can never be
mistaken for the dashed guide you trace against. The Classic, 2 Players and
Multiplayer result screens have been rebuilt to lead with the outcome rather than
make you work it out, and Multiplayer results now fit a full room of eight with
the next action still in view. Nothing about scoring, timing or how the game
plays has changed.

Analytics now records app version on all events and build identity on app opens,
enabling release/build-level analysis without changing existing totals.

## 0.39.1 - 2026-08-23

Fixes for the two drawing faults reported from real multiplayer play, plus the
safety net that was missing around leaving a game.

**A canvas could stop accepting touches while still looking live.** A pointer
whose release never arrived - which happens when a captured pointer's element is
re-rendered, or the system steals the gesture - was remembered forever, and
every later touch was ignored for the life of that canvas. It now heals itself,
and every drawing window opens able to accept a touch whatever happened in the
last one.

**The first stroke of a coached round could jump.** The hint above the canvas was
replaced by a different one below it the instant you started drawing, moving the
canvas 62px out from under a finger that was already on the glass. There is one
hint now, in one place, and only its text changes. It affected the first game in
both 2 Players and Play Together.

**Leaving a live game asks first.** A room carries on without you, so a stray
back press used to cost the round and the seat silently. The back arrow, the
header shortcuts and the Android back button all confirm now. And if the app is
closed mid-match, Home offers to take you back: it reconnects to wherever the
game has actually got to rather than replaying what you missed, and offers
nothing at all once the room is over.

**Analytics.** Mode choice, leave and resume outcomes, Social Points and rank
promotions, and tutorial outcomes - with skipping a tutorial now recorded as a
skip rather than counted as a completion. Counts and settings only, never a
room code, name, seat or drawing.

## 0.39.0 - 2026-08-23

Three ways to play, and a reason to keep playing them with other people.

**A mode selector on Home.** Classic, 2 Players and Multiplayer sit in a small
strip above the cards. Classic is the default and is unchanged; the duplicate
Play Together card is gone, because the selector is now the way in.

**2 Players.** A local mode on one device. Two people enter names, pick 5, 10 or
15 rounds and a difficulty, then take turns: a handoff card names whose turn it
is and waits for a tap, the shape shows for 3 seconds, and there are 20 to draw
it from memory. Neither the drawing nor the score of the first player appears
until both have drawn - the round reveals nothing until every turn is in.
Whoever starts alternates each round, a level round is a real tie rather than a
prize for going first, and the game ends on a champion with confetti.

Every round then ends with both drawings shown over the shape they were given,
with the accuracy and speed that decided it. That includes the last round, which
shows its own results before the champion screen rather than skipping them.

The mode is a pure state machine written over a player list, so three and four
players already work in the engine and its tests; only the setup screen holds
this version to two.

**Social Points and Social Rank.** One prestige tally shared by both social
modes, earned only by playing with other people. A finished live match pays 3 to
first, 2 to second and 1 to everyone else; a finished local match pays a flat 2
to the device, because both names in that mode are labels typed into the same
phone. Ties are settled by standard competition ranking on score alone - nothing
consults submission time, which in a live room would reward the fastest
connection and locally would always reward whoever went first.

Points climb a six-rank ladder from Rookie to CYDI Master, shown after each
social match as a full-width bar that counts up and, on a promotion, fills the
old rank to completion before revealing the new one. They are prestige, not
currency: no shop, no spending, no ad grants them, and they are kept entirely
separate from CYDI Coins.

**Tutorials.** A one-off card introduces the three modes without explaining any
of them. 2 Players and the two Play Together roles each get their own first-run
explanation and their own in-round hints, on seven separate flags, so learning
one mode never silently consumes another's tutorial. "Start Tutorial" in How to
Play re-arms all of them.

**Also.** The auto-submit fix released to the web as 0.38.1 reaches Android
here, and a Play Together room now stamps each match with its own serial, so a
rematch counts as the new match it is.

## 0.38.1 - 2026-08-23

Web-only fix. Android stays on 0.38.0, which is unaffected in practice and
picks this up with its next feature release.

A Play Together round could open with the player's canvas already submitted,
empty, scoring zero before they were allowed to draw. The end-of-window
auto-submit was reading a countdown that lags one render behind a phase change:
the tick that ran it to zero belonged to the expiring three-second look at the
shape, and the render that opened the drawing window still saw that zero. It
needed the DRAWING snapshot to arrive more than one 200ms tick after the
deadline, which a normal connection never does and a congested one does, so it
has been invisible rather than absent. The auto-submit now re-reads the actual
deadline before firing.

## 0.38.0 - 2026-08-23

Play Together: live multiplayer. Two to eight people draw the same shape at the
same time, from a link or a room code, with no account and no install for the
guests.

**How a game runs.** One person creates a room and shares a six-character code
(or the QR / `playcydi.com/join/<CODE>` link that goes with it). The host picks
5, 10 or 15 rounds and Easy / Medium / Hard / Mixed. Each round shows everyone
the same shape for 3 seconds, hides it, then gives 20 seconds to draw it from
memory. Finish early and you keep the time as a speed bonus. After every round
there is a winner reveal and a leaderboard; the host starts the next one. The
highest total at the end is the CYDI Champion, and Play Again keeps the same
room and the same people.

**The server decides everything.** A Durable Object per room owns the phase, the
deadlines, the shape sequence and every score (`worker/roomDO.ts`). Drawings are
scored server-side with the same engine the single-player game uses - unlike the
Daily Challenge, which accepts a client-reported number, nothing here trusts the
client with a score. Round deadlines are absolute server timestamps enforced by
alarms, and clients render them through a measured clock offset: the test phone
sat 1.4 seconds off the server, which is exactly the kind of drift a local timer
would have turned into an unfair round. A player whose phone slept, backgrounded
the app or lost signal rejoins with their seat and score intact and re-syncs from
a full snapshot rather than replaying what they missed. If the host drops, they
keep the role for 60 seconds before it passes to the longest-connected player.

**Deliberately outside the rest of the game.** Play Together awards no coins, no
achievements, no streak and no progression, shows no ads, and has no Shop entry
point. That isolation is enforced by a test that reads the feature's own source
and fails if it so much as imports one of those modules.

**Scoring, recalibrated.** Two long-standing ways to score higher than a drawing
deserved are closed, in single-player as well as multiplayer.

A drawing whose outline was broadly right but visibly wrong in one place could
reach the "Excellent" band, because normalization spreads a large local bulge
into a moderate global offset that averages away. Shape matching is now capped by
a symmetric point-to-contour check at the 90th percentile
(`compareContourDeviation`), which asks how far the worst parts of the outline
sit from the reference rather than how far the average point does. Across a
144-case calibration set this moved locally-defective drawings graded "Excellent"
from three to zero while costing genuinely good drawings 0.5 points.

Separately, a flawless outline drawn at a third of the size still scored in the
80s, because every comparison except `scale` normalizes size away and a
20%-weighted term can only ever dock about twenty points. Size is now a ceiling
as well: past a 15% tolerance, each further 1% of size error removes one point
from the maximum achievable score. Ordinary size variation (0.85x to 1.15x) is
untouched, and across the whole calibration set the ceiling costs good and
near-perfect drawings nothing at all. The four scoring weights are unchanged.

**Shape pools.** Multiplayer difficulty is a new per-shape rating derived from
geometry - parts, total turning, arc length and corner count - generated into
`src/multiplayer/shapeDifficultyTable.ts` and hand-correctable. Five shapes
(Turtle, Lion, Fire Truck, Grapes, Owl) are held out of multiplayer entirely:
each needs more than 15 seconds of drawing across ten or more separate pieces, so
in a 20-second round the clock decided the score rather than the player. They are
untouched in the single-player game. Feather moved from Medium to Hard, where its
ten separate barbs actually belong.

**Also.** A screen wake lock while a room is open, so a phone does not dim while
you watch someone else draw; confetti and distinct sounds for a round win and for
the champion; short haptics on Android at the draw cue and the two wins; separate
first-run tutorials for hosts and guests plus one-at-a-time coach marks through
the first round; and `mp_*` analytics events that carry counts and settings only -
never a room code, nickname, seat, token or drawing.

## 0.37.0 - 2026-08-20

Analytics can now tell one person playing ten rounds from ten people playing one
round each - and can keep our own test devices out of the real numbers.

**Installations and sessions.** Every analytics event now rides with three extra
envelope fields next to the existing `platform`: a random `installationId` that
stays with this browser/app install, a `sessionId` that rolls over after 30
minutes of inactivity, and an `isInternal` flag
(`src/services/analyticsIdentity.ts`). All three are generated locally from
`crypto.getRandomValues`, are never derived from anything about the person or the
device, and are never joined to anything server-side - the Worker keeps only "how
many distinct ids appeared today" per audience and platform
(`src/services/analyticsUsage.ts`). No per-event schema changed, and an older
client that sends none of them is still counted exactly as before.

**External vs. internal.** A device marked as ours - Settings, seven taps on the
version line, or `?internal=1` on the website - has its events counted in a
separate storage bucket. `/api/analytics/report` takes
`audience=external|internal|all` and **defaults to external**, so the day-to-day
numbers are real players only, with test activity reported alongside but never
summed into them. Days recorded before this release are untouched and keep their
existing meaning; nothing is reconstructed backwards.

**New report fields.** `usage` (distinct installations, sessions, and games
started/completed per installation and per session, split by web/android) and
`usageByAudience`, both surfaced in a new "Installations & sessions" card on
`/admin/analytics`. `usage` is null for the all-time view, where per-day id sets
don't exist by design.

The privacy policy's analytics section now describes the two random numbers
directly.

## 0.36.0 - 2026-08-20

SEO Wave 1: two new landing pages, and the machinery to let them open a shape
nobody has unlocked yet without giving anything away.

**Two new shape pages.** `/draw-a-perfect-star` and `/draw-a-perfect-heart` join
the existing three, each with its own title, H1, meta description and copy - the
star's about arm length, tip spacing and ten straight edges, the heart's about the
mirror axis, matching lobes and a bottom point on the centre line. Both carry a
crawlable illustration under `public/images/seo/`, generated by
`npm run seo-images` from the same generator functions the game draws the target
from (`scripts/generateSeoShapeImages.ts`), so a picture can never drift from the
shape it promises. Canonical URLs and sitemap entries come free from the existing
`worker/seoPages.ts` machinery.

**`/draw-shapes-online` is now the hub.** A visible "Practice individual shapes"
section links to Circle, Star and Heart with plain `<a href>` links and a line
each on what makes that shape hard; the shape pages link back to it and to each
other. Its existing copy is untouched. Its CTA moved to the accuracy test, since
the circle now appears in the practice list and a page shouldn't offer the same
destination twice.

**Practice rounds.** The star sits thirteen shapes into Geometric and the heart is
the first shape of a category that costs 1000 coins, so a plain deep link would
have dropped every new visitor on the category map instead of the shape the page
promised. Those two pages now open a practice round: the real canvas, the real
scoring, the real overlay - and nothing kept. No best score, coins, achievements,
completion, category unlock or round counters, which also means an SEO visitor's
99 can never quietly consume the reward a player should still earn later by
legitimate play. `src/app/shapeRoundOutcome.ts` is now the single place a finished
round writes anything, and a practice round resolves to "nothing to write".
Leaving one exits to the category list rather than a locked category's map.

**Practice rounds are visible in analytics, never mixed in.** They report under
their own game type (`seoPractice`) and their own completion event
(`shape_practice_completed`), so SEO-practice usage is measurable while the
shapeChallenge funnel and the report's average score and pass rate stay a
real-play baseline.

## 0.35.1 - 2026-08-19

A fixes-only follow-up to 0.35.0, all of it verified on a real device.

**Readable colour everywhere.** Eight colour pairs sat below the WCAG AA contrast
minimum, all of them in the shared tokens rather than in one screen: the "New
personal best!" banner put light text on gold in dark mode (1.35:1), the primary
button's white label sat on too light a purple in dark mode, the green success
fills and the small "FREE" badges were unreadable in both themes, and form fields
were outlined by a hairline no eye could find. The tokens now carry their own ink
colours, so every screen was fixed at once, and the smallest badges went from 8px
to 11px.

**A home screen that shows the game.** Shape Challenge is the primary action and
now looks like it: the card is the only one carrying artwork - three shapes from
the regular catalog that draw themselves on - and it stands nearly twice as tall
as its neighbours. The other five cards are untouched.

**A friend's challenge makes sense to a first-time player.** The drawing
walkthrough used to open after the target had already flashed past, spending the
one look at the shape a player gets on this screen. It now opens first and the
preview waits for it, the first visit gets the longer preview and the same inline
coach Shape Challenge uses (including "Tap Done"), and Back returns home instead
of dropping a brand-new player into My Challenges. The home spotlight no longer
claims they have never drawn.

**Challenge links open cleanly.** A short link resolves behind an "Opening
challenge…" notice instead of a live, tappable home screen, and a link that can't
be opened says so rather than silently landing on the home screen.

## 0.35.0 - 2026-08-19

**Contextual onboarding.** The five-step intro modal that opened over the home
screen is gone. A new player now gets a single "Start here" spotlight on the Shape
Challenge card, and one tap goes straight into the game - the other modes are
explained by their own existing tutorials the first time the player actually meets
them. The first round is coached inline instead of by a blocking dialog: the shape
preview runs 3 seconds with a visible countdown ("Look at the shape - 3"), then
"Draw it!", then "Tap Done when you finish" with a gentle pulse on Done once the
first stroke lands, and "Tap Next to continue" with the same pulse on Next Shape.
From the second round on there is no coaching at all and no extra modal. Nothing is
persisted beyond the existing flags, so no save data changes and no existing
progress is touched; "Start Tutorial" in How to Play replays the spotlight and one
coached round for anyone who wants it again.

**A first result screen that isn't crowded.** The achievements coach-mark moved to
after the second round, so the first result screen carries the score, the stars, the
reward and one hint and nothing else. The ×2 coin offer still appears on the first
round exactly as before, but its one-time explainer defers to the "Tap Next" hint
rather than stacking on top of it - deferred, not spent, so it still appears on a
later offer.

**Result screen reachable without scrolling on a phone.** The "how to improve" tip
moved out of the score card to below the continue actions, and the score card, the
reward offer and the spacing around them are tighter on screens up to 480px wide.
On a 392x738 phone viewport that is about 145px: the reward offer and Next Shape /
Try Again are now fully visible without scrolling even when the ×2 offer is on
screen, where Next Shape used to sit past the fold. Every score component, the
stars, the offer and the tip still render with the same wording, and desktop and
tablet spacing is unchanged.

## 0.34.1 - 2026-08-17

Fixes only - no new features and no visual changes.

**Touch scrolling on the result screen.** The read-only comparison canvas carried
the drawing canvas's `touch-action: none`, so a 320px-tall block in the middle of
a scrollable screen swallowed every touch gesture that started on it: the result
screen scrolled down (the canvas starts below the fold) but could not be scrolled
back up once the canvas filled the middle of the viewport. Read-only canvases now
scroll normally; the drawing canvas is unchanged and still refuses gestures so a
stroke is never stolen by the page panning under the finger.

**Clearer feedback for Google Play updates.** A flexible update downloads silently
in the background, so accepting Play's dialog looked like it had done nothing. A
short, non-blocking notice now reports what Play itself reports - "Downloading
update…" once the update is accepted, and "Update ready - restart the app to
finish" when the download completes. A declined or failed update still says
nothing, and the update mechanism itself is unchanged.

## 0.34.0 - 2026-08-17

**Android bottom safe area.** Under edge-to-edge (enforced for targetSdk 35+) the
system navigation bar was painted over the bottom edge of every screen, leaving
the last control - `Back to Map` on the result screen - almost entirely covered.
Every screen's bottom padding now adds the real `env(safe-area-inset-bottom)` on
top of its visual padding, so the last button clears the bar with the same gap it
always had. The inset is added rather than max()'d, so a 48dp 3-button bar leaves
real breathing room instead of sitting flush; gesture navigation reports a smaller
inset and gets the same treatment. Web layout is unchanged - `env()` is 0 there,
and the computed padding is identical at every breakpoint.

**Periodic 3× reward bonus.** Every 7th completed Shape Challenge round, the usual
×2 coin offer becomes a ×3 one, marked with a gold "3× BONUS!" banner, a short
pulse and a single celebratory sound (silent when sound effects are off) - inline
in the result screen, never a popup, and with no countdown to the next one. The
×3 is paid only for a confirmed rewarded-ad completion; an ad that is unavailable,
fails or is closed early grants nothing and does NOT cost the bonus, which stays
due for the next offer. A round that pays no coins shows no offer and likewise
cannot swallow the bonus. Chest, shop, mega, special and artist-pack rewards are
untouched and keep their ×2. Bonus offers report on their own `reward_bonus_*`
analytics events so ×2 and ×3 can be compared without disturbing the ×2 baseline.

## 0.33.0 - 2026-08-16

The unified release of the three features already live on the website since
today's Web/Worker deployment, now packaged for Android (versionCode 17).

**Rewarded offer, Android only.** The ×2 offer now states the concrete amounts -
"You earned 35 coins - watch an ad to get 70" - instead of an abstract "double
it?", and the skip button names what it keeps ("Keep 35"). A one-time explainer
appears the first time a rewarded ad is genuinely available, and after three real
refusals of a watchable ad a single per-session reminder appears once. Passing an
offer with no watchable ad behind it is not a refusal and never counts. The
reward mechanism is untouched: doubling still happens only on the SDK's confirmed
reward callback, and the web offer renders exactly as before.

**Shape result screen.** Try Again / Next Shape now sit above the comparison
canvas and stay available while the ×2 offer is open - continuing simply forfeits
the offer (recorded as the same reward_skipped, once, including via the header
back arrow). Try Again becomes the primary button while the shape is still
locked, the score grid compacts to one row so the actions land above the fold on
a typical phone, and a one-time callout points at whichever button continues the
game.

**Create Challenge discovery.** Players who live inside the Shape Challenge loop
never see the home screen's Create Challenge card, so the result screen now
offers it once after 3 completed rounds, with a single follow-up at 8 rounds if
the first was ignored - never a third time. Reaching the Create screen by any
route, or already owning a challenge, stops the prompts for good. A prompt
deferred because another tutorial owned the screen is not burned.

**New analytics events** (already accepted by the production Worker):
`reward_reminder_shown`, `reward_double_tutorial_shown`,
`result_actions_tutorial_shown`, `create_discovery_shown`,
`create_discovery_accepted`, `challenge_created`.

## 0.32.2 - 2026-08-16

**Rewarded-ad requests that never fill are now visible in analytics.** A background
preload that failed to return an ad used to fail completely silently — nothing was
recorded anywhere — so a drop in fill rate would have stayed invisible until the
revenue showed it. Those failures now report as `rewarded_ad_unavailable` with the
existing `timeout` / `sdk_error` reason.

No player-facing change: a failed preload still resolves quietly and gameplay is
untouched. The failure is reported exactly once — a load started by `showRewardedAd`
stays silent, because that call already emits its own `unavailable` for the same
failure, so nothing is double-counted.

Note when reading the numbers afterwards: `rewarded_ad_unavailable` will rise from
near zero, because these events were never counted before. That is the start of
measurement, not a regression.

## 0.32.1 - 2026-08-15

Added the AdSense site-ownership meta tag to `index.html`. It is a passive
identifier only: no ad script is loaded, no ad is requested, and nothing changes
for players on either the website or Android. Serving ads on the web remains
inactive and is a separate, deliberate step.

## 0.32.0 - 2026-08-15

**Search-engine landing pages for the website.** Google previously saw a page
with a title of "CYDI", no description and no text at all - the whole game is
drawn by JavaScript into an empty `<div>`. The homepage and three new URLs now
serve real metadata and a short block of readable copy, so the game can actually
be found by people searching for a drawing accuracy game:

- `/drawing-accuracy-test` and `/draw-a-perfect-circle` open straight on the
  Circle challenge.
- `/draw-shapes-online` opens on the Shape Challenge map.
- Each page has its own title, description, canonical URL, `<h1>`, ~200 words of
  copy, links to the other pages, a "Play More Drawing Challenges" link and a
  quiet Google Play line. Plus `/robots.txt` and `/sitemap.xml`.

**The game still comes first.** All of that copy is appended after the
full-height game container, so it sits below the first screen on every viewport:
someone opening playcydi.com still lands directly in the game, exactly as before.

This is a website-only change and the Android app is untouched by construction -
the copy and metadata are injected by the Cloudflare Worker (`worker/seoPages.ts`),
which Capacitor never talks to, since the app loads its HTML from inside the APK.
Nothing was added to `public/`, so the APK is byte-identical. The one thing the
landing pages ask of the app is which challenge to open, and that request is
re-checked against the player's own unlock state before it is honoured
(`resolveInitialSelection` in `ShapeChallengeScreen.tsx`) - it can never unlock a
shape, pay coins or advance progression. Scoring, coins, progression, unlocks,
achievements, analytics and ads are all unchanged.

Note for future work: `wrangler.jsonc` now sets `assets.run_worker_first`,
because a request for `/` was being answered by the asset server without ever
reaching the Worker. That list *replaces* the default routing rather than adding
to it, so it is written as "everything except the static directories" - a
positive-only list silently swallows `/api/*` the moment a route is forgotten.

## 0.31.0 - 2026-08-12

**Sharing on Android now opens the real Android share sheet.** Every share point
in the game - the header link button, a daily challenge, a Champion boast, a
custom challenge, a result, an Artist Pack drawing - now opens the native
Sharesheet through Capacitor's Share plugin, so a player can send straight to
WhatsApp, Gmail, Messages or anywhere else instead of only copying a link. The
distinction that matters is preserved: shares whose link *is* the content (a
`/c/<id>` challenge or result link) keep pointing at that link, while shares that
are just "come play CYDI" point at the Play Store listing so a recipient lands on
the install page. The website keeps its existing behaviour and its playcydi.com
links, unchanged.

**The website now has a direct link to the Android app.** A "Get the Android
App" card on the home screen opens the Play Store listing. It is hidden inside
the Android app itself, where it would be meaningless.

**In-app update notifications on Android.** When a newer version is available on
Google Play, the app offers Play's own flexible-update prompt once at startup.
It never blocks play: declining costs nothing, the download runs in the
background, and an update that finished downloading is installed at the next
launch rather than interrupting a drawing. Anywhere Play can't answer - the
website, a side-loaded build - it does nothing at all.

**Analytics can now tell the Android app apart from the website**, as a coarse
build-type label only. No new data about players is collected.

## 0.30.0 - 2026-08-11

**Watching a rewarded ad is now the only way to double a coin reward.** The
"solve a short multiplication question instead" route to the same ×2 coins is
gone from user-facing builds. The double is granted exclusively when Google's
ads SDK confirms a completed reward - never on merely opening an ad. When no ad
can be served, or an ad fails, times out or is closed early, nothing is granted
and nothing is offered in its place: the offer banner shows a short "Ads aren't
available right now." note and the player simply keeps the coins they had already
earned. Coins already earned are never at risk. The quiz itself survives only
behind a dev-build flag so the flow stays testable on the dev server, where a
rewarded ad can never be served.

**A capped daily chest double is now charged only when it is actually granted.**
Previously the daily allowance was spent the moment the player tapped "Watch Ad",
so an ad that was unavailable, consent-blocked, failed to load, errored, timed
out or was closed early cost them an attempt and gave nothing back. The counter
now advances only on a confirmed ad reward, matching both the "Chest doubles left
today" label and the store's own "marks one double as used" contract.

**Privacy policy wording updated** to describe ad-based rewards in terms of what
the ads SDK confirms, rather than referring to a non-ad alternative.

## 0.29.0 - 2026-08-11

**Rewarded ads are now shippable, but ship dark.** This build is the first that
can actually serve a rewarded ad: `AD_FLAGS.master` and `AD_FLAGS.formats.rewarded`
are both on, and the production rewarded ad unit resolves from
`VITE_ADMOB_REWARDED_ANDROID`. Nothing serves yet - the remote kill switch
(`/api/config/ads`) is the only remaining gate, it is fail-closed, and it has no
published config at all, so every installed build stays dark until someone
publishes `{ "enabled": true }`. That is the point: launching (and re-killing)
rewarded ads no longer needs a new build or a store review. Every other ad format
is still off at build time. No change to the reward flow, the math-exercise
fallback, or anything a player sees today.

**Ad content capped at Teen.** CYDI is a 13+ title on Google Play with no in-app
age gate, so `AdMob.initialize()` now passes `maxAdContentRating: Teen`. The newer
`AgeRestrictedTreatment.TEEN` signal was evaluated and deliberately skipped: it
only exists in Google Mobile Ads SDK 25.x while the Capacitor plugin pins 24.9.x,
and a major SDK upgrade plus a native override of the plugin wasn't worth it for
that one flag. The deprecated TFCD/TFUA tags are not used.

## 0.28.0 - 2026-08-07

**Dark Mode.** A Light/Dark toggle in Settings now applies across the whole
app - every screen, dialog, and control - via CSS variables and a
`data-theme` attribute, persisted in save data. The drawing canvas itself
stays white on purpose (needed for scoring and to defeat Android's
force-dark heuristic); only its surrounding chrome reacts to theme.

**Rate CYDI.** A "Rate CYDI" card in Settings opens the Google Play listing,
styled like the existing "How to Play" card. No rewards or incentives are
tied to it.

**First-time drawing controls tutorial.** A short one-time "Drawing Tools"
walkthrough now appears the first time a genuinely new player reaches any
drawing canvas - covering all five entry points (Shape Challenge, Daily
Challenge, Special Challenge, Play Challenge, Create Challenge), not just
whichever one they happen to try first. Never shown again once dismissed,
and never interferes with returning players.

**Shop: Drawing Pens price moved into the buy button**, matching the Ink
Colors section's existing style (coin icon + price inside the button
instead of separate text next to it).

## 0.26.0 - 2026-07-13

**Native app (Android) sharing and Daily Challenge now actually work.** Capacitor
serves the app from a virtual `https://localhost` origin on native platforms,
never the real production domain - confirmed live on a physical device that
this silently broke two things: share links built from the page's own origin
pointed recipients at `localhost` instead of playcydi.com, and every Worker API
call (Daily Challenge, short share links, analytics) failed outright. An
absolute URL alone doesn't fix the API calls either - the WebView's own
`fetch` still gets CORS-blocked (the Worker sends no
`Access-Control-Allow-Origin`). Fixed with a new `src/services/nativeApi.ts`:
`getPublicOrigin()` resolves the real origin for public URLs, and `apiFetch()`
routes native requests through Capacitor's native HTTP bridge instead (not
subject to the WebView's CORS policy) - called explicitly from the four
affected call sites, never by patching the global `fetch`/`XMLHttpRequest`. Web
behavior is unchanged. (`shareLink.ts`, `shareApi.ts`, `dailyChallengeApi.ts`,
`analytics.ts`.)

**Android App Links for challenge share links.** `https://playcydi.com/c/{id}`
now opens the CYDI app directly when it's installed - both cold start (app
closed) and warm start (app already open), verified on a physical device with
the challenge opening exactly once either way - and continues opening the
website as before when it isn't. Scoped to exactly that host/scheme/path
prefix via a verified intent-filter (`android:autoVerify`, backed by
`/.well-known/assetlinks.json`), so no other page (Settings, Privacy,
Analytics) is ever associated with the app. Incoming links are validated
(exact scheme/host/path/id) and deduplicated by URL before ever touching
navigation or the network, and reuse the existing share-link import pipeline
rather than a parallel one. (`src/App.tsx`, `src/app/appLinks.ts`,
`android/app/src/main/AndroidManifest.xml`.)

Internal: Android's own `versionCode`/`versionName` (build.gradle) are
separate from this file/`APP_VERSION` and don't need to match it - `versionName`
is currently `0.2.0`.

## 0.25.0 - 2026-07-13

**AdMob-ready rewarded ad infrastructure (dormant — no ads served).** New
`src/services/ads/` module prepares the game for Google AdMob without changing
any gameplay: a central feature-flag config (`adConfig.ts` — master switch plus
a separate flag per format, all off) that resolves Google's public test ad
units in dev and production IDs only from `VITE_ADMOB_*` env vars; a closed,
typed list of rewarded placements (`daily_retry`, `special_retry`,
`daily_chest_bonus`, `mega_challenge_bonus`, `shop_double_reward`); a fail-safe
rewarded-ad service (never throws, never hangs, rewards granted only on an
SDK-verified reward event) with lifecycle events; and an isolated analytics
bridge adding seven schema-validated `rewarded_ad_*` events (placement + generic
failure reason only — the Worker validates them via the shared schema
automatically). Nothing in the game calls it yet; activation later is flag +
adapter + env vars. Covered by 18 new tests.

## 0.24.0 - 2026-07-12

**Guide show/hide toggle on result screens.** Every result screen that overlays
the target guide on the player's drawing (Shape Challenge, Daily, Mega, Special,
custom-challenge results, shared-result links, and Artist Pack results) now has
a small "Guide" switch under the comparison, so players can hide the blue guide
line and admire their drawing on its own. Defaults to visible and resets to
visible on every new result. Implemented as a shared `ResultComparison`
component (canvas + legend + toggle) that replaced the seven copies of the
overlay/legend markup; the Artist Pack reply comparison (sender's drawing vs.
yours) intentionally has no toggle since both drawings are the point.

**Paid chest doubles limited to once per day.** Chests bought in the shop can
now have their reward doubled only once per day (was 3). The free Daily Chest
is still exempt and can always be doubled.

## 0.23.0 - 2026-07-12

**Private admin analytics dashboard at `/admin/analytics`.** A single
self-contained static page (`public/admin/analytics.html`, no dependencies, no
CDN, noindex) that displays the existing anonymous analytics — a view layer
only, on top of the token-gated `/api/analytics/report`. Tabs for Today / Last
7 days / Last 30 days / Since analytics launch; KPI cards (App opens — counts
launches, not users — games started/completed, shares, completion & share
rates, plus the other event totals); SVG daily-trend charts; a by-game-type
table covering every game type including Daily Challenge, Special Challenge,
and Custom Challenges (aggregates only); and a collapsible Top content table
for built-in content — personal challenge identifiers are never recorded
per-item, so they can't appear. The admin token is entered on the page, held
only in sessionStorage, sent only as an Authorization header (never in the
URL, code, or console), with a Log out button and automatic sign-out on 401.
All report data is rendered via DOM APIs (no innerHTML).

**Report endpoint extension (read-only).** `/api/analytics/report` gains
`period=range&start&end` (rolling window, max 31 days, one batched storage
read) with an optional `series=1` zero-filled per-day array for charts, and
`period=alltime` exposing the since-launch totals ingestion always kept.
Every report response now sends `Cache-Control: no-store`. Event collection,
validation, storage format, and the existing daily/weekly/monthly periods are
untouched. (`worker/analyticsDO.ts`.)

## 0.22.2 - 2026-07-12

**Fix: "Unlock Everything" didn't unlock ink colors or pen skins.** The
Settings QA/testing toggle (Lock Management) forced open every category,
shape, and Mega card, but ink colors and pen skins were missed and still
required real purchases. Both now honor the override the same way categories
already did — every ink color and pen skin reads as owned while the toggle is
on, with no fake ownership persisted, so turning it back off correctly
reverts to only what was actually bought. Settings copy updated to describe
the full scope. (`services/penColorStore.ts`, `services/penSkinStore.ts`,
`services/unlockOverrideStore.ts`, `screens/SettingsScreen.tsx`.)

## 0.22.1 - 2026-07-12

**Drawing Pens shop polish.** Owned pen skins now show the same **✓ Owned**
badge as Ink Colors, instead of a Select/Selected button pair — equipping a
different owned skin stays the job of the in-game pen style picker, mirroring
how ink color selection already worked. Tapping a locked skin in that picker
now deep-links straight to its card in the Shop's Drawing Pens section and
briefly highlights it, the same way tapping a locked ink color already jumped
to Ink Colors. (`screens/ShopScreen.tsx`, `app/routes.ts`, `types/GameMode.ts`,
`App.tsx`, and every drawing screen's locked-skin handler.)

## 0.22.0 - 2026-07-12

**Drawing Pens — cosmetic pen skins.** A new Shop category, alongside Ink
Colors: 7 collectible pen designs (Basic Pencil free, up through Improved,
Magic, Golden, Rainbow, Royal Quill, and Galaxy Pen at 20,000 coins), bought
with coins and equipped independently of ink color. Skins only restyle the
cosmetic pen that follows the pointer while drawing — they never touch stroke
data or scoring. A new **pen style** picker sits in-game next to the existing
ink color picker on every drawing screen, with a clearly distinct trigger icon
(the actual equipped pen's illustration, on a neutral button) so it can't be
confused with the ink-tinted color swatch beside it — which itself now carries
a paint-drop icon for the same reason. Purchases and the equipped skin persist
in the existing save data. (`app/constants.ts`, `services/penSkinStore.ts`,
`components/PenSkinGlyph.tsx`, `components/PenSkinMenu.tsx`,
`components/PenColorMenu.tsx`, `components/DrawingCanvas.tsx`,
`screens/ShopScreen.tsx`, and every drawing screen.)

**Fix: header coin counter could freeze mid-count.** The header's count-up
animation ran on `requestAnimationFrame`, which browsers fully pause while the
tab is hidden/backgrounded — a purchase or reward made right as the tab lost
focus could leave the number stuck until (or unless) the tab regained focus.
Switched the tween to `setInterval`, which only throttles in the background
instead of pausing outright. (`components/CoinIndicator.tsx`.)

**Ink Colors renamed from "Pen".** Purple/Green/Orange/Rainbow "Pen" are now
"Ink" in both the Shop's Ink Colors cards and the in-game ink color picker, to
avoid clashing with the new Drawing Pens naming. (`app/constants.ts`.)

## 0.21.0 - 2026-07-12

**"Draw It Back" — Artist Pack results are now a two-way challenge.** Opening a
shared Artist Pack result gains a **Draw It Back** button (only for artworks that
are still published): it drops you straight into that same artwork, and after you
finish, the result screen shows **your drawing next to the sender's** (never the
reference guide) and a **Send Back** button that shares a fresh link carrying only
*your* drawing. The chain can continue in both directions indefinitely. It reuses
the existing `"a"` share plumbing — the link now also carries the artwork id so the
recipient's app can re-resolve the exact same catalog artwork locally, with a
validated, backward-compatible field (older links simply don't offer Draw It Back).
Share and Send-Back messages now include a clear call to action and the link
("Think you can beat me? Draw it back! 🎨"). (`src/screens/ArtistPackScreen.tsx`,
`SharedArtistResultScreen.tsx`, `services/shareLink.ts`.)

**Anonymous, aggregate usage analytics (server-side).** A new Cloudflare Durable
Object records privacy-preserving counters — `game_started`, `game_completed`,
`result_shared`, and the pre-existing events — rolled up by day/week/month, game
type, category, and content. There is **no player, browser, or IP identifier and
no per-event log**, only running totals; a private, token-gated report endpoint
exposes completion and share rates for the owner. Everything routes through the
existing central `trackEvent`, so a future swap to GA4/Firebase touches no call
sites. (`worker/analyticsDO.ts`, `src/services/analyticsSchema.ts`,
`src/services/analytics.ts`.)

**Reliability, security & accessibility pass** (from a code review):

- A crafted share link can no longer freeze the recipient's browser: decoded
  share payloads are now bounded — point count, display-string length, and total
  size — so a self-contained hash link can't smuggle a pathologically large
  drawing to render. Legitimate links are unaffected. (`services/shareLink.ts`)
- Daily Challenge score submission is hardened with per-identity rate limiting and
  tighter input validation, and its trust model (scores are client-reported) is
  now documented in code. (`worker/dailyChallengeDO.ts`)
- The drawing surface and the result/shared comparison canvases now carry
  accessible labels, so screen readers announce them instead of skipping unlabeled
  graphics; decorative emoji in share buttons are hidden from assistive tech.
- Internal: analytics report reads are batched into one multi-key get; share ids
  are longer (harder to enumerate, existing links still resolve); the
  Asia/Jerusalem date helper is now a single shared source.

## 0.20.0 - 2026-07-12

The **Nimco Design** Artist Pack gained a third published artwork, **"Saxophonist"**
— a musician in a conical straw hat (nón lá) playing a saxophone, drawn from
Nimrod Cohen's high-contrast black-and-white silhouette photograph. It is an
image-derived trace (Canny edge pass over the frame, skeleton-graph walk, RDP)
followed by an owner-directed minimal outer-contour closure pass that bridged
the hat's cone/brim outline and the neck-to-torso connection along the real
silhouette — leaving the saxophone, the hat's straw ribs, and all proportions
untouched. 26 pen-lift parts; scores cleanly through the normal draw/score flow
on desktop and mobile. (`src/engine/artistPackLibrary.ts`; reference line-art in
`artist-source-files/nimco-design/approved-line-art/man.ts`.)

## 0.19.0 - 2026-07-12

Sharing an **Artist Pack** result now opens a dedicated result page that shows
**only the player's own drawing** — never the reference artwork, the draw-along
guide, or any blend of the two — alongside the score, the artwork name, the pack
name, and the artist credit. This holds even when *Show Guide* was on while
drawing: the guide is a structural impossibility in the share, not a rendering
choice, because the share payload carries only the player's strokes and has no
target field at all. Only `published` artworks are shareable (drafts/approved
never expose a link).

The feature reuses CYDI's existing share plumbing rather than adding a parallel
one: a new `"a"` share type rides the same KV short links (`/api/share`,
`/c/<id>`) and link-unfurl image, with the self-contained `#a.` hash link as the
offline fallback. The unfurl preview image is likewise the player's drawing
only. New `SharedArtistResultScreen.tsx`; `ShapeOverlayCanvas` now renders the
attempt alone when given no target; share encode/decode in
`services/shareLink.ts` + `services/shareApi.ts`; worker support in
`worker/index.ts` + `worker/shareImage.ts`.

Internal: added a dependency-free `node:test` suite (`npm test`, run via a small
TS-resolve hook in `scripts/`) asserting that a share built with the guide
active contains the attempt and never the guide, in both the payload and the
link.

## 0.18.0 - 2026-07-12

"Nimco Design" gained a second published artwork, **"Basketball Hoop"** — a
chain-net hoop shot from below, now a playable drawing challenge in the artist
pack alongside "Portrait Study". It is an image-derived trace of the artist's
photograph (the rim and its mounting bracket read as one closed silhouette, with
the handmade irregular chain net hanging below), 42 pen-lift parts, and scores
cleanly through the normal draw/score flow on desktop and mobile.
(`src/engine/artistPackLibrary.ts`)

Internal: added a project-local `create-artist-shape` Claude Code skill
(`.claude/skills/`) that documents and scripts the artist-image → draft-artwork
workflow used to produce this piece. No player-facing effect.

## 0.17.1 - 2026-07-11

"Nimco Design" now shows a real profile photo instead of the generic 🎨 emoji,
on both its Artist Packs card and its pack page. The photo is a square/circular
crop (cropped, never stretched) served from `public/images/artists/`, sharp on
retina/mobile, with accessible alt text "Nimco Design". `ArtistProfile` gained
optional `avatarImageUrl` / `avatarImageAlt` fields (falling back to
`avatarIcon` when unset), used by `ArtistPackCard.tsx` and `ArtistPackScreen.tsx`.

## 0.17.0 - 2026-07-11

Shop chest keys now have a **per-tier purchase cooldown**: buying a chest tier
(Iron/Copper/Silver/Gold/Platinum) locks that same tier out for 60 minutes -
other tiers stay independently purchasable on their own timers. The Buy button
shows a live `MM:SS` countdown and re-enables itself automatically the instant
the cooldown ends, no refresh needed. The cooldown is re-checked at the moment
of the click (before any coins are spent or reward rolled) to prevent
double-spends from stale UI state or rapid double-clicks, and the per-tier
"available again at" timestamps are stored in the central save data so the
lockout survives a refresh or restart. The free Daily Chest is untouched by
this change. (`src/screens/ShopScreen.tsx`, `src/services/chestCooldownStore.ts`,
`src/services/saveData.ts`)

Also: "Nimco Design"'s traced portrait ("Portrait Study") is now owner-approved
and published, so the Artist Packs section shows it as a real, openable pack
instead of the "Coming Soon" placeholder card. (`src/engine/artistPackLibrary.ts`)

## 0.16.1 - 2026-07-11

Artist Packs visibility tweak: the Artist Packs section and each pack card now
always show in production, even before a pack has any published artwork. A pack
with nothing published renders as a disabled **"Coming Soon"** card (no arrow, no
progress bar) that players cannot open. The published-only guarantees are
unchanged and still enforced: only `published` artwork can ever be displayed,
opened, shared, drawn, scored, or reached by direct navigation; unpublished
artwork stays out of the production bundle. In development the Coming Soon card
remains openable so the owner can still review drafts. "Nimco Design" therefore
now appears as a Coming Soon card (its portrait stays `draft`, unpublished).

## 0.16.0 - 2026-07-11

Introduced **Artist Packs** - themed drawing-challenge packs built around a real
artist, shown in their own section beneath the normal categories on the Shape
Challenge screen (not as a regular category or a separate game mode). Each pack
has an artist profile (name, avatar, short bio, external website link) and its
artworks each carry a visible credit line. New files: `src/engine/artistPackLibrary.ts`
(pack/artwork data + filtering helpers), `src/services/artistPackStore.ts`
(per-artwork best scores), `src/screens/ArtistPackScreen.tsx` (pack detail + draw
flow), and `src/components/ArtistPackCard.tsx` (entry card), wired through a new
`artistPack` route (`routes.ts`, `GameMode.ts`, `App.tsx`) and section in
`ShapeChallengeScreen.tsx`. Packs are always free - there is no unlock cost,
purchase, or coin charge.

Owner-controlled publishing is built in: every artwork has an explicit
`draft` / `approved` / `published` status, and **only `published` artwork is ever
shown to or opened by players**. Unpublished artwork is excluded from the
production bundle entirely (tree-shaken via a dev-only guard) and is visible only
in development for review; a pack with no published artwork stays hidden from
players. There is intentionally no in-app upload, runtime image conversion, admin
panel, or automatic publishing - artwork is authored offline and added as data.

On an Artist Pack result screen, players can now **Share** their score (challenge
name, score, pack name, and artist credit, via CYDI's existing share sheet), and
during drawing they can toggle **Show Guide** to keep the target outline visible
as a non-interactive overlay (it never becomes part of the drawing; scoring is
unchanged). The first pack, "Nimco Design" (Nimrod Cohen), ships with no published
artwork yet, so it is not player-facing.

The data model reserves optional per-artist affiliate fields (`affiliateUrl`,
`affiliateLinkId`) and emits an `artist_pack_link_clicked` analytics event, so an
affiliate program can be switched on later with no structural or UI change; the
outbound link uses the configured affiliate URL verbatim, otherwise the artist's
website.

## 0.15.0 - 2026-07-10

Added a provider-agnostic analytics foundation, designed so a future Android/Google
Play build can plug in Firebase Analytics or GA4 without touching any game code.
All game code now calls one function, `trackEvent(eventName, params)` in the new
`src/services/analytics.ts`, instead of ever calling a provider SDK directly. Today
it ships with no real backend registered (there's no GA4/Firebase project yet), so
every call is a safe no-op until a provider is registered later via
`registerAnalyticsProvider(...)` - zero call-site rewrites when that day comes.

A handful of representative, fully anonymous events are wired in as a starting set:
`app_open` (`App.tsx`), `shape_completed` (`ShapeChallengeScreen.tsx`),
`purchase_completed` (`ShopScreen.tsx`), and `mega_card_unlocked`
(`megaChallengeStore.ts`). Privacy is enforced inside `trackEvent` itself, not just
by caller discipline: event names are restricted to a fixed, typed list, and a
case-insensitive key denylist strips anything resembling a name, email, or player/
user/device ID from every event's params before it ever reaches a provider.
Analytics is automatically off during local development (`npm run dev`) unless a
developer explicitly flips `localStorage["cydi.analyticsDebug.v1"] = "1"`, in which
case events are logged to the console instead for testing. Every provider call is
wrapped in try/catch and never awaited, so a slow, broken, or blocked analytics
provider can never affect gameplay.

Separately, Cloudflare Web Analytics (`index.html`) now provides general site
metrics - visits, referrers, performance - independent of the code above. It only
loads on the real production hosts, and only when a real beacon token is supplied
at build time via the `VITE_CF_WEB_ANALYTICS_TOKEN` env var (see `.env.example`) -
never a hardcoded placeholder, and it fails silently if blocked or unset.

The Settings privacy policy (`SettingsScreen.tsx`) is updated to accurately
describe this: aggregate Cloudflare metrics plus a small set of anonymous in-game
events that never include a name, email address, player ID, or other directly
identifying information.

## 0.14.0 - 2026-07-10

Added a persistent, twinkling glitter effect to the Diamond Blue pen
(`DrawingCanvas.tsx` / `global.css`): tiny star-shaped sparkles pop in along
the stroke as the player draws with it, then settle into their own slow,
randomly-timed infinite shimmer instead of fading away, so a finished Diamond
Blue drawing stays glinting. Purely cosmetic - the sparkle layer sits above
the canvas with `pointer-events: none` and never touches stroke points or
scoring - and stays cheap on mobile via compositor-only opacity/transform
animation, a throttled spawn rate, and a concurrency cap; sparkles are only
cleared on Clear/Undo/switching shapes, and the effect respects
`prefers-reduced-motion`.

Tapping a locked ink color from the pen menu (🖊️) now deep-links straight into
the shop's Ink Colors section instead of dropping the player on the shop's
front page (`ShopScreen.tsx`, `routes.ts`, `GameMode.ts`, and every screen that
hosts the pen menu). The shop auto-scrolls to the specific color's card and
briefly flashes it with a highlight ring so it's obvious what they were sent
there for. No pricing or purchase logic changed - once bought, the color is
selectable from the pen menu as usual.

## 0.13.0 - 2026-07-10

Lowered the one-time Mega Challenge unlock cost from 20,000 to 10,000 coins
(`constants.ts`), making the feature reachable much sooner.

Reworked the shop's Mega Cards section for players who haven't unlocked the
Mega Challenge yet (`ShopScreen.tsx` / `global.css`). Instead of loading a lock
message into every card, there's now a single prominent "Open Mega Challenge
first" call-to-action below the album progress bar that takes the player
straight to the Shape Challenge screen where the feature is unlocked. The pack
cards stay visible but their price buttons read "🔒 1500/2000/3500/6000" and are
inert - tapping one shows a brief toast and never spends coins, pulls a card, or
opens a random pack. Once the Mega Challenge is unlocked the CTA disappears and
the packs return to normal.

## 0.12.0 - 2026-07-10

Added a cosmetic drawing-pen overlay (`DrawingCanvas.tsx` / `global.css`): a
small pen icon now appears next to the touch/cursor point while the player is
drawing, follows the pointer with a smooth trailing animation, and fades out
when they lift off. It's purely visual - `pointer-events: none`, driven by
writing `transform` straight to the DOM (no React re-render per move) plus a
short CSS transition, so it stays light on mobile and never touches the
points, accuracy, difficulty, or scoring. The nib is tinted to match the
selected pen ink color. Positioned just off the contact point (lifted higher
on touch devices) so it never hides where the player is drawing, and it
respects `prefers-reduced-motion`. Groundwork for future purchasable pen skins.

## 0.11.3 - 2026-07-10

Fixed the "double your reward" multiplication quiz (`DoubleCoinsOffer.tsx`)
sometimes rejecting keystrokes in its answer field on mobile/tablet devices,
especially Android tablets - `type="number"` inputs are known to be unreliable
on some of those keyboards. Switched to `type="text"` with `inputMode="numeric"`
and a digits-only filter on input, which keeps the numeric keypad but avoids
the native number-input bug.

## 0.11.2 - 2026-07-10

Mobile-only readability pass, two screens:

- Shape Challenge (`ShapeChallengeScreen.tsx` / `global.css`, `AppHeader.tsx`):
  fixed dark-on-dark text in the Mega Challenge entry card on narrow screens
  (title now solid white, subtitle/badge/progress bar all readable against
  the gradient), fixed the header icon row stranding a lone "Settings" icon
  on its own line by forcing a balanced wrap point, tightened top spacing so
  content starts higher, guaranteed the category grid stays 2 columns down
  to 320px, and raised contrast on category card progress text. All changes
  are scoped to `max-width: 768px` / `480px` media queries - desktop is
  unchanged.
- Mega Challenge Album (`MegaChallengeScreen.tsx` / `global.css`): removed
  the small difficulty fire-icon row under each card name, replaced the
  tiny "Play ▸" label with a clear "Start Challenge" pill button, and
  reworded/re-styled the played state as a matching outlined "Best score:
  X%" pill instead of plain muted text.

## 0.11.1 - 2026-07-10

Hotfix: existing players' saves (from before per-shape best-score
tracking shipped) have no `specialChallenge.bestScores` field, which
crashed Special Challenge with an uncaught error the moment a drawing
finished scoring, leaving the screen stuck on "Analyzing..." forever.
`getSpecialChallengeBestScore` / `recordSpecialChallengeScore` in
`specialChallengeStore.ts` now fall back to `{}` when the field is
missing, matching the normalization pattern already used for Mega
Challenge saves.

## 0.11.0 - 2026-07-10

Redesigned the Shop's Mega Cards section to feel more game-like and
rewarding: an intro line explaining the packs, a "Mega Album: X / 12
collected" progress bar, bigger card-framed pack icons with a clear
rarity ladder (plain Random, subtle Rare border, glowing gold Epic,
premium cyan-glow Legendary), a "X cards left" badge per pack, and a
clickable "Mega Cards" heading that jumps straight to the Mega Challenge
Album. No changes to purchase logic or pack prices.

- Special Challenge now rotates its featured shape daily instead of
  staying fixed on one shape: the target is deterministically picked
  from the Fantasy category by calendar date, so every player sees the
  same shape on a given day and it changes at local midnight. An intro
  card timer shows "New shape in HH:MM" until the next rotation.
- Special Challenge rewards now pay only the improvement over that
  shape's previous best score (tracked per shape) rather than the full
  tier reward on every replay, matching Shape Challenge's existing
  best-score economy.

## 0.10.0 - 2026-07-10

Reordered the Home screen so Shape Challenge leads and is visually
highlighted (thicker accent border, purple glow ring, slight scale-up),
with Daily Challenge right after it, then Create Challenge, My Challenges,
and Shop.

- Reworked several shape drawings for better geometric construction and
  detail: turtle, butterfly, horse, lollipop, hockey stick, crown, kite
  shield, gem, treasure chest, at-sign symbol, and bluetooth symbol.
- Swapped the Special Challenge's featured shape from the dragon to the
  castle.

## 0.9.0 - 2026-07-10

Added an onboarding tutorial for new players: a short 5-step intro modal
(`OnboardingTutorialOverlay`) that walks through the main game modes -
welcome/scoring, Shape Challenge, Daily Challenge, Create & Share, and
Coins & Shop.

- Shows automatically on a player's first visit only; a new
  `onboardingTutorialShown` save flag plus a `completedRounds === 0` guard
  keeps it from popping up for existing players whose saves predate the
  flag.
- Each step has a big icon, a colored title matching the home-card accent
  of that game mode, a short description, progress dots, and Next / Start
  Playing navigation; Back (hidden on the first step) returns to the
  previous step and Skip dismisses at any time. Fully keyboard-accessible
  (focus trap, Escape closes).
- The How to Play screen (`InstructionsScreen`) gained a "Start Tutorial"
  button that replays the tutorial on demand.

## 0.8.0 - 2026-07-10

Added the Mega Challenge: a long-term collectible card album of 12 premium
drawings (Rare / Epic / Legendary), reached from a festive entry card on the
Shape Challenge screen.

- The feature itself starts locked and opens permanently for a one-time
  20,000-coin payment (celebratory unlock animation, first card granted
  free). Without enough coins a short "Need 20,000 coins..." message shows.
- New album screen (`MegaChallengeScreen`): hero card with collection
  progress, responsive card grid (2/3/4 columns), open cards with rarity
  frames and best scores, locked cards as mystery cards with a patterned
  card back and an unlock button.
- Cards unlock either through existing achievements (one condition = one
  achievement, no duplicates) or with coins - specific unlocks from the
  album (2,500/4,500/8,000 by rarity) and random card packs in the Shop
  (1,500-6,000).
- Each card is playable as a drawing challenge with the standard
  preview/draw/score flow; first passing score pays a one-time rarity-based
  completion reward (300/600/1,200), and 90+ marks the card ✨ Perfect.
- Completing the whole album awards the permanent "Challenge Champion"
  title: a celebration screen with sharing, plus a 👑 badge in the app
  header on every screen.
- The 12 drawings live in a separate `megaShapeLibrary.ts` (kept out of
  `SHAPE_LIBRARY` so journey/achievement counts stay honest), built
  geometrically in a structural style: crown, trophy, sword, rocket, robot,
  castle, wizard hat, treasure chest, pirate galleon, legendary key,
  phoenix, thunder hammer.
- The Settings "Unlock Everything" test toggle now also force-opens the
  Mega Challenge and all its cards, without writing to real progress - and
  never fakes the permanent Champion title.

## 0.7.1 - 2026-07-05

- Fixed "Next Shape": clicking it from the result screen previously reused
  the same component instance with stale phase/result state (only the ghost
  target visually updated). Added `key={selectedIndex}` so each shape gets a
  fresh mount, correctly landing on a new "Study the shape" preview.
- Added encouragement on a missed attempt (score below 70): a gentle,
  synthesized two-note dip sound (`playEncourageSound`, still no external
  audio) plus a random supportive message ("Not bad!", "Try again!", "So
  close!", etc.), shown the same way the celebration banner is for a pass.

## 0.7.0 - 2026-07-05

Added sound and celebration on passing a Shape Challenge level.

- `src/engine/soundEngine.ts`: a short success chime synthesized entirely
  in-browser via the Web Audio API (oscillator tones) - no audio files,
  samples, or third-party sound effects, so there's no copyright risk.
- Passing a level (score 70+) now plays that chime and shows a random
  encouraging banner ("Great job!", "Well done!", etc.).
- Added a 🔊/🔇 `SoundToggleButton`, persisted in `localStorage`, shown in
  the shared `AppHeader` (covering every screen that uses it) plus the two
  result screens that render without a header.

## 0.6.1 - 2026-07-05

Replaying an already-passed shape and succeeding now shows "Next Shape"
straight away (jumping to the shape right after it, already unlocked),
instead of forcing a trip back to the map first.

## 0.6.0 - 2026-07-05

Added two ways to see the target shape more clearly in Shape Challenge.

- Result screen now shows `ShapeOverlayCanvas`: the target shape (gray,
  semi-transparent) overlaid with the player's own attempt (blue), with a
  legend, so it's visually clear what to improve.
- Added a "Show Guide" toggle during the drawing phase itself, letting the
  player keep the target visible (same semi-transparent ghost style) while
  actively drawing, to trace and build skill — the canvas stays fully
  interactive while the guide is shown.

## 0.5.1 - 2026-07-05

Clicking "Try Again" after a failed (or passed) Shape Challenge attempt now
returns to the "Study the shape" preview phase first, instead of jumping
straight back to a blank drawing canvas — giving the player another look
at the target shape before their next try.

## 0.5.0 - 2026-07-05

Made the scoring engine noticeably stricter about actual shape correctness.

- `comparePointArrays` (`src/engine/comparePaths.ts`) now uses root-mean-square
  point-to-point distance instead of a plain mean, which punishes localized
  mismatches (e.g. a star's concave points not matching a circle's constant
  radius) far more than an averaged distance did.
- Rebalanced `SCORE_WEIGHTS` so `shapeMatch` — the only sub-score that
  actually measures shape correctness — dominates the total (0.65 → 0.85),
  since `coverage`/`smoothness`/`scale` were propping up scores for clearly
  wrong shapes that happened to be a similar size.
- Verified: a circle drawn against a star target dropped from 85 to 53; a
  random scribble dropped further to 5; identical and reverse/rotated
  redraws are unaffected (still 100).

## 0.4.1 - 2026-07-05

Locked shapes on the Shape Challenge map no longer reveal any preview of
the shape itself — only the 🔒 icon and name are shown, removing the
dimmed outline that previously hinted at what was coming.

## 0.4.0 - 2026-07-05

Added a Shape Challenge level map.

- Entering Shape Challenge now opens a map screen showing all 52 shapes at
  once (`ShapeChallengeScreen`'s new `ShapeMap` view), each rendered with a
  small SVG outline preview (`src/components/ShapePreviewIcon.tsx`).
- Shapes are strictly sequential and never repeat: a shape is locked (dimmed
  preview, 🔒 icon, not clickable) until every shape before it has been
  passed (score 70+); completed shapes stay unlocked, show their best score
  as a badge, and can be replayed any time to improve it.
- Removed the old auto-advancing/looping progression — progress is now
  driven entirely by `progress.levelIndex` as a strict unlock frontier, with
  no wraparound back to the first shape.

## 0.3.0 - 2026-07-05

Expanded Shape Challenge with more levels and a progression gate.

- Grew the shape library from 8 to 52 shapes (`src/engine/shapeLibrary.ts`),
  ordered by increasing difficulty: circle, regular polygons (3-12 sides),
  point-stars (4-10 points), heart/arrow/crescent moon, multi-petal flowers
  (3-10 petals), zigzags, waves, growing spirals, many-toothed gears, and
  finally self-intersecting Lissajous curves.
- Added a pass threshold (`SHAPE_CHALLENGE_PASS_SCORE = 70`): scoring below
  70 disables "Next Shape" and shows an inline message; the required score
  is now also shown up front, next to the current level's best score.

## 0.2.0 - 2026-07-05

Added Shape Challenge mode: a system-generated progression loop.

- Added `src/engine/shapeLibrary.ts`: eight original, parametrically generated
  target shapes (circle, square, triangle, star, heart, spiral, infinity,
  arrow) ordered by increasing difficulty, reused by the existing scoring
  engine with no changes to it.
- Added `src/services/shapeChallengeProgress.ts` for `localStorage`-backed
  progression state (current level, per-shape best score) under the
  `cydi.shapeChallenge.progress.v1` key, with the same defensive-parsing
  approach as challenge storage.
- Added `ShapeChallengeScreen`: study/draw/analyze/result loop against the
  current level's generated shape, with Try Again (retry) and Next Shape
  (advance, looping back to the start after the last shape) actions.
- Added a fourth Home screen card, "Shape Challenge", alongside the existing
  three (the "Daily Challenge — Coming Soon" placeholder is unchanged).

## 0.1.0 - 2026-07-05

Initial CYDI MVP: local-only Create Challenge loop.

- Scaffolded fresh with Vite + React + TypeScript.
- Added a shape-agnostic vector-based scoring engine (`src/engine/`): path
  normalization (dedupe, arc-length resample, center, scale), point-array
  comparison with reverse-direction handling, and closed-shape rotational
  start-point search.
- Added `localStorage`-backed challenge persistence (`src/services/challengeStorage.ts`)
  under the `cydi.challenges.v1` key, with defensive parsing so corrupt data
  never crashes the app.
- Added Home, Create Challenge, My Challenges, and Play Challenge (with an
  embedded Result state) screens, wired together with simple state-based
  routing (no router dependency).
- Added a shared `DrawingCanvas` component supporting mouse/touch/pen input,
  a fixed single continuous stroke, and an optional ghost-preview overlay
  reused for the pre-attempt "study the shape" phase.
- Added `LEGAL_NOTES.md` documenting IP/trademark guardrails.
