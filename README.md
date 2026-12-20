# WHOA // Stage (`simulasi-whoa-gift-room`)

Interactive 9:16 music & gift-simulation stage (XXXTentacion theme) designed for screen-capture TikTok LIVE Studio streams without a camera.

## Stack
- **Backend:** Node.js, Express, Socket.IO
- **TikTok Integration:** `tiktok-live-connector` (with manual `curl`/console and Socket.IO simulation fallback)
- **Frontend:** HTML, CSS (`style.css`), JavaScript (`app.js`), Web Audio API visualizer

## Project Structure
- `server.js` — Express server & Socket.IO event bridge
- `index.html` / `simulasi-whoa-gift-room.html` — Stage & control UI
- `style.css` — Dark-mode 9:16 stage styling
- `app.js` — Audio playback, Web Audio API visualizer, and gift queue logic
- `assets/` & `audio/` — Visual/MIDI/audio assets used locally during dry runs

live demo:
https://ivnzdx.github.io/simulasi-whoa-gift-room/
