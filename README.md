# Cluster·d

Put an idea in the middle. Let the rest orbit.

Cluster·d is a mind-mapping app for phones, tablets and the web, styled like a
Piet Mondrian painting. A cluster starts with one big idea, and everything related
branches off it as smaller blocks of red, yellow, blue and white, joined by thick
black lines that run only across and down. Drag them around, fold branches away,
and flip to an outline when you want the same ideas as a plain list.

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
  in the same colour as their branch.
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

The whole app follows Piet Mondrian's De Stijl paintings, above all
*Composition with Red, Blue and Yellow* (1930): an off-white ground, thick black
lines, square corners and flat blocks of the three primaries. Ideas are square
blocks; the lines between them only run horizontally and vertically; buttons,
cards and sheets are framed in black with no rounded corners, shadows or
gradients. The home screen title sits in a small Mondrian composition, and so
does the app icon. The palette is shades of red, yellow and blue plus white, grey
and black. Type is Outfit for titles and Manrope for everything else. Animations
ease smoothly and never bounce.
