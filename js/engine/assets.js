// Sponsor asset hooks. Reads assets/manifest.js; every lookup degrades
// gracefully to the built-in WebAudio/canvas presentation when a file is
// absent, so the game is complete and offline-safe with an empty manifest.
// Only the game's own static files are ever requested; no API calls, no keys.
import { MANIFEST } from '../../assets/manifest.js';

const artCache = {};
let currentVoice = null;

export const assets = {
  // Play a baked-in voice line if the manifest has one. Returns true if played.
  // Missing key = silent no-op, zero requests.
  voice(key) {
    const src = MANIFEST.voices[key];
    if (!src) return false;
    try {
      if (currentVoice) currentVoice.pause();
      currentVoice = new Audio(src);
      currentVoice.play().catch(() => {});
      return true;
    } catch (e) { return false; }
  },
  // Stop any voice line currently playing (e.g. when sound is muted).
  stopVoice() {
    if (currentVoice) { try { currentVoice.pause(); } catch (e) {} currentVoice = null; }
  },
  // Return a loaded Image for a manifest art entry, or null (canvas fallback).
  art(key) {
    const src = MANIFEST.art[key];
    if (!src) return null;
    if (!artCache[key]) { const img = new Image(); img.src = src; artCache[key] = img; }
    return artCache[key];
  },
  // First usable image from a list of keys, in priority order: a philosopher's
  // own backdrop beats the generic 'backdrop', which beats the canvas art.
  // A still-loading or broken entry falls through to the next key, so a bad
  // file can never blank the background. No manifest entries = null.
  artFirst(keys) {
    let pending = null;
    for (const key of keys) {
      const img = this.art(key);
      if (!img) continue;
      if (img.complete && img.naturalWidth) return img;
      if (!img.complete && !pending) pending = img;
    }
    return pending;
  },
};
