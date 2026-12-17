# RipVerse

Run with Node 24. Run `npm ci`, then `npm test`, then `npm start`. Open http://localhost:3000. The server serves both the web UI and JSON API. Set PORT and DB for another port or persistent SQLite file. Use one server instance and back up the database with SQLite's backup API.

Open the avatar menu to convert a guest to a saved account. Sign in on other devices with that username and password. Guest access depends on browser storage and a 30-day session. Create two saved accounts in separate browser profiles to trade by exact username. Saved users' inventories are visible to others who search their username. Refresh Trade for updates. The Arena waitlist records interest only.

## Android and iOS

Set window.mobileServer in public/config.js to the HTTPS origin of your running server without a trailing slash. Run `npx cap sync` after changes. Use `npx cap open android` with Android Studio, SDK 35 and JDK 21, or `npx cap open ios` on macOS with Xcode and CocoaPods. Configure your own bundle ID and signing team for distribution. The projects bundle the UI and call the shared server through Capacitor HTTP. Network access is required.

## Test economy

Default simulated gem purchases are unlimited. Never use this database for real purchases. For optional Stripe test checkout on web, set STRIPE_SECRET_KEY (sk_test_), STRIPE_WEBHOOK_SECRET and PUBLIC_URL (HTTPS origin). Subscribe /webhook to checkout.session.completed. Only paid, signed events with matching prices credit a saved account. Reload after webhook delivery. Configuring Stripe disables simulated top-ups and mobile checkout. No live billing, redemption or cash trading. Before commercial release implement native billing, refunds, parental and regional controls, verify store and legal eligibility, review privacy, moderation and account recovery, harden abuse controls and commission a security review. Test on physical devices. No official franchise or league assets are included.

## Catalog

Four series, each with four original portraits in four rarity treatments. A pack grants five cards with replacement, including a Rare or better final slot. The interface lists the slot odds. All draws and card transfers run in server transactions. Trading is one-for-one. Favoriting and locking apply to all copies of a variant. Dismantling requires an extra unlocked copy. Daily rewards reset at 00:00 UTC.

## Verification

Run `npm test` for backend and signed webhook checks. Run `npm run test:browser` with Chromium installed at /usr/bin/chromium or set CHROME to your executable path. Browser tests use temporary accounts in a separate in-memory database on port 34327. No real payments are made.

The browser suite exercises a 375px viewport and a 1280px viewport. Mobile layouts in Chromium do not verify native devices. A real Stripe test checkout, OS share sheet, physical haptics and daily rollover still need separate verification.
