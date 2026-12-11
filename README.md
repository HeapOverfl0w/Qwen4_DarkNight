# DARK NIGHT — an empty house at Christmas

A Myst-like first-person puzzle game in a spooky, empty old house during a winter storm.
No ghosts, no characters — just a cold house, a locked door, and four tokens that open it.
Built with three.js (vendored, no addons), fully procedural assets: CanvasTexture materials,
a custom GLSL flame shader, and every sound synthesized in WebAudio.

## Run it

Any static server works. From this folder:

```
python serve.py 8342 .
```

Then open http://localhost:8342/ and click **Enter the house**.
(Saves live in localStorage; **Continue where you left off** resumes a run.)

## Controls

- **WASD / arrows** — walk; **mouse** — look (click the canvas to lock the pointer)
- **Click / E** — interact with whatever the crosshair names
- **Esc** — pause; **F3** — debug overlay (position, aim, hover, puzzle flags)

## The house

Four rooms: foyer, living room, study, bedroom. The front door has four empty sockets.
Puzzle chain:

1. **Living room tree** — light the bulbs in the order the mantel card names
   (green → red → gold → white). The tree answers with a **star token**.
2. **Foyer clock** — set it to nine o'clock. The base opens: **snowflake token**.
3. **Study bookshelf** — pull the nameless, then red, then green book (the poem on the
   desk card gives the order). A false bottom slides out with a **bell token**.
4. **Bedroom nightstand** — the small iron key (found at the tree stand) opens the drawer:
   **tree token**.

Six lore notes hide in the house. Carry all four tokens to the front door.

## Test mode (optional)

Append `?test=1` for development helpers: number/teleport spots (Digit1–0), aim keys
(F4–F15), floor-plane and shader toggles (KeyR / KeyY), and a `&state=` jump parameter
(e.g. `?test=1&state=clock,snow,tree,star` to start mid-game). Harmless in normal play.