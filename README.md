# Cluster·d

Put an idea in the middle. Let the rest orbit.

Cluster·d is a mind-mapping app for phones, tablets and the web. Each map is a
night sky: a cluster starts with one bright idea, and everything related branches
off it as smaller, glowing nodes. Drag them around, fold branches away, and flip
to an outline when you want the same ideas as a plain list.

| Your maps | A map | Selected | Add an idea |
| --- | --- | --- | --- |
| ![](docs/screenshots/home.jpg) | ![](docs/screenshots/map.jpg) | ![](docs/screenshots/selected.jpg) | ![](docs/screenshots/add-idea.jpg) |

| Folded branch | Outline | Map options | Tidied up |
| --- | --- | --- | --- |
| ![](docs/screenshots/folded.jpg) | ![](docs/screenshots/outline.jpg) | ![](docs/screenshots/options.jpg) | ![](docs/screenshots/tidied.jpg) |

![Desktop browser](docs/screenshots/desktop.jpg)

_Screenshots are from the web build in headless Chromium._

## What you can do

- **Maps:** keep as many maps as you like. Each card shows a tiny preview of the map.
- **Clusters:** press **New cluster**, or double-tap empty sky, to plant a new centre.
- **Ideas:** tap a node, then **Add idea**. New ideas fan out away from the centre,
  in a lighter shade of their branch's colour.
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

The look is a night sky. The canvas is the dark between stars, and nodes are lit in
the blue-white of the Pleiades' reflection nebula plus a handful of warmer star
colours. Type is Bricolage Grotesque for titles and Manrope for everything else.
