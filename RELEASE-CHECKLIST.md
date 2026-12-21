# TwinTone — iPhone release checklist

Version 1.0.0 · iPhone app (Capacitor) built by GitHub Actions, the same way as Where's My 10MM and Basic Diag Companion.
The website (GitHub Pages) works exactly as before; the app build only adds `www/` on the build Mac.

## Done in this repo
- [x] iPhone app build of the TwinTone web app (`package.json`, `capacitor.config.json`, `scripts/prepare-web.mjs`).
- [x] Background audio: keeps playing when the screen locks, and plays with the ring switch on silent.
- [x] Works offline: the MP3 maker is bundled into the app.
- [x] Saved audio files open the iPhone share sheet (Save to Files, AirDrop, Messages).
- [x] 1024 × 1024 app icon (`assets/icon-only.png`) and launch screen (`assets/splash.png`).
- [x] Privacy policy and support pages (`privacy.html`, `support.html`).
- [x] TwinTone Pro: one-time $4.99 unlock with free tries (`com.honestech.twintone.pro`).
- [x] Listing copy, keywords, privacy answers and review notes (`store/STORE-LISTING.md`).

## Your steps (about 20 minutes)
1. **Add the 4 Apple secrets to this repo** (Settings → Secrets and variables → Actions → New repository secret). Copy the same values you used in the 10mm repo: `APPLE_TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8`.
2. **Build and upload:** Actions → "iPhone app" → Run workflow (upload ticked). The first run also registers the bundle ID `com.honestech.twintone` with Apple.
3. **Create the app in App Store Connect:** My Apps → + → New App → iOS, name "TwinTone: Binaural Beats", bundle ID `com.honestech.twintone`, SKU `twintone-ios-1`. If the bundle ID isn't in the list yet, wait for step 2 to finish.
4. If the first upload ran before the app existed in App Store Connect, run the workflow once more. About 15 minutes later the build appears in TestFlight.
5. **Test on your iPhone with TestFlight:**
   - Play with headphones, then lock the screen: it should keep playing.
   - Flip the ring switch to silent: it should still play.
   - Speakers · Pulse in the car.
   - Run a session, then save it as a file and Save to Files.
   - Add a song, close the app fully, reopen: the song is still there.
   - Airplane mode: everything still works, including saving an MP3.
6. **Create the in-app purchase** TwinTone Pro (`com.honestech.twintone.pro`, Non-Consumable, $4.99, Family Sharing on). Details are at the bottom of `store/STORE-LISTING.md`.
7. **Test the purchase in TestFlight:** use up a free try (for example, save 2 of your own sessions), tap Unlock Pro. TestFlight purchases are free.
8. **Fill in the listing** from `store/STORE-LISTING.md`, add screenshots, set the price to Free, add TwinTone Pro to the version, choose the TestFlight build and submit for review.

## After 1.0
- Live (over-the-air) updates like the 10mm game, so web fixes skip App Review.
- Lock-screen controls, Siri Shortcuts and Apple Health mindful minutes.
