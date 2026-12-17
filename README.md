# RipVerse

Run with Node 24. Run `npm ci`, then `npm test`, then `npm start`. Open http://localhost:3000. The server serves both the web UI and JSON API. Set PORT and DB for another port or persistent SQLite file. Use one server instance and back up the database with SQLite's backup API.

Open the avatar menu to convert a guest to a saved account. Sign in on other devices with that username and password. Guest access depends on browser storage and a 30-day session. Create two saved accounts in separate browser profiles to trade by exact username. Saved users' inventories are visible to others who search their username. Refresh Trade for updates. The Arena waitlist records interest only.

## Android and iOS

Set window.mobileServer in public/config.js to the HTTPS origin of your running server without a trailing slash. Run `npx cap sync` after changes. Use `npx cap open android` with Android Studio, SDK 35 and JDK 21, or `npx cap open ios` on macOS with Xcode and CocoaPods. Configure your own bundle ID and signing team for distribution. The projects bundle the UI and call the shared server through Capacitor HTTP. Network access is required.

## Test economy

Default simulated gem purchases are unlimited. Never use this database for real purchases. For optional Stripe test checkout on web, set STRIPE_SECRET_KEY (sk_test_), STRIPE_WEBHOOK_SECRET and PUBLIC_URL (HTTPS origin). Subscribe /webhook to checkout.session.completed. Only paid, signed events with matching prices credit a saved account. Reload after webhook delivery. Configuring Stripe disables simulated top-ups and mobile checkout. No live billing, redemption or cash trading. Before commercial release implement native billing, refunds, parental and regional controls, verify store and legal eligibility, review privacy, moderation and account recovery, harden abuse controls and commission a security review. Test on physical devices. No official franchise or league assets are included.

## Catalog

Four starter series remain available. First Edition adds nine series with 125 original illustrations and 500 variants across Studio, Silver foil, Prismatic and Solar gold finishes. The Stadium Stories pack is fictional. Historical archive cards share 16 sports illustrations and use score-derived captions with individual stories for three featured matches. Tap an inspected card to flip it. IDs 5000 through 5499 are reserved for First Edition. A pack grants five cards with replacement, including a Rare or better final slot. The interface lists the slot odds. All draws and card transfers run in server transactions. Trading is one-for-one. Favoriting and locking apply to all copies of a variant. Dismantling requires an extra unlocked copy. Daily rewards reset at 00:00 UTC.

## Verification

Run `npm test` for backend and signed webhook checks. Run `npm run test:browser` with Chromium installed at /usr/bin/chromium or set CHROME to your executable path. Browser tests use temporary accounts in a separate in-memory database on port 34327. No real payments are made.

The browser suite exercises a 375px viewport and a 1280px viewport. Mobile layouts in Chromium do not verify native devices. A real Stripe test checkout, OS share sheet, physical haptics and daily rollover still need separate verification.

## Match archive review

The default server contains 564 cards including the 64 originals. The optional historical batch adds 914 ODI and 320 football scorecards in four finishes each. They represent match scores, with no athlete portraits, sponsor marks, club badges or franchise art. Original starter characters remain fictional. This batch contains no live feed.

1. Run `npm ci`, then `CATALOG_PREVIEW=1 DB=review.db npm start` to review the included batch. Keep this instance private. It rejects Stripe configuration. The preview DB is tied to the reviewed data digest to protect inventory IDs. Never reuse a review DB for paid transactions.
2. Inspect Vault → All, filter by ODI Archives or Goal Archives, and check the source records in catalog/pending.json. Each row lists date, first side, second side, two scores, then match ID and gender for cricket or year for football. Cricket totals use innings order, exclude rain-method decisions and penalty adjustments, and end in December 2024. Football scores are regulation time only. Row order determines IDs. The first 914 rows are cricket.
3. Source URLs and SHA-256 hashes are in catalog/pending.sources.json. The optional `npm run catalog:import` uses Python 3 and curl to download the fixed sources into .imports and rebuild the pending files. Pass a new cache directory after -- to fetch fresh files. Review all changes before committing. A new batch requires a separate review DB. Updating a live catalog requires an explicit ID migration.
4. Only the server operator with filesystem access can approve. After checking data, source terms and any regional requirements, run `npm run catalog:approve -- REVIEWED_SHA256` with the exact reviewed batch digest. This writes a local immutable catalog/approved.json. Restart without CATALOG_PREVIEW to serve it. To reject, leave the batch pending. There is no HTTP approval route.
5. Run `npm test` for approval and backend checks and `npm run test:catalog` for archive browser tests. Run tests from a clean unapproved checkout.

Contains information from [Cricsheet](https://cricsheet.org/) which is made available under the [ODC Attribution License 1.0](https://opendatacommons.org/licenses/by/1-0/). Match data is licensed for use under the Open Data Commons Attribution License. The full license text is included in [public/cricsheet-license.txt](public/cricsheet-license.txt). See [Cricsheet licensing](https://cricsheet.org/licensing/). Totals were derived from deliveries and reformatted.

[OpenFootball worldcup.json](https://github.com/openfootball/worldcup.json) dedicates its data to the public domain. We extracted dates, national sides and regulation scores from the 2006–2022 editions. No endorsement is implied.

## Relics and binder

Home and Vault open the 12-piece relic gallery. The first pack earns First Light. Further milestones count unique subjects, so a second finish of the same subject does not advance a set. Discoveries persist when cards are traded away. On the first upgrade, existing accounts receive credit for current holdings and pack count. The server cannot reconstruct every previously traded-away subject. Relics are permanent account rewards with no cash or trade value.

Vault → Binder tracks all nine First Edition sets. Discover every subject in a set to claim a one-time 500-coin reward. Archived match subjects contribute to the global discovery milestone only. Card surfaces and inspection tilt use CSS with illustrated WebP assets.
