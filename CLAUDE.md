# Character Stage

A temporary web page that shows a 3D avatar standing in a calm, animated navy
environment, with a minimal UI: a dark mode button and a menu button top-right,
a mic button (talk to the avatar) bottom-centre and a small chat button
(type to the avatar) bottom-left. Characters and Settings (background scene,
Light/Dark) live inside the menu — no back arrow, no prev/next arrows, no
background swatches on screen.

## Run it

No build step. ES modules and model files need a local server:

```
npx serve .
```

Then open the printed URL. (Opening index.html from disk shows the background,
but avatar.js won't load.)

## Files

```
index.html          markup: scene layers, avatar slot, UI, import map
css/stage.css       all styling + background animations
js/background.js    theme (paper/navy) + scene switcher (Settings swatches,
                    B key, ?bg=, localStorage)
                    + smoothed pointer parallax; exposes window.stageBg and
                    window.stagePointer {x, y, smoothX, smoothY} in -1..1
js/avatar.js        three.js transparent renderer, camera, lighting (scaffold)
js/menu.js          menu dropdown: views main / characters / settings;
                    phone (≤600px) shows sub-views as a bottom sheet;
                    window.stageMenu.open('settings') etc.
js/chat.js          talking to the avatar: mic (browser speech recognition)
                    + chat panel (typed); drives avatar listening/thinking/
                    talking. Replies are a PLACEHOLDER until an AI is
                    connected: window.stageChat.setResponder(async (text,
                    history) => reply)
js/sprite-avatar.js the current 2D character from avatar/states/*.png:
                    blinks; chat.js sets its state; shows the loading
                    state (.avatar-loading, .ui.is-loading dims mic/chat)
                    and fires 'stage:avatar-ready' (+ stageAvatar.ready);
                    stageAvatar.setLoading(true, 'Switching to …');
                    window.stageAvatar.set('idle'|'talking'|'happy'|…)
avatar/             the 2D character's images (states, icons, previews)
```

The character is currently **2D** (PNG states). The plan is to animate it in
**Rive** (state machine with inputs for mood, mouth, look x/y, gestures); the
3D/VRM notes below are kept only in case a 3D avatar comes back.

## UI states (match Figma "States — Desktop / Phone")

Built in js/chat.js + js/sprite-avatar.js:
1. **First visit** — only a "Tap to talk" caption above the mic; once per
   browser (`localStorage stage-greeted`), force with `?greet`. Dismissed on
   first tap/key or after ~9 s. Speech bubbles beside the avatar are OFF
   (`SPEECH_BUBBLES = false` in chat.js) — they sat on top of the character.
   **Planned (user, 2026-12-02):** a thought cloud that pops up beside the
   head (never over the character), playfully showing random thoughts after
   first use; on first use, a hello placed naturally. Figma "State 1" frames
   keep the old greeting as a hidden layer.
2. **Mic permission** — `#perm-card` on the first mic tap unless the mic is
   already granted (`localStorage stage-mic-ok` / Permissions API). "Allow
   mic" starts listening; "Not now" opens the chat.
3. **Mic blocked** — error pose + "Microphone blocked — check browser
   settings" caption; clears `stage-mic-ok`.
4. **Voice not supported** — opens the chat + caption (lifted above the chat
   on phones so they don't overlap).
5. **Thinking** — thinking pose + "•••" bubble. 6. **Loading character** —
   spinner + caption, mic/chat dimmed. 7. **Empty chat** — hint bubble.
8. **Long conversation** — older messages fade (mask). 9. **Unread reply** —
   dot on the chat button.

## Layer order (back → front)

scene base gradient → backlight (breathing) → glint (wandering cream light)
→ scene art (mist blobs / fog grid / contour rings) → **#avatar-slot**
(three.js canvas, z-index 2) → front mist (z-index 3) → vignette + grain
(z-index 4) → UI (z-index 10)

Front mist passing over the avatar is what blends the 3D character into the
2D background — keep that layer above the canvas.

## Backgrounds

Three scenes, switched by `data-bg` on `#stage` (`mist` | `fog` | `contour`).
Each scene's layers carry `.scene .scene-<name>`; CSS crossfades them.

- **mist** — Low mist: soft fog banks drifting across the floor at three depths.
- **fog** — Fog floor: faint perspective grid fading into a fog band.
- **contour** — Studio + contour floor: flat topographic rings on the floor.

To add a scene: add a `.base-<name>` gradient, a `.scene-<name>` group, the
selector in "Scene switching", and a `.swatch` button with `data-bg="<name>"`
in Settings (index.html, menu panel → settings view) plus a `--sw-<name>`
preview gradient in both theme blocks.

Mist blobs are configured inline with CSS custom properties:
`--x --y` centre, `--w --h` size, `--c` colour, `--o` opacity,
`--dx` drift distance, `--t` duration, `--d` delay.

Parallax: wrap layers in `.depth` + `.d-back` / `.d-mid` / `.d-front`.

## Design rules (agreed with the user — keep them)

- **The character leads, the background supports.** Background stays within
  a few navy values, low contrast, detail kept away from the character,
  darker edges (vignette). Nothing in the background should compete for
  attention. Earlier, busier ideas (halftone dots, terraces, orbit rings,
  domes) were rejected for this reason.
- **It should feel like a 3D space, not a wall**: floor, horizon around 65%
  height, haze where floor meets back wall, glow behind the character.
- **Motion is slight**: slow breathing light, drifting mist, small parallax.
  No fast or attention-grabbing animation. Respect prefers-reduced-motion.
- **Palette — Paper cream (current, default)**: paper #F4EEE3 → #E3D8C6,
  bright haze line #FBF8F1 at the horizon, sage-tinted shadows (#C9D0BE,
  #B7BFAB lines, vignette rgba(120,134,112,.34)). Chosen because the
  characters will be flat cartoons with thick outlines, which read best on
  light backgrounds (picture-book feel, less "game menu"). The character
  should be the strongest contrast on screen.
- **UI on paper**: dark ink (#2E352D) circular icon buttons; the mic is the
  one larger (60px) primary button in the Select colours (ink on paper,
  cream on navy). Inter font. Keep the UI minimal.
- **Final-product layout (agreed 2026-12-02)**: on screen only the dark mode
  button and the menu button (top-right), the mic (bottom-centre, replaced
  Select) and a small chat button (bottom-left, opens a compact chat panel
  upward). The chat has no card behind it: bubbles and the input use the
  button colours (`--btn-bg` / `--btn-fg`; a bit more solid on navy for
  legibility). On phones it floats above the chat + mic row, so the mic
  stays usable. No back arrow. Character switching is
  Menu → Characters (replaces prev/next arrows). Background scenes and
  Light/Dark are Menu → Settings. Panels use the `--surface`, `--text`,
  `--text-muted`, `--divider`, `--hover`, `--selected` tokens. On phones the
  Characters / Settings views are a bottom sheet over a scrim.
- **Navy theme** (original dark version) is kept as an alternative:
  navy #060C19 → #2A4170, cream #EFE9DD highlight, translucent navy buttons,
  cream Select button.

## Themes

All theme-dependent colours are CSS custom properties defined in two blocks
at the top of css/stage.css (`:root, [data-theme="paper"]` and
`[data-theme="navy"]`). `<html data-theme="paper">` is the default and every
load starts on paper (the choice is not remembered). The dark mode button
`#theme-toggle` (moon on paper, sun on navy, next to the menu button) flips
between them; `?theme=navy` or `window.stageTheme.set('navy')` also work.
Switching fires a
`stage:theme` event. Mist blobs use `--c: var(--mist-a…e)` so they follow the
theme. avatar.js re-lights the model on theme change (paper = bright, soft,
gentle contrast for toon/MToon cartoon characters).

## Next steps — the avatar

Goal: a 3D avatar with **face turning, mouth movement and avatar swapping**.

Recommended format: **VRM** (VRoid Studio, Booth) loaded with
`@pixiv/three-vrm`. VRM gives standard humanoid bones (`head`, `neck`) and
standard expressions (`aa ih ou ee oh blink`), so one codebase works for
every model. Plain GLB with ARKit blend shapes (`jawOpen`) also works but
needs a per-model name map.

Plan for js/avatar.js:

1. **Load** with `GLTFLoader` + `VRMLoaderPlugin`; `gltf.userData.vrm`.
   Cache load promises by URL. Call `VRMUtils.rotateVRM0` only on first load
   of a model. Remove `.avatar-placeholder` when the first model appears.
2. **Face turning**: read `window.stagePointer`; target yaw = x × 0.5 rad,
   pitch = y × 0.25 rad; lerp (~0.08/frame); apply 40% to the neck and 60%
   to the head via `vrm.humanoid.getNormalizedBoneNode(...)`. Point
   `vrm.lookAt.target` at an Object3D that follows the pointer for the eyes.
   Flip signs if a model faces the other way.
3. **Mouth**: Web Audio `AnalyserNode` on the voice audio → RMS level →
   `vrm.expressionManager.setValue('aa', level)` (+ a little `'oh'`),
   smoothed. Audio must start from a user gesture (Select button →
   `ctx.resume(); audio.play()`). Later upgrade: TTS that returns viseme
   timings, mapped to aa/ih/ou/ee/oh. Add random blinks (`'blink'`, ~0.15s,
   every 2–6s).
4. **Swapping**: `#prev` / `#next` cycle `AVATARS`; fade the canvas opacity
   out, swap models, fade in; disable buttons while loading; preload the
   next model. Remove (don't dispose) cached models from the scene; dispose
   only models that are evicted from the cache.
5. **Idle sway**: small sine motion on the chest/spine so it never looks frozen.
6. Call `vrm.update(dt)` every frame (expressions, lookAt, spring bones).
7. Optional: per-avatar default background via `window.stageBg.set(...)`;
   tune `--floor-y` on the contact shadow if full-body models show feet.

Lighting is already set per theme in avatar.js (paper: bright warm sky,
sage ground bounce, soft key, light rim). For flat thick-outlined cartoons,
prefer VRM MToon materials (they support outlines) or MeshToonMaterial. Keep models under ~10 MB with 1–2K
textures; renderer pixel ratio is capped at 2.

## Design source

**Figma (current):** "Character Stage — UI"
https://www.figma.com/design/dJicfMiP08bM9EoPPNxunH — Paper/Navy colour
variables (mirroring the CSS tokens), components (Icon Button, Mic Button,
Chat Bubble, Chat Input, Chat Panel, Voice Caption, Menu Item, Swatch,
Segment, Menu Panel, Settings Panel, Stage Background) and
screens for desktop 1440×900, iPad 820×1180, phone 393×852 and Apple Watch
45 mm (the Watch is a native watchOS app, not this page).

Earlier explorations:

The explorations live on a Claude Design canvas ("Navy UI Colour Schemes").
Shortlisted boards: Space 02 (fog floor), Space 04 (studio + contour floor),
Space 06 (low mist) — these are the three scenes implemented here.
