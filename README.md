# SketchSync

A sleek, Node.js-powered real-time collaborative whiteboard. SketchSync turns any browser into a shared canvas where distributed teams can sketch, drop sticky notes, annotate, and video chat — all in real time with sub-100ms drawing latency.

## Features

- **Real-time drawing** — freehand, rectangle, circle, line tools synchronized over WebSocket
- **Sticky notes** — add, edit, move, delete, color-coded
- **Multi-user cursors** — remote cursors with name labels
- **Session persistence** — auto-save every 30s, restore on reconnect
- **Export** — PNG, multi-page PDF, and self-contained interactive HTML (with replay)
- **Video chat** — 1-to-1 P2P WebRTC via PeerJS, mute/unmute, video on/off
- **Group video** — SFU-style mesh of up to 8 participants
- **Undo / Redo** — per-user action stack (last 50 actions)
- **Authentication** — JWT email/password + optional Google/GitHub OAuth
- **Plugin SDK** — sandboxed modules with hooks (`onDraw`, `onStickyAdd`, `onExport`)
- **Version history** — snapshot timeline, restore any previous state
- **Template library** — Brainstorm, Retrospective, Kanban, Wireframe
- **Redis pub/sub** — optional horizontal scaling

## Tech Stack

| Layer | Technology |
|------|-----------|
| Frontend | React 18, TypeScript, Canvas API, Zustand, PeerJS, Socket.IO Client |
| Backend | Node.js 20, Express 4, Socket.IO, better-sqlite3 |
| Storage | SQLite (structured), JSON files (canvas snapshots) |
| Realtime | WebSocket (Socket.IO), optional Redis pub/sub |
| Media | WebRTC via PeerJS |
| Auth | JWT, optional OAuth2 |
| Deploy | Docker, docker-compose, Nginx reverse proxy |

## Getting Started

### Prerequisites

- Node.js 20+
- npm 10+

### Install

```bash
# from repo root
npm install          # installs root + server + client workspaces
```

### Configure

```bash
cp .env.example server/.env
# edit server/.env as needed (defaults work for local dev)
```

### Develop

```bash
npm run dev          # runs server (4000) + client (5173) concurrently
```

Open <http://localhost:5173>, register, and create a board.

### Build & Run (production)

```bash
npm run build        # builds client into client/dist
npm start            # serves API + static client from server
```

## Project Structure

```
sketchsync/
├── server/                # Node.js + Express + Socket.IO backend
│   ├── src/
│   │   ├── config/        # env + constants
│   │   ├── db/             # SQLite schema + repository
│   │   ├── auth/           # JWT + OAuth
│   │   ├── routes/         # REST endpoints
│   │   ├── services/       # snapshot manager, plugin manager, exporter
│   │   ├── sockets/        # WebSocket event handlers
│   │   ├── plugins/        # plugin SDK + loader + built-in plugins
│   │   ├── export/         # PNG/PDF/HTML exporters
│   │   ├── templates/      # board templates
│   │   └── server.ts       # app entry
│   └── tests/              # unit + integration tests
├── client/                # React + TypeScript frontend
│   └── src/
│       ├── components/    # Canvas, Toolbar, StickyNote, VideoChat, etc.
│       ├── pages/         # Login, SessionList, Board
│       ├── stores/        # Zustand stores (auth, session, canvas, ws)
│       ├── hooks/         # useSocket, usePeer, useAutoSave
│       └── types/         # shared types
├── .github/workflows/     # CI/CD
├── docker-compose.yml
├── Dockerfile
└── nginx.conf
```

## API Reference

### REST

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Login |
| GET | `/api/sessions` | List user's sessions |
| POST | `/api/sessions` | Create session |
| GET | `/api/sessions/:id` | Session details |
| PATCH | `/api/sessions/:id` | Update session |
| DELETE | `/api/sessions/:id` | Delete session (owner) |
| POST | `/api/sessions/:id/join` | Join session |
| POST | `/api/sessions/:id/export` | Export PNG/PDF/HTML |
| GET | `/api/sessions/:id/snapshots` | List snapshots |
| POST | `/api/sessions/:id/snapshots` | Manual snapshot |
| GET | `/api/sessions/:id/snapshots/:snapId` | Snapshot data |
| POST | `/api/sessions/:id/restore` | Restore snapshot |
| GET | `/api/plugins` | List plugins |
| POST | `/api/sessions/:id/plugins` | Install plugin |
| DELETE | `/api/sessions/:id/plugins/:instanceId` | Uninstall |

### WebSocket Events (client → server)

`join-session`, `leave-session`, `draw`, `erase`, `update-element`, `cursor-move`, `sticky-add`, `sticky-edit`, `undo`, `redo`, `request-sync`

### WebSocket Events (server → client)

`session-state`, `element-added`, `element-removed`, `element-updated`, `cursor-update`, `user-joined`, `user-left`, `snapshot-created`, `error`

## Plugin SDK

Plugins are sandboxed modules that register hooks:

```js
// my-plugin/index.js
module.exports = {
  name: 'ai-diagram',
  hooks: {
    onStickyAdd(ctx, sticky) {
      // transform or annotate
    },
    onExport(ctx, format) {
      // add metadata
    },
  },
  configSchema: { /* JSON schema */ },
};
```

Drop a plugin folder into `server/plugins/` and register it via `GET /api/plugins`.

## Testing

```bash
npm test              # unit + integration
npm run test:e2e      # playwright (optional)
```

## Deployment

```bash
docker-compose up -d  # server + redis + nginx
```

See `Dockerfile`, `docker-compose.yml`, and `nginx.conf` for production setup.

## License

MIT