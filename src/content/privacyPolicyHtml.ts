/*
 * © 2026 Lior Rubinovich. All rights reserved.
 * Unauthorized copying, modification, distribution, or commercial use is prohibited.
 */
// THE single source of the Privacy Policy text.
//
// Two very different renderers read this one string:
//   - src/screens/PrivacyPage.tsx  - the React page, which is what the Android
//     WebView and `npm run dev` show at /privacy.
//   - worker/contentPages.ts       - the server-rendered public page, which is
//     what a browser (and a crawler) gets from playcydi.com/privacy.
//
// Before this module existed the policy lived only in the React component, so
// the public /privacy URL served a 2.4 KB empty SPA shell with no policy text in
// it at all - invisible to anything that does not run JavaScript.
//
// RULE: this file must stay dependency-free (no imports, no import.meta, no
// Vite-injected globals) for the same reason engine/scoringConstants.ts does -
// the Worker bundles it, and anything unbundleable there throws at module load.
//
// The markup is plain HTML rather than JSX so both renderers can use it
// verbatim: React injects it with dangerouslySetInnerHTML (safe - this is
// static, self-authored content with no user input anywhere in it), and the
// Worker concatenates it into the page document.

/** Shown at the top of the policy. Update both when the policy text changes materially. */
export const PRIVACY_EFFECTIVE_DATE = "14 July 2026";
export const PRIVACY_LAST_UPDATED = "1 December 2026";

/**
 * The policy body: everything between the page title and the closing copyright
 * line, so each renderer can wrap it in its own chrome (the app's card, or the
 * public page's <main>).
 */
