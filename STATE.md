# Glassfin STATE

## What this is
Calm touchable goldfish aquarium web game, inspired by the RYUKIN app PV
(video sent by user Dec 2 2026). Original code and art, no copied assets.

## Source-of-truth note
I could not play the video file, so v0 was built from the PV title (RYUKIN
App PV) plus the app's public store description: fish follow the finger,
feed + nibble, tank customization, soothing water sounds, cat & baby mode,
sleep timer, clock display. Visual specifics (tank shapes, fish breeds,
camera modes) are NOT copied and may be missing. Confirm with the user
before assuming fidelity to the video.

## Done (v0, Wed Dec 2 2026)
- Single-file canvas game: index.html + game.js, no dependencies
- 6 procedural ryukin-style fish: humped body, 3 flowing tail ribbons,
  dorsal + pectoral fins with flap, 4 palettes (pearl / red / black /
  calico with clipped patches), depth layering with alpha + scale
- Wander steering + wall avoidance; touch makes nearby fish gather and
  follow the finger; feed button drops pellets, fish race over and eat
  (crumb particles, munch pulse, bloop sound)
- Water: depth gradient, surface glow, 6 drifting caustic bands, dust,
  bubbles, touch ripples, vignette; clock display; title splash
- WebAudio synth ambience (filtered brown noise) + bloops; mute toggle
- JS syntax verified (esprima parse OK). NOT yet rendered or touch-tested

## Uncertain
- Never seen rendered by anyone yet: fish shape/proportions, caustic look,
  palette balance all unverified. No critic pass yet (bar for anything
  live: 8/10 on phone-size screen with real touch)
- Fidelity to the RYUKIN video unverified (see source note)
- Performance unmeasured on a real phone

## Next
1. Headless render capture + critic read (8/10 bar) on 390x844 frame
2. Fix whatever the critic names, likely fish anatomy and caustic weight
3. Tank customization (background themes, objects), more palettes
4. Only then: consider going live, per the standing quality rule

## Rules honored
Private repo backup (xleanworks/glassfin). Nothing public. No spend.
No deletion. No secrets in repo.
