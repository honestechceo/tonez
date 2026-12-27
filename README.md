# TwinTone

A different tone in each ear. Binaural beats, guided multi-stage sessions you can build and share, background noise, sleep timer and presets.

Open `index.html` in a browser, or turn on GitHub Pages for this repo. Headphones required. Not a medical device.

## iPhone app

The same page is built into an iPhone app by GitHub Actions (`.github/workflows/ios.yml`) and uploaded to TestFlight. See `RELEASE-CHECKLIST.md` for the steps and `store/STORE-LISTING.md` for the App Store text.

- Website: https://honestechceo.github.io/tonez/
- Privacy: https://honestechceo.github.io/tonez/privacy.html
- Support: https://honestechceo.github.io/tonez/support.html


## Live updates (iPhone app)

Small fixes can reach phones without an App Store review:

1. Merge the fix to `main` as usual.
2. Run **Actions → Publish live update** (or `gh workflow run live.yml -f note="what it fixes"`). Add `-f min_shell=1.3.0` to also reach phones on an older App Store version, but only if that version already has every file the page uses (videos, sounds).
   It builds the app page exactly like the App Store build and publishes `live/index.html` and `live/manifest.json` to GitHub Pages.
3. Phones download it the next time TwinTone opens. They check the size, SHA-256, build marker and that the code parses, then switch on the following launch.
   If it doesn't start within 6 seconds, the app marks it bad and goes back to its built-in copy.

Only use this for fixes and small improvements. New features, and anything needing native changes (purchases, audio session, files, new bundled files), still go through App Store review. `minShell` in the manifest is the app version the update was built for, so phones with an older App Store version ignore it.
