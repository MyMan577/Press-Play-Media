# Press Play Media

A local-first music and video player that runs entirely in the browser. No server, no account, no upload. Drop in your files and it plays them.

Built as a single-page PWA, installable on desktop and mobile, and fully usable offline once loaded.

## Features

- Playlist sidebar with drag-to-reorder tracks and multiple saved playlists
- Shuffle and repeat (all/one) playback modes
- Built-in equalizer and audio visualizer with adjustable sensitivity
- Clip trimming and export tool
- Customizable UI (background art, quick action bar, resizable sidebar)
- Keyboard shortcuts and configurable touch gestures
- Local storage via IndexedDB (media files) and localStorage (settings, playlists, metadata), so your library persists between sessions
- Installable as a Progressive Web App with offline support via a service worker

## Getting started

1. Clone or download this repository.
2. Open `index.html` in a browser, or serve the folder with any static file server.
3. Add your music or video files through the playlist panel.

To install as an app, open the page in a supporting browser and use the install/add-to-home-screen option.

## Tech

Plain HTML, CSS, and JavaScript. No build step, no dependencies. All playback, storage, and UI logic live in `index.html`, with `sw.js` handling offline caching and `manifest.json` providing PWA metadata.

## Where this version comes from

The app files here (`index.html`, `vocal-separator.js`, `native-bridge.js`, `alarm.html`, the `pp-*.js` scripts, `fonts/` and `games/`) are copied from the web layer of the Android app in [Terrifying-Press](https://github.com/MyMan577/Terrifying-Press) (`www/`, after `tools/assemble.py`). In a normal browser its Android-only features (the native ExoPlayer engine, the VLC engine, the Snapdragon NPU, notifications, alarms on the lock screen) switch themselves off and the app uses the browser's own player.

What this repository adds on top: `manifest.json`, the icons, `sw.js` (offline caching) and `update-option.js` (the "check for updates on every load" option in Settings). They are linked from the end of `index.html` and its `<head>`.

To update to a newer app version: build `www/` in Terrifying-Press, copy its contents over this folder, put the manifest/icon links and the service worker script back into `index.html`, and bump `CACHE_NAME` in `sw.js`.

### Web-only changes in `vocal-separator.js`

The Android app's AI file is not copied over unchanged. Keep these parts when updating:

- **Background worker:** every model runs in onnxruntime-web's proxy worker (`ORT_PROXY`, `ortSetup`, `tfImport`), so the page stays responsive.
- **Models the app runs in Java, ported to JS:** the block that starts `web version: Android models that also run in the browser` (just after `const NATIVE`) turns on every app-only model the browser can run, and takes the UVR files from LeeAeron's Hugging Face copy because GitHub release downloads are blocked in browsers. The block that starts `web version: the Android app's Java engines` holds the ports: the multi-model sets (Demucs FT, MDX-Net A/B, hybrids), DrumSep (drum kit) and the UVR VR models (De-Echo, DeEcho-DeReverb, BVE). `runEngine` calls them for `multi` and `vr` models.
- **Bloopy's chat models:** `WEB_CHAT` swaps the app-only LiteRT-LM models that have a browser-ready ONNX build (LFM2.5 1.2B, Gemma 3 1B, Qwen3 0.6B and 1.7B, Qwen2.5 1.5B) for that build, and `ensureModel` loads it with its own file type and hides Qwen3's thinking.

Still app only: the RoFormers, BS Conformer, MDX23C and Mega (their files are only in Terrifying-Press's GitHub releases), SCNet (left out on purpose), Spleeter 5 stems, Parakeet and Qwen3-ASR, and the 3B to 4B chat models, Gemma 4 and Qwen3.5.

## Privacy

Your media files stay in your browser's storage and are never uploaded. There are no analytics or tracking, and no accounts apart from the optional one in the Campaign Table game. The app only goes online for the things below, and each one has a switch under **Settings, Privacy & internet**. **Offline mode** there blocks them all at once.

- **AI model and language downloads**: one-time downloads from Hugging Face or Essentia, sometimes through a public download relay. Only the file name is sent.
- **Lyrics lookup**: the song title and artist go to LRCLIB, Lyrics.ovh or Textyl. *Fetch lyrics in the background* (off by default) does this on its own and keeps the lyrics for offline use.
- **Song background lookup** (off by default): the song title and artist are looked up on Wikipedia so AI summaries and Song Talk know what a song is about. *Look up my library in the background* (off by default) saves the results for offline use. The Genius part, with your own token, is meant for the Android app: Genius may not answer requests from a browser.
- **Check for updates**: reads the public release list from GitHub; nothing about you is sent.
- **Playing games together**: the PeerJS broker and public STUN servers help two devices find each other, then they talk directly.
- **Campaign Table accounts and shared tables (Firebase).** This only applies when you open Campaign Table from Games. To share a table, Campaign Table signs in to Google Firebase anonymously, with no name or email. What you send at the table (notes, docs, character sheets, PDFs, library entries), your name at the table and the table code are stored in Firebase's database (Cloud Firestore), so players can get them while the DM is offline. Anyone with the code can read that table. If you make a Campaign Table account in its Settings, your email and your campaigns (and pictures under about 700 KB) are stored in Firestore so they open on your other devices. Only you can read them. Without an account, campaigns stay on the device. Your music and Press Play's own data are never sent. Firebase is run by Google under its own privacy terms. Switch: *Campaign Table online* (Offline mode blocks it too). With it off, Campaign Table keeps everything on the device.
- **Code libraries**: a few libraries and the game music come from jsDelivr or cdnjs the first time they are needed.

## Notes

Everything runs client-side. Your media files stay in your browser's local storage and are never uploaded anywhere.
