# Front end

- `src/index.html` – page shell · `src/styles/app.css` – styles · `src/js/*.js` – app modules, loaded in the order of `src/js/order.json`
- `src/js/assets/` – embedded logo and Excel templates (base64)
- `src/server-adapter.js` – only in the server build; connects the app to the back end API

`node build.mjs` writes `dist/leak-proof-app.html` (stand-alone) and `dist/server/index.html` (for the back end).
`node build.mjs --watch` rebuilds on every change.

All modules share one scope (they are joined into one function by the build), so a later module can use and wrap anything defined earlier.
See docs/SPECIFICATION.md §11 for the module list and how to add features.
