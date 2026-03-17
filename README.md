<p align="center">
    <img src="res/cover.png"/>
    <!-- Removed GitHub badges -->
</p>
<strong>
<p align="center">
    <a href="https://twitter.com/codingwithburak">Follow on Twitter</a> -
    <!-- Removed GitHub links -->
    <a href="#">Download Darkwrite</a> -
    <a href="#">Report bugs</a>
</p>
</strong>

# [Roadmap discussion thread](#)

# 📓*Take notes the way you want.*

✒️ Darkwrite lets you take notes without getting in your way.

**Head over to the releases page to get started.**

<!-- Removed repository reference -->

## 🖊️ Just start typing.

🖋️ Unleash the power of a rich editor which supports formatting, headings, todo lists, numbered lists, links, images and much more.

<p align="center">
<img src="res/Editor.png">
</p>

## 🖌️ Make it yours.

🎨 Choose from the selection of included themes - or create your own. Say goodbye to boring light and dark themes.

✒️ Pick the fonts you like. You can change the default styles for your notes or choose a font you like only for one specific note. You can also change the user interface font and everything else will follow suit.

🖼️ Add cover images to your notes.

<p align="center">
<img src="res/Customization.png">
</p>

## 🔒 Open and private.

👨‍💻 Darkwrite's source code is available with the application. It does not collect **any of your data.** All your notes are stored locally on your device.

🤖 Darkwrite doesn't need an AI bot to function.

📦 You are never locked in. Export all your notes as HTML files, and you can use them anywhere else. Need to backup your data? No problem. Get an archive with just one click and restore them later if you need it.

<p align="center">
<img src="res/Backup.png">
</p>

## 🖥️ Work offline.

Everything stays on device. With Darkwrite you never depend on a server. An outage will never leave you without your notes.

## Docs

- [Building Darkwrite](docs/BUILDING.md)
- [Development docs](docs/DEVELOPMENT.md)

For everything else, see [the docs folder](docs)

## License

Darkwrite is free and open source, licensed under GNU Affero General Public License, version 3 or any later version at your option.  
Licenses for 3rd party packages used to make Darkwrite possible can be found [here.](#)

## Development (Live Reload)

- Unified start: run `pnpm start` inside `app/` to launch all components.
- Components started:
  - Frontend: Vite dev server with HMR at `http://localhost:5173`.
  - Backend: Devtools HTTP server on `tcp:1200`, auto-restarts on changes in `src/electron/**`.
  - Electron: main process reload via `electron-reload` watching `dist-electron/` and `src/electron/`.
- Individual debug:
  - `pnpm dev:frontend` — start only the frontend dev server.
  - `pnpm dev:backend` — start only the backend devtools server.
  - `pnpm dev:electron` — start only the Electron app, waiting for required ports.
- Environment variables:
  - `ELECTRON_RENDERER_URL` controls renderer dev URL (default `http://localhost:5173`).
  - `DEVTOOLS_PORT` controls backend devtools server port (default `1200`).
- Startup sequencing:
  - Electron waits on `tcp:5173` and `tcp:1200` using `wait-on` to ensure proper ordering.

### Troubleshooting

- If install fails due to `electron-reload` version, update to `2.0.0-alpha.1` and run `pnpm install`.
- If ports are busy, kill existing processes or change `DEVTOOLS_PORT`.
- Frontend HMR not updating:
  - Ensure Vite is running and the browser points to `http://localhost:5173`.
  - Clear cache or restart the dev server.
- Electron not reloading:
  - Check dev console logs in main process; ensure `is.dev` is true.
  - Verify file changes are under `src/electron/` or `dist-electron/`.
- Backend server restarts too quickly:
  - Adjust file watchers or reduce noisy writes; `ts-node-dev` uses `--respawn` and `--transpile-only`.
- Increase startup wait time by editing `dev:electron` and adjusting the `-t` timeout.
