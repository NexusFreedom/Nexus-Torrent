# Nexus Torrent

Modern torrent management web UI with real-time progress, advanced queue, session persistence, RSS auto-download, search integration, speed scheduler, categories, file management, webhooks, and per-torrent speed boost.

Built with Node.js, Express, WebTorrent, and Socket.io.

---

## Features

- **Web UI** — Dark, responsive interface with real-time progress via Socket.io
- **Add torrents** — Magnet links, .torrent files, drag-and-drop
- **Session persistence** — Torrents survive server restarts
- **Advanced queue** — Max active downloads, seed ratio/time limits, priority ordering
- **Speed scheduler** — Time-of-day bandwidth limits per day of week
- **RSS auto-download** — Poll feeds, apply filters, auto-add matching torrents
- **Search** — Jackett integration for searching multiple indexers
- **Categories** — Assign save paths per category
- **Webhooks** — Discord notifications on download complete / error
- **Speed Boost** — Unchoke all peers + critical pieces + force re-announce for individual torrents
- **Files/Peers/Trackers** — Detail panel with file tree, peer list, tracker status
- **Labels & filters** — Color-coded labels, status/boost filters, search, sort

---

## Requirements

- **Node.js** 18 or later
- **npm** (ships with Node.js)
- **Platform** — Windows, macOS, Linux

---

## Quick Start

### Portable Zip

1. Extract the zip anywhere
2. Double-click `install.bat` (Windows) or run `./install.sh` (macOS/Linux)
3. Double-click `start.bat` / `./start.sh`
4. Open **http://localhost:3000** in your browser
5. Set your download directory on first launch

### Manual

```bash
# Install dependencies
npm install

# Start the server
npm start

# Or with auto-reload during development
npm run dev
```

Open http://localhost:3000

---

## Configuration

All settings are managed through the web UI's Settings panel. The server stores configuration in `config.json` (auto-created on first run with defaults).

**Environment variables** (optional, copy `.env.example` to `.env`):

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | HTTP server port |

**Config keys** (in `config.json`):

| Key | Description |
|-----|-------------|
| `downloadPath` | Directory where torrents are saved |
| `port` | WebTorrent TCP port (0 = random) |
| `connection.maxConns` | Global max peer connections |
| `bandwidth.globalDl` | Global download limit (KB/s, 0 = unlimited) |
| `bandwidth.globalUl` | Global upload limit (KB/s, 0 = unlimited) |
| `queue.maxActiveDownloads` | Max simultaneous active downloads |
| `boost.enabled` | Global boost setting (per-torrent override available) |
| `schedule` | Time-of-day bandwidth schedule |
| `rss` | RSS feed URLs and filters |
| `search` | Jackett API config |
| `webhooks` | Discord/Telegram/Slack webhook URLs |

---

## Speed Boost

The Boost feature speeds up individual torrents by:

1. **Unchoking all connected peers** — forces every peer to upload to you
2. **Setting missing pieces as critical** — prioritizes rarest pieces first
3. **Re-announcing to trackers** — every 60 seconds to discover new peers

Enable boost via:
- Right-click context menu → **Boost** toggle
- Info tab shows boost status

---

## Build from Source

```bash
# Create portable zip
npm run build
# Output: nexus-torrent-v1.0.0.zip

# Windows Installer (requires Inno Setup 6+)
# The build script auto-detects ISCC.exe in PATH
npm run build
# Output: NexusTorrent-Setup.exe (if Inno Setup is installed)
```

---

## Project Structure

```
├── server.js              # Entry point — Express + WebTorrent + Socket.io
├── lib/
│   ├── config.js          # Config load/save with deep merge
│   ├── torrent-manager.js # Core: add/remove/pause/boost/queue/webhooks
│   ├── session.js         # Session persistence to session.json
│   ├── queue.js           # Queue evaluator
│   ├── scheduler.js       # Time-of-day speed scheduler
│   ├── rss.js             # RSS poller + auto-download
│   ├── search.js          # Jackett search integration
│   └── webhooks.js        # Discord/Telegram/Slack notifications
├── public/
│   ├── index.html         # Full UI — settings, table, detail panel
│   ├── css/style.css      # Dark theme with glassmorphism
│   └── js/index.js        # Client-side logic + Socket.io events
├── scripts/
│   └── build.js           # Build script for zip + installer
├── install.bat            # Windows dependency installer
├── start.bat              # Windows launcher
├── start.sh               # Linux/macOS launcher
└── nexus-torrent.iss      # Inno Setup installer script
```

---

## License

MIT — The NEXUS Foundation
