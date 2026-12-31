# Cluster·d

Put an idea in the middle. Let the rest orbit.

Cluster·d is a mind-mapping app for phones, tablets and the web. A cluster starts
with one big idea, and everything related branches off it as smaller ideas. Drag
them around, fold branches away, and flip to an outline when you want the same
ideas as a plain list. Pick from six themes; the default is styled like a Piet
Mondrian painting.

| Your maps | A map | Selected | Add an idea |
| --- | --- | --- | --- |
| ![](docs/screenshots/home.jpg) | ![](docs/screenshots/map.jpg) | ![](docs/screenshots/selected.jpg) | ![](docs/screenshots/add-idea.jpg) |

| Folded branch | Outline | Map options | Tidied up |
| --- | --- | --- | --- |
| ![](docs/screenshots/folded.jpg) | ![](docs/screenshots/outline.jpg) | ![](docs/screenshots/options.jpg) | ![](docs/screenshots/tidied.jpg) |

**Six themes:** Mondrian, Bauhaus Pop, Blueprint, Sorbet, Chalkboard and Night.

![The same map in all six themes](docs/screenshots/themes.jpg)

In Night, a dragged idea leaves a comet trail:

<img src="docs/screenshots/night-comet.jpg" width="300">

![Desktop browser](docs/screenshots/desktop.jpg)

_Screenshots are from the web build in headless Chromium._

## What you can do

- **Maps:** keep as many maps as you like. Each card shows a tiny preview of the map.
- **Clusters:** press **New cluster**, or double-tap empty sky, to plant a new centre.
- **Ideas:** tap a node, then **Add idea**. New ideas fan out away from the centre,
  in the same colour as their branch.
- **Themes:** tap **Theme** on the home screen, or open **Map options** on a map,
  to switch the whole app between six looks. Your choice is saved, and every
  idea keeps its place in the palette, so a map stays recognisable in any theme.
- **Room to breathe:** blocks never overlap. There is always at least 24 points of
  clear space between them; drop one onto another and its neighbours slide aside.
- **Move:** drag a node and its whole branch comes with it. Pan the sky with one finger,
  pinch to zoom, or use the zoom buttons. **Fit** frames everything.
- **Fold:** double-tap a node (or use the dock) to hide its branch. A badge shows how many
  ideas are tucked away.
- **Edit:** hold a node, or tap **Edit**, to rename it, add a note or change its colour.
  You can recolour a whole branch at once.
- **Undo anything:** every change can be undone and redone, including deletes, which
  also offer an Undo button right away.
- **Outline:** switch to **Outline** for an indented list of the map. Tap a row to jump
  to it on the map. **Map options** can copy or share the outline as text.
- **Tidy up:** arranges each cluster in neat rings.
- **Saved automatically** on the device.
- **Keyboard (web):** <kbd>Enter</kbd> adds an idea to the selected node, <kbd>Delete</kbd>
  removes it, <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>Z</kbd> undoes and adding <kbd>Shift</kbd> redoes,
  <kbd>N</kbd> starts a new cluster, <kbd>Esc</kbd> deselects. Scroll to pan, pinch or
  <kbd>Ctrl</kbd>+scroll to zoom.

## Run it

The app lives in [`my-app/`](my-app).

```bash
cd my-app
npm install
npm start          # then open in Expo Go, an emulator, or press w for the web
```

Built with Expo SDK 58, React Native 0.88, React 19.3, Expo Router, Reanimated 4,
Gesture Handler 3, react-native-svg and Zustand.

## Check it

```bash
npm run verify     # typecheck, lint and tests
npx expo export --platform web --output-dir dist
```

## Design

There are six themes, each with its own colours, type, idea shape, line style,
corners and ground. A stored idea colour is a slot in the palette (first colour,
second shade and so on), so switching themes redraws every map in the new
palette without changing the map itself.

| Theme | Look | Inspired by |
| --- | --- | --- |
| **Mondrian** (default) | Off-white ground, square blocks of red, yellow and blue, thick black lines that run only across and down, no rounded corners or shadows. Outfit and Manrope. | Piet Mondrian, *Composition with Red, Blue and Yellow* (1930) |
| **Bauhaus Pop** | The look from before Mondrian: round primary-colour ideas with ink outlines and solid block shadows, gentle arcs, a dot grid, pill buttons. | Bauhaus posters and print |
| **Blueprint** | Deep drafting blue with a grid, white and pastel outlines, tinted fills, right-angled lines and IBM Plex Mono throughout. | Architectural blueprints |
| **Sorbet** | Warm cream, soft pastel pebbles with no outlines, soft shadows, curved stems, very round corners and Nunito. | Pastel product design |
| **Chalkboard** | Dark green slate, dashed chalk outlines and lines, hand-written Caveat titles. | A classroom chalkboard |
| **Night** | Grayscale for night use: a plain near-black ground, round ideas in soft greys with no colour at all, curved lines, and a glowing comet trail with specks of dust behind any idea you drag. | Dark mode on phones, comets |

Animations ease smoothly and never bounce. Theme definitions live in
`my-app/src/theme/themes.ts`; how a node is drawn in each theme is in
`my-app/src/theme/look.ts`.
