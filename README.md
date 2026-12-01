# ALTERED — a night in

A first-person desktop game that gives an impression of how different substances can feel,
including the comedowns and the ways things go wrong. It is art and education, not medical
information, and it contains no dosing or preparation instructions.

## Play

Run `dist\ALTERED\ALTERED.exe` and choose the city apartment or the forest hut. Headphones
recommended. The game works offline.

To share it or move it, copy the whole `dist\ALTERED` folder; the exe needs the files beside it.

| Key | Action |
| --- | --- |
| WASD | Move (or stand up from a seat) |
| Mouse (click to capture) or arrow keys | Look |
| E or click | Use what you are looking at; hold for actions with a progress bar |
| Q | Put down what you are carrying, or put a substance back |
| T | Another puff on the cigarette, joint or vape you have going |
| 1–5 | Pick a smoke trick while holding a puff |
| Hold B | Slow breathing (lowers anxiety) |
| Hold F | Skip ahead in time |
| X | Return to sober instantly |
| Hold Tab | Show the readouts when they have faded |
| Esc | Menu: intensity, volume, quality, mouse sensitivity, comfort mode, change location, quit |
| F11 or Alt+Enter | Fullscreen |

1. Try the four tests sober: reaction, sense of time, texting and balance.
2. Open the box on the cabinet. Pick a substance, strength and method, then follow the steps.
3. Explore, sit down, do chores, retake the tests, and sleep to read your report.

22 substances, three strengths each. Many have a pool of **scripted trips**, each following one
published report. One is chosen at random from those the strength allows (no repeats until you
have had them all). While one runs, the thoughts on screen are that writer's, retold, and generic
thoughts and random moments are switched off. Lines you get from touching things in the room
yourself are the game's own.

Caffeine, nicotine, kratom, cocaine, amphetamine, nitrous alone, cannabis, opioids,
benzodiazepines, GHB and alcohol have no scripted trips; they have their effects, general
thoughts and random "moments" (time loops, being sick, missing time and so on). Cannabis makes
colours richer and lights glow, but has no synaesthesia, rainbow or pattern visuals at any
strength, including what it adds to mixtures. Mixing is sometimes fatal.

The game draws 60 frames a second by default (30 in menus, and only once behind the pause
menu). **Frame rate** in the Esc menu can instead match your monitor's refresh rate, which works
the graphics card harder. The game limits its own resolution, lowering it when frames take too
long for the chosen rate; **Quality** in the same menu raises or lowers that limit.

The first launch after an update spends about 25 seconds preparing the graphics for both main
places before the start buttons work. Later launches reuse that work and take a few seconds.
Sounds and effects that are silent are unplugged so they use no processor time.

## Smoke tricks

With a cigarette, joint or vape (nicotine or cannabis), after drawing in you choose how to let it
out: French inhale, ghost inhale, smoke rings, dragon exhale, or waterfall (vape only). Press
**E**, **Space** or click as the marker crosses the bright mark. Your timing shapes the smoke, and
a badly missed one makes you cough. Unsteadiness and slow reactions from what you have taken make
it harder.

From your own eyes the smoke is only a faint haze under your nose. Stand facing the mirror (in
either place) to watch it properly; the view leans in while you perform. You can walk there while
holding the puff. **Q** just breathes out.

## Feeling sick

A sickly yellow-green tinge creeps in from the edges, with a slow roll, when you are being sick or queasy: some
come-ups, too much of several substances, certain mixes, spinning rooms, or puff after puff.

## Places inside trips

When a report says the writer was somewhere, you go there: 31 walkable places, including a red
plateau and a white hut, a giant gear, a cartoon country, an eye-covered dome, outer space, a
desert, a snow field with invisible stairs, a golden hall, a beach, a supermarket and a
night-time suburb. Look around, walk (or float with Space and C), and press or hold E on beings
and objects. Some actions move the story on; otherwise it moves by itself. Some trips stay in
the room and give you things to do there. X returns you to sober at any moment.

Which strengths can take you somewhere:

| Substance | Strengths |
| --- | --- |
| Salvia | all (datura is likewise open at all; its reports stay in the room) |
| DMT | Strong and Too much (Light has no scripted trip) |
| Everything else | Too much only |

At lower strengths you get that substance's room-based trips if it has any.

**Getting there and back** is gradual. The room starts to change before anything happens, then the
other place comes through it: psychedelics melt, salvia folds the picture away, DMT rushes through
a tunnel, dissociatives shrink the world into darkness, and with deliriants you blink and are
somewhere else. Coming back takes longer and leaves traces. Inside, the readouts fade, the air is
hazy, and several places (the supermarket, platform, street, classroom, woods, hall and grid) go
on without end in at least one direction.

