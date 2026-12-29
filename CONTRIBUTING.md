# Contributing

```sh
npm install
npm run dev    # restarts when server files change
npm test
```

There is no build step. Reload the browser to see changes to `web/`, `shared/` and `runtime/`.

To work on the GitHub Pages version, run `npm run build:pages` and serve `dist/` with any static file server. `test/fake-github.js` stands in for GitHub in the tests.

**Adding a section type.** Add an entry to `SECTIONS` in `shared/sections.js` with a label, a group, fields and a `render` function that returns HTML, then style it in `runtime/site.css` and add sample content to `SAMPLE` in `web/editor.js`, which the section browser uses for its previews. Always pass text through `c.text`, `c.rich` or `esc`, and links through `c.href`. The tests render every section with hostile input.

**Adding a scene.** Add an entry with `scene: true` to `shared/immersive.js`, a function of the same name to `S` in `runtime/immerse.js`, and styles to `runtime/immerse.css`. Write the plain version first: styles outside `.imm` are what visitors get with less motion. Then add the moving version under `.imm`. In the editor (`.ps-edit`) a scene takes one screen and stands still at `data-still`. The tests check that every scene and every setting has code behind it.

**Adding a kind of collection.** Add it to `COLLECTIONS` in `shared/collections.js`. Site-wide settings live in `GROUPS` in the same file, and their forms are built from the fields.

**Other products.** Read [docs/CLEAN-ROOM.md](docs/CLEAN-ROOM.md) first. Do not copy from another builder's code, templates or artwork.

**Adding a design.** Add an entry to `shared/designs.js`, block by block on the grid, with a type and a topic. Use the built-in placeholder images.

**Interface text.** Plain words, sentence case, and say what happens when a button is pressed.
