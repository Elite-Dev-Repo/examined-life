// Sponsor asset manifest — baked-in files only, no live API calls, no keys.
// Full generation script (lines, voice direction, art prompts):
// VOICE-AND-ART-SCRIPT.md in the project root.
//
// Voice keys the game requests (slug = lowercase name, dashes). Each line
// plays once per philosopher's life, never repeated across levels:
//   '<slug>-intro'  character line, level 1 start
//   '<slug>-boss'   boss line,      level 5 (final level) start
//   '<slug>-win'    character line, level 5 complete
// Slugs: thales, plato, socrates, aristotle, simone-de-beauvoir,
// bertrand-russell. 18 voice lines total, e.g.:
//   'thales-intro': 'assets/voices/thales-intro.mp3',
//   'simone-de-beauvoir-boss': 'assets/voices/simone-de-beauvoir-boss.mp3'
//
// Art keys the game requests:
//   '<slug>-backdrop'  painted backdrop for that philosopher (6 total),
//                      shown on their level-select, intro, play, complete
//                      and failed screens, e.g.:
//   'plato-backdrop': 'assets/art/plato-backdrop.png'
//   'backdrop'         optional generic backdrop (title / character select,
//                      and fallback when a philosopher backdrop is absent)
// Fallback chain: '<slug>-backdrop' -> 'backdrop' -> canvas art.
//
// Registered below: 18 ElevenLabs voices + 5 fal backdrops + generic
// fallback backdrop. Russell backdrop absent -> generic fallback applies.
export const MANIFEST = {
  voices: {
    'thales-intro': 'assets/voices/thales-intro.mp3',
    'thales-boss': 'assets/voices/thales-boss.mp3',
    'thales-win': 'assets/voices/thales-win.mp3',
    'plato-intro': 'assets/voices/plato-intro.mp3',
    'plato-boss': 'assets/voices/plato-boss.mp3',
    'plato-win': 'assets/voices/plato-win.mp3',
    'socrates-intro': 'assets/voices/socrates-intro.mp3',
    'socrates-boss': 'assets/voices/socrates-boss.mp3',
    'socrates-win': 'assets/voices/socrates-win.mp3',
    'aristotle-intro': 'assets/voices/aristotle-intro.mp3',
    'aristotle-boss': 'assets/voices/aristotle-boss.mp3',
    'aristotle-win': 'assets/voices/aristotle-win.mp3',
    'simone-de-beauvoir-intro': 'assets/voices/simone-de-beauvoir-intro.mp3',
    'simone-de-beauvoir-boss': 'assets/voices/simone-de-beauvoir-boss.mp3',
    'simone-de-beauvoir-win': 'assets/voices/simone-de-beauvoir-win.mp3',
    'bertrand-russell-intro': 'assets/voices/bertrand-russell-intro.mp3',
    'bertrand-russell-boss': 'assets/voices/bertrand-russell-boss.mp3',
    'bertrand-russell-win': 'assets/voices/bertrand-russell-win.mp3',
  },
  art: {
    'thales-backdrop': 'assets/art/thales-backdrop.jpg',
    'plato-backdrop': 'assets/art/plato-backdrop.jpg',
    'socrates-backdrop': 'assets/art/socrates-backdrop.jpg',
    'aristotle-backdrop': 'assets/art/aristotle-backdrop.jpg',
    'simone-de-beauvoir-backdrop': 'assets/art/simone-de-beauvoir-backdrop.jpg',
    // Russell backdrop not generated (fal free generations exhausted);
    // generic fallback below (darkest backdrop, Thales) applies.
    'backdrop': 'assets/art/backdrop.jpg',
  },
};
