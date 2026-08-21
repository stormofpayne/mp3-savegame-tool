# mp3-savegame-tool

Max Payne 3 save-game toolkit: decrypt, encrypt and share saves from the browser.

## Layout
- `src/`, `public/`, `index.html` — web app (React + Vite + SASS)
- `plugin/` — key-dump ASI plugin (C++, x86)

## Building manually

### Web app
Requires Node.js 20+.

```sh
npm install
npm run dev     # dev server
npm run build   # production build -> dist/
```

### Plugin
Requires MSVC (x86 toolchain). From a *x86 Native Tools* command prompt:

```bat
cd plugin
cl /nologo /O2 /EHa /LD mp3keydump.cpp /Fe:mp3keydump.asi /link /MACHINE:X86 user32.lib
```

To bundle the plugin with the web app, copy `mp3keydump.asi` into `public/` before running `npm run build`.

## Deployment
Every push to `main` builds the plugin and the web app and deploys to GitHub Pages
([deploy.yml](.github/workflows/deploy.yml)). The `.asi` is bundled with the site,
so it can be downloaded straight from the app.
