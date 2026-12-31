# Cluster·d app

See the [project README](../README.md) for what the app does.

```bash
npm install
npm start            # Expo dev server
npm run web          # in the browser
npm run verify       # typecheck + lint + tests
```

## Layout

- `app/`: screens (Expo Router). `index.tsx` is the list of maps, `map/[id].tsx` the canvas.
- `src/model/`: pure data functions (`graph.ts` for adding, moving, folding, laying out and
  outlining nodes; `history.ts` for undo; `color.ts`). Everything here is unit tested.
- `src/store/useMaps.ts`: the Zustand store, saved with AsyncStorage. Undo history is kept
  in memory per map.
- `src/components/`: the canvas (`Canvas`, `NodeOrb`, `LinkLayer`, `StarField`) and the
  sheets, dock and outline.
- `src/__tests__/`: Jest tests.
