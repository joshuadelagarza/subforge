# SUBFORGE: pocket dubstep bass designer

A wavetable bass synth for iPhone with 100 factory presets in 10 categories: Reese, Growl, Formant, Yoi, Wobble, Riddim, Sub, Neuro/Tearout, Screech and Pluck.

## Files
| File | What it is |
|---|---|
| `index.html` | Page layout and styles |
| `app.js` | Interface: XY pad, macros, keyboard, beat and riff sequencer, preset browser, mutate and undo, FX chain |
| `engine.js` | The synth. It runs on the real-time audio thread as an AudioWorklet (with a fallback to the main thread) |
| `presets.js` | The 100 factory presets |
| `ios/` | Native Xcode wrapper (needs a Mac) |

## Install on iPhone (no Mac needed)
1. Open the SUBFORGE link in **Safari** on your iPhone.
2. Tap **Share**, then **Add to Home Screen**.
3. Open it from the new icon and tap **START**.

Use headphones or a speaker, because a phone speaker can't play sub bass. On iOS 17 and later the app plays even with the silent switch on. On older versions, turn the silent switch off.

## Make it a real native app (needs a Mac)
1. Install Xcode from the Mac App Store, then XcodeGen: `brew install xcodegen`.
2. Copy the web files into the wrapper: `mkdir -p ios/web && cp index.html app.js engine.js presets.js ios/web/`
3. In `ios/`, run `xcodegen`, then open `Subforge.xcodeproj`.
4. Plug in your iPhone. Under Signing & Capabilities, pick your Apple ID as the team (a free account works). Press Run.
5. On the phone, go to Settings › General › VPN & Device Management and trust your developer profile.

With a free Apple ID the app expires after 7 days and you have to press Run again. The $99/yr Apple Developer Program removes that limit and lets you use TestFlight or ship to the App Store.

## How it stays light on CPU
- **Precomputed band-limited wavetables.** Each of the 9 tables has 16 morph frames. Each frame is built once at 8 harmonic levels using an FFT, so playback is just table lookups with no aliasing.
- **Control-rate modulation.** LFOs, envelopes, the mod matrix and filter coefficients update every 32 samples. Gain and wavetable position are smoothed per sample, so there's no zipper noise.
- **Zero-delay-feedback state-variable filters** (cheap and stable at any resonance). The comb and formant modes reuse the same building blocks.
- **Nothing allocates on the audio thread.** All buffers are preallocated, so the garbage collector never causes glitches.
- **Native Web Audio nodes for the heavy FX** (3-band OTT, delay, convolution reverb, limiter). They run as compiled C++. Delay, reverb and OTT are physically disconnected when turned off, so they cost nothing.
- **Idle voices are skipped**, the visuals run at 30 fps, and the audio engine suspends when the app is in the background and the loop isn't playing.
- Measured: the heaviest preset uses about 4% of one desktop CPU core.

## Ideas for v2
- 2× oversampled distortion for cleaner high-drive growls
- Drag-and-drop custom wavetables from WAV files
- Resample: record a riff, then chop and re-pitch it
- Export to WAV and AUv3 so it loads inside GarageBand, Cubasis or AUM. That needs the native route: port `engine.js` to C++ or Swift (the DSP structure carries over directly)
