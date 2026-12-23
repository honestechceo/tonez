# Downloadable sounds

Sounds in this folder are not built into the app. TwinTone reads `sounds/catalog.json` from the website
(https://honestechceo.github.io/tonez/sounds/catalog.json) and downloads each sound the first time someone picks it,
then keeps it on the phone so it works offline.

To add a sound without an app update:
1. Prepare the MP3 (trimmed, levelled, at least 15 seconds) and put it here, e.g. `sounds/extra/thunder-close.mp3`.
2. Add an entry to `sounds/catalog.json`:

```json
{ "id": "x-thunder-close", "name": "Thunder", "session": "Close thunder", "blurb": "Thunder right overhead.", "url": "sounds/extra/thunder-close.mp3", "v": 1 }
```

- `id` must start with `x-` (lowercase letters, numbers, dashes) and never change.
- `name` is the button label (keep it short), `blurb` the line under the picker, `session` the label in the session editor.
- To replace a sound's audio, upload the new file and raise `v` so phones download it again.
3. Record its source in `sounds/SOURCES.md`.
4. Merge to main. GitHub Pages publishes it within a few minutes, and the app picks it up the next time it opens.