## What you hear

Sound follows the substance and how strongly it is acting. Psychedelics and MDMA bring music
inside your head, wider and echoing; DXM and salvia make fragments repeat; nitrous throbs;
deliriants can play a radio that is off. When you are fully dissociated, or somewhere else, the
radio, the room and your own body fade out, leaving a low hum, and come back from far away.

Your heart is a two-part "lub-dub" that gets harder and brighter as it speeds up, with blood
rushing in your ears and the room dipping behind each beat. Above about 100 bpm the picture beats
with it, swelling and darkening at the edges, more strongly up to about 150. Comfort mode softens
this.

Most ambience, footsteps and many effects are real recordings from Wikimedia Commons and
OpenGameArt (credited in `SOURCES.md`). The choir, glass tones, drums, chimes, clock, machinery,
heartbeat and several effects are synthesised.

## Places

- **City apartment:** traffic, sirens, voices and neighbours beyond the window.
- **Forest hut:** a log cabin with a hearth to feed, a campfire, a stream, fireflies, owls,
  frogs, crickets, wind and the occasional howl. Sounds are muffled indoors.

Travel from the Esc menu, or through the apartment door and the backpack by the hut door
(only while you are fit to walk).

## Radio and Spotify

**Your files:** choose them in the radio panel or drop them on the window.

**Spotify:** needs the Spotify app on this computer. Paste a song, album or playlist link, or
choose "Play whatever Spotify is playing", then press play in Spotify. Full songs come out of the
in-game radio with room sound and every trip effect, and the visuals react to the beat.

How it works: a small helper (`src/native/SpotifyTap.cs`) uses Windows' per-application audio
capture to listen to the Spotify app only. It turns that app's volume almost to zero while
connected, so you do not hear it twice, and restores it when you switch source or quit. Nothing
is recorded or saved. Spotify's terms restrict altering or recording its content; this is meant
only for your own live listening.

If Spotify ever stays silent after a crash, start the game once with Spotify open, or raise
Spotify in the Windows Volume Mixer. Time-stretching applies to files, not to Spotify.

## Sources

**Scripted trips** follow individual first-person reports from PsychonautWiki (CC BY-SA 4.0),
retold in new words and heavily shortened. The order of events, beings and settings come from the
reports (read and paraphrased with AI research tools); how they look, sound and play is
interpretation, and gaps the reports leave are filled in. Every report used is credited in
`SOURCES.md`, generated by the build. Reports by writers under 18, and passages involving
self-harm, sex or graphic violence, are left out.

Effect profiles, timelines and random moments are artistic interpretations drawing on
PsychonautWiki effect pages, harm-reduction pages, published studies and surveys, and (for some
earlier material) search summaries of other public report sites. Not every combination or moment
has a specific source.

## Rebuild after changes

Close the game, then:

```powershell
node build.js
```

The build uses the Electron runtime cached on this computer and the C# compiler that ships with
Windows, so there is nothing to install.

## Files

- `src/main.js`, `src/preload.js` — the desktop window
- `src/native/SpotifyTap.cs` — listens to the Spotify app
- `src/js/drugs.js` — substances, timelines, effects, thoughts, facts, methods and combinations
- `src/js/trips.js`, `src/js/director.js`, `src/js/visions.js` — scripted trips and room overlays
- `src/js/thoughts.js` — what each scripted trip's writer was thinking
- `src/js/places.js`, `src/js/realms/` — the walkable places inside trips
- `src/js/transitions.js` — how one place gives way to another
- `src/js/hearing.js`, `src/js/sampler.js`, `src/js/synthbeds.js`, `src/sounds/` — what reaches
  your ears, the recordings and the made sounds
- `src/js/events.js` — trip moments
- `src/js/smoke.js`, `src/js/tricks.js` — exhaled smoke and the trick timing game
- `src/js/locations.js` — layout of each place
- `src/js/actions.js` — intake animations, seats, chores and delirium
- `src/js/panels.js` — radio, lamp and the knob
- `src/js/shaders.js`, `src/js/forest.js` — the two places, hands and perception effects
- `src/js/renderer.js` — WebGL2 rendering
- `src/js/audio.js`, `src/js/ambience.js` — radio, spatial sound and soundscapes
- `src/js/heart.js` — the heartbeat, and the timing the picture beats to
- `src/js/minigames.js` — the four tests
- `src/js/game.js` — simulation, controls and interface
- `build.js` — assembles the app

## If you need help

Call your local emergency number if someone is in danger. A doctor, pharmacist or local alcohol
and drug helpline can talk confidentially.