export const PRIVACY_POLICY_HTML = `
<p class="status-text">
  CYDI (“Can You Draw It?”) is a casual drawing game available on the web at
  <a href="https://playcydi.com">playcydi.com</a> and as an Android app. This policy explains what
  information the game collects, how it is used, and the choices you have. CYDI does not require an
  account, a login, or your real name to play.
</p>

<h2>1. Information We Collect</h2>

<h3>Stored on your device</h3>
<p class="status-text">
  Most of your data never leaves your device. It is saved in your browser’s (or the app’s) local storage
  on the device you play on:
</p>
<ul class="status-text privacy-list">
  <li>Your game progress, scores, achievements, unlocked shapes, categories, ink colors, and pen skins.</li>
  <li>Your settings: difficulty level, sound preference, selected pen, and (Android app) whether the optional streak reminder is on.</li>
  <li>Any challenges you create in the game.</li>
  <li>
    An anonymous player ID that is randomly generated on your device the first time you play and is not
    linked to your real identity.
  </li>
  <li>
    An optional display name that you may choose. It is entirely optional; if you do not set one, the
    default is “Anonymous Player.” Users should not enter their real name, contact details, or other
    personal information as their display name.
  </li>
</ul>
<p class="status-text">
  This on-device data is not automatically sent to us. Clearing your browser/app data, switching devices,
  or reinstalling can erase it. On Android, your device may include it in your own Google account backup.
  You can also move it yourself using the in-game Backup &amp; Transfer code feature.
</p>
<p class="status-text">
  <strong>Optional streak reminder (Android app).</strong> If you choose to turn it on, the app asks Android for
  permission to show notifications and then schedules at most one local reminder a day on your device. The reminder
  is created and shown entirely on your device: nothing is sent to us or to anyone else to deliver it, and it uses no
  push service or notification token. It is off unless you turn it on, and you can turn it off at any time in
  Settings or in Android’s notification settings.
</p>

<h3>Information sent to our servers</h3>
<p class="status-text">
  Some optional features send a limited amount of data to our servers (hosted on Cloudflare):
</p>
<ul class="status-text privacy-list">
  <li>
    <strong>Daily Challenge leaderboard:</strong> when you play the Daily Challenge, we send your anonymous
    player ID, your chosen display name, the challenge (episode) ID, and your numeric score (an integer
    from 0–100). Your drawing itself is never sent — only the score. If you set a display name, it appears
    next to your score on the public Daily Challenge leaderboard, visible to other players.
  </li>
  <li>
    <strong>Shareable links:</strong> when you create a short share link for a challenge or result, the
    shared content (the challenge or result data, including a simplified version of the drawing) is stored
    so the link recipient can open it. These share entries do not include your player ID or display name,
    and they automatically expire after 180 days. Links you share as a full web address instead (a link
    containing a long “#…” fragment) are self-contained — that data lives only inside the link and is not
    sent to or stored by us.
  </li>
  <li>
    <strong>Play Together (multiplayer):</strong> when you create or join a Play Together room, we hold a
    short-lived game session on our servers so everyone in the room stays in sync. It contains the room
    code, the nickname you type for that game, a randomly generated seat identifier and access token for
    your place in the room, and the live game state — the current round, each player’s scores, and
    whether each player has finished drawing. Your drawing IS sent for this mode, because scoring happens
    on our server rather than on your device; it is used only to calculate that round’s score and is
    not stored after the round is scored. So that you can get your seat back if your connection drops,
    the app also sends your anonymous player ID when you join; it is kept only inside that room and is
    deleted with it. Nothing from the room is linked to your progress or to any other mode.
  </li>
  <li>
    <strong>How long a Play Together room lasts:</strong> a room is temporary by design. It is deleted
    automatically once nobody has been connected to it for 30 minutes, and nothing from it is kept
    afterwards — the nickname, the scores and the game state all go with it. Play Together nicknames and
    results are not saved to your profile, do not affect your progress, coins or achievements, and are not
    used to build any long-term record. As with display names elsewhere in CYDI, please do not use your
    real name or any contact details as a nickname.
  </li>
</ul>

<h3>Game content updates</h3>
<p class="status-text">
  CYDI may download updated game content, such as shapes, categories, level ordering, and related
  metadata, from our servers. This content may be cached locally on your device for faster loading and
  offline use. The downloaded game-content catalog does not contain personal information and is not linked
  to your real identity.
</p>

<h3>Analytics</h3>
<p class="status-text">
  We use analytics to understand how the game is used and to improve it. Analytics events record
  non-identifying facts such as “a shape was completed” or “an item was bought with in-game coins,”
  together with a small set of attributes: the app version, whether it is the Android app or the website,
  the general country (see below), and details of the game event itself. Events never include your name,
  email, player ID, IP address, or display name — identifying fields are blocked before an event is sent
  and again on our server.
</p>
<p class="status-text">
  Our server stores these event records — without any of the random installation or session numbers
  described below — for about 3 months, and keeps longer-term statistics only as aggregate totals. On the
  website, we also use Cloudflare Web Analytics for aggregate site metrics (such as visits, referrers, and
  performance). This is disabled during development.
</p>
<p class="status-text">
  To balance the game’s coin economy, analytics events also record game-economy details: how many coins a
  game or reward paid, what coins were spent on and that item’s in-game price, progress milestones such as
  unlocking a category, and your coin balance, number of games played and days since you started playing
  as <strong>ranges</strong> (for example “1,000–2,500 coins”) — never your exact coin balance. The
  days-since-you-started range is calculated on your device; the start date itself is never sent. We also record,
  once each, that you played again on the first and on the seventh day after you first opened the game (with the ad
  test group you are in and whether the streak reminder was on), whether you turned the optional streak reminder on
  or declined it, and, for a Streak Save, the streak length as a range. When a
  bonus-Coins rewarded ad is offered, we also record whether an ad was available and how the offer relates to
  your next unlock, again as ranges. When a rewarded ad offers a premium-Ink trial instead, we record which ink
  was offered and the trial’s steps (granted, first used, finished, each time more plays were added by watching
  an ad - counted in a range up to 5+ - and whether the ink was then kept or looked up in the Shop) and, when
  one of these inks is bought with coins, whether its trial was never received, still running or already
  finished and how many times plays were added, with no additional identifier. For Classic Run, events also record
  that a round was played as part of a run and its round number, the coins paid at run milestones and by the
  end-of-run ×3 bonus, and - once per finished run - how many rounds and hits it reached, how many Continues were
  offered and taken and whether each was paid for with in-game coins or by watching a rewarded ad, whether the ×3
  offer applied, and the number of runs played so far as a range, again with no additional identifier. CYDI Coins
  cannot be bought with real money, so none of this involves payment information.
</p>
<p class="status-text">
  If an analytics event cannot be sent right away, the app may keep it on your device for up to 5 days and
  send it on a later launch. So that such an event is never counted twice, some important events (for
  example app opens, coin purchases, and ad outcomes) carry a random one-time event number; our server
  keeps these numbers for 7 days only to recognise duplicates, and then deletes them.
</p>
<p class="status-text">
  Play Together sends the same kind of aggregate events — for example that a room was created, that a game
  of a given length and difficulty started, or that a round finished. They carry only counts and settings,
  such as how many players were in the room and which round number it was. They never include the room
  code, any nickname, your seat in the room, or anything you drew.
</p>
<p class="status-text">
  When you create or join a Play Together room, the app also tells our server which app version it is
  (for example “0.53.0”) and whether it is the Android app or the website. This is used only to
  check that your version can still play online, and to ask you to update if it cannot. It is not
  stored with the room, and it does not include the random installation or session numbers described
  below.
</p>
<p class="status-text">
  So that we can tell “one person played ten rounds” from “ten people played one round each,” an analytics
  event also carries two randomly generated numbers: one that stays the same for this installation of the
  game, and one that identifies the current play session. They are created on your device, are not derived
  from your identity, your account, your IP address, or anything about your device, and are not used to
  track you across other apps or websites. On our server they are used only to count how many distinct
  installations and sessions there were on each day. Each day’s list of these numbers is stored separately
  from the event records, grouped only by platform and by the visit labels described below, and is not
  currently deleted automatically. Clearing the app's or browser's local data starts a new random number.
</p>
<p class="status-text">
  Analytics events also record a two-letter network-country code, inferred from the connection as seen by
  our hosting provider (Cloudflare). This helps us understand where the game is played and whether
  technical or advertising issues are concentrated in particular countries. Your device is never asked
  where it is, and CYDI requests no location permission. It is country level only: no city, no region, no
  coordinates, no GPS, and no network operator. We do not store your IP address. The country code is stored
  with event records and in aggregate totals, never together with your player ID or the installation and
  session numbers. The country of a connection may also be used, at the moment of a request, to decide
  whether certain features — such as full-screen ads — are available in your region. If you use a VPN or
  proxy, the country recorded is the one your connection appears to come from, which may not be where you
  are.
</p>
<p class="status-text">
  On the website, an analytics event also carries a few short labels describing how that visit reached us —
  for example “youtube”, “shorts” or the name of a campaign — taken from the campaign tags in the link you
  followed and, failing that, from the domain of the site that linked to us. We record only these short
  labels: never the full address you arrived at, never the full address you came from, and nothing about
  the page you were reading. The labels are read once when the visit starts and are used only to count how
  many visits and sessions each source brought, and how many of those visitors went on to play.
</p>
<p class="status-text">
  The Android app records the same kind of short labels once, for the installation itself. The
  first time it runs, it asks Google Play which campaign led to the install and keeps only those
  same few labels &mdash; for example &ldquo;youtube&rdquo; or the name of a campaign. Alongside them
  it records whether this looks like the first launch of a newly installed app, and roughly how
  long ago the install happened as a coarse range (under a day, under a week, and so on) rather
  than a time. We never store the full referral address. Nothing here identifies your device or
  your Google account: no advertising ID, no device ID and no account details are read or sent for
  this purpose.
  The app asks Google Play this once per installation and not again.
</p>

<h3>Advertising (Android app)</h3>
<p class="status-text">
  The CYDI Android app may offer optional rewarded advertisements through the Google AdMob / Google Mobile
  Ads SDK. Rewarded ads may be offered in exchange for optional in-game rewards, such as bonus Coins,
  temporary access to a premium Ink (for example, a few plays with Rainbow Ink), or, in Classic Run, two extra
  hearts to continue a run or tripled milestone coins at the end of a run; the reward is shown before you choose
  to watch. In Play Together and 2 Players, a rewarded offer may appear only after a completed game and never
  during active gameplay. In Classic Run, a rewarded offer may appear only between rounds - when you run out of
  hearts, where you can instead continue with in-game coins or end the run, or on the end-of-run summary. Watching is entirely your choice: you can always decline and simply continue, and any
  coins you have already earned are yours either way.
</p>
<p class="status-text">
  The Android app may also show a full-screen advertisement between games, at a natural transition such as
  moving on to the next shape, starting the next round of a Classic Run, or starting another attempt - never
  in the middle of a round. These ads are
  not tied to any reward, and closing one simply returns you to the game. They are served by the same
  Google Mobile Ads SDK, only after the same consent check, and involve the same data described below.
</p>
<p class="status-text">
  A reward that depends on an ad is granted only when an ad is actually served and completed in the way
  Google’s ads SDK itself confirms as a completed reward. If an ad cannot be requested, cannot be shown, or
  does not reach that confirmation, no ad-based reward is granted. Declining, closing, or skipping an ad
  never reduces the coins you have already earned.
</p>
<p class="status-text">
  Before requesting an ad, the app checks with Google’s User Messaging Platform (UMP) whether ads may be
  requested and shows a consent form where one is required. If ads may not be requested, no ad is requested
  and no ad-based reward is granted.
</p>
<p class="status-text">
  When ads are served, the Google Mobile Ads SDK may automatically collect and share the following for the
  purposes of advertising, measurement, analytics, and fraud prevention, subject to your consent choices
  and Google’s policies:
</p>
<ul class="status-text privacy-list">
  <li>Your IP address.</li>
  <li>
    Your approximate (general) location, which is derived from your IP address rather than from device
    location services. CYDI requests no location permission and never collects precise or GPS location.
  </li>
  <li>Your product interactions, including app launches, taps, and video views.</li>
  <li>Diagnostic and performance information.</li>
  <li>Device and account identifiers, including your Advertising ID and App Set ID.</li>
</ul>
<p class="status-text">
  On Android, the app declares the advertising ID (AD_ID) and Android Privacy Sandbox permissions used by
  the ads SDK. For more information, see “How Google uses information from apps that use its services” (
  <a href="https://policies.google.com/technologies/partner-sites">
    https://policies.google.com/technologies/partner-sites
  </a>
  ).
</p>
<p class="status-text">
  The <strong>web version</strong> of CYDI does not load any advertising SDK and makes no ad requests.
</p>

<h3>Connection data</h3>
<p class="status-text">
  As with any website or online service, our hosting provider (Cloudflare) processes basic connection
  data such as your IP address at the network level in order to deliver requests. CYDI itself does not
  read, log, or store your IP address. The one thing CYDI keeps from that connection is the coarse country
  code described under Analytics above.
</p>

<h2>2. How We Use Information</h2>
<ul class="status-text privacy-list">
  <li>To run the game and save your progress and settings on your device.</li>
  <li>To operate the Daily Challenge leaderboard and the challenge-sharing features you choose to use.</li>
  <li>To run Play Together rooms and keep everyone in a room in sync.</li>
  <li>To understand aggregate usage and improve the game.</li>
  <li>When enabled, to show optional rewarded ads, and full-screen ads between games in the Android app, through Google AdMob with your consent.</li>
</ul>

<h2>3. Advertising &amp; Consent Choices</h2>
<p class="status-text">
  Where required, a consent form is shown before any ad request, managed through Google’s User Messaging
  Platform. Where applicable, a “Privacy Options” entry is available in the app’s Settings so you can
  review or change your ad-consent choices at any time. For more information about how Google uses data in
  its advertising products, see Google’s resources linked below.
</p>

<h2>4. Service Providers</h2>
<ul class="status-text privacy-list">
  <li>
    <strong>Cloudflare</strong> — hosts the game and all of its server features (Daily Challenge
    leaderboard, share links, Play Together rooms, and the storage and reporting of analytics, using
    Cloudflare Workers, Durable Objects and Workers Analytics Engine) and provides aggregate web analytics.
    Cloudflare privacy information:
    <a href="https://www.cloudflare.com/privacypolicy/">https://www.cloudflare.com/privacypolicy/</a>.
  </li>
  <li>
    <strong>Google</strong> — provides the AdMob / Google Mobile Ads SDK and consent tooling used in the
    Android app (when advertising is enabled). Google Privacy Policy:
    <a href="https://policies.google.com/privacy">https://policies.google.com/privacy</a>. How Google uses
    data for advertising:
    <a href="https://policies.google.com/technologies/ads">https://policies.google.com/technologies/ads</a>.
  </li>
</ul>

<h2>5. Data Retention</h2>
<ul class="status-text privacy-list">
  <li>
    <strong>On-device data</strong> stays on your device until you clear it (for example by clearing app
    or browser data, or uninstalling). We do not keep a copy.
  </li>
  <li>
    <strong>Share links</strong> stored on our server automatically expire after 180 days.
  </li>
  <li>
    <strong>Daily Challenge leaderboard</strong> entries (anonymous player ID, display name, your best score
    and when it was submitted) are kept for each daily challenge you take part in, and the top three of each
    finished challenge appear in the public history. They are not deleted automatically; they are retained
    until deleted by us or in response to a deletion request. Unclaimed top-three prizes wait until the app
    claims them.
  </li>
  <li>
    <strong>Analytics event records</strong> (without names, player IDs, or installation or session numbers)
    are kept for about 3 months. Aggregate totals derived from them are kept indefinitely.
  </li>
  <li>
    <strong>Daily lists of random installation and session numbers</strong> are not currently deleted
    automatically (see Analytics above).
  </li>
  <li>
    <strong>Event de-duplication numbers</strong> are deleted after 7 days. <strong>Events waiting on your
    device</strong> are discarded after 5 days.
  </li>
  <li>
    <strong>Play Together rooms</strong> are deleted automatically 30 minutes after the last player
    disconnects.
  </li>
</ul>

<h2>6. Your Rights &amp; Choices</h2>
<p class="status-text">
  To ask us to delete data held about you, see
  <a href="https://playcydi.com/delete-data">Request data deletion</a> or email
  <a href="mailto:privacy@playcydi.com">privacy@playcydi.com</a>.
</p>
<ul class="status-text privacy-list">
  <li>
    You can clear your on-device data at any time through your browser or Android app settings, which
    removes your local progress and your anonymous player ID.
  </li>
  <li>You can play without setting a display name; leave it as “Anonymous Player” to stay unnamed.</li>
  <li>Where advertising and consent apply, you can review or change your choices via Privacy Options in Settings.</li>
  <li>
    Leaderboard data is associated with a randomly generated device ID and any optional display name you
    choose. You can find and copy your Privacy Request ID in Settings and include it when requesting access
    to or deletion of leaderboard data.
  </li>
  <li>
    Short-link share entries are not associated with your player ID or display name. To request deletion of
    a share entry before its automatic 180-day expiry, provide us with the complete share URL.
  </li>
  <li>
    Depending on where you live, you may have additional rights (such as to access or delete personal
    data). Contact us and we will respond as required by applicable law.
  </li>
</ul>

<h2>7. Children</h2>
<p class="status-text">
  CYDI is intended for a general audience and is not directed to children under 13 (or the minimum age of
  digital consent in your region). We do not knowingly collect personal information from children. The
  game requires no account or real name, and users are instructed not to enter personal information as
  their display name. The default profile name is “Anonymous Player.” If you believe a child has provided
  us with personal information, please contact us and we will delete it.
</p>

<h2>8. Virtual Coins &amp; Development Status</h2>
<ul class="status-text privacy-list">
  <li>
    CYDI Coins are virtual in-game points only. They have no real-world monetary value and cannot be
    exchanged, redeemed, or converted into real money or any other currency.
  </li>
  <li>
    CYDI is in active development. Features, balancing, and content may change, and we make no commitment
    to restore progress or coins lost due to clearing local data, switching devices, technical issues, or
    updates.
  </li>
</ul>

<h2>9. Changes to This Policy</h2>
<p class="status-text">
  We may update this policy as the game evolves. When we make material changes, we will update the “Last
  updated” date above.
</p>

<h2>10. Contact</h2>
<p class="status-text">
  Privacy questions or requests: <a href="mailto:privacy@playcydi.com">privacy@playcydi.com</a>
  <br />
  General support: <a href="mailto:support@playcydi.com">support@playcydi.com</a>
</p>
`;
