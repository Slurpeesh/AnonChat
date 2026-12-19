> [!WARNING]
> **The initial connection may take more than 50 seconds due to free plan of hosting**

# AnonChat

AnonChat is a web application for anonymous one-on-one chats in real time. It consists of a Socket.IO backend, a React + Vite frontend, and a single shared protocol module used by both applications. Backend and Frontend are independent apps with their own dependencies, lockfiles and deployable entry points.

## Project structure

| Path | Description |
| --- | --- |
| `Backend/` | Node.js + TypeScript server built on Node's `http` module and Socket.IO. Listens on port `5122`, exposes `GET /healthz`, pairs clients into rooms and relays messages. |
| `Backend/src/shared/` | Single source of truth for the Socket.IO contract (`sharedTypes.ts`) and Zod validation schemas (`schemas.ts`), used by both Backend and Frontend. |
| `Frontend/` | Vite + React 18 + TypeScript SPA using Redux Toolkit, Tailwind CSS 4, Base UI / Radix primitives, Motion and `socket.io-client`. |

Backend imports the shared module with relative paths (`./shared/...`). Frontend imports it through the `@shared/*` alias configured in `Frontend/tsconfig.json` (`../Backend/src/shared/*`) and `vite.config.mts`. Frontend resolves `zod` from its own `node_modules`, so it does not depend on Backend's installed dependencies. In development, `vite.config.mts` also allows the dev server to read files from the repository root.

Do not copy or duplicate `sharedTypes.ts` or `schemas.ts` into `Frontend/src` — edit only the files in `Backend/src/shared/`.

## Requirements

- Node.js and npm.

Install dependencies separately for each application:

```bash
cd Backend
npm install

cd ../Frontend
npm install
```

## Backend

Run commands from the `Backend` directory:

- `npm run start` — starts the server on port `5122` in watch mode (`tsx watch src/index.ts`).
- `npm run setup` — compiles TypeScript and starts the compiled server (`tsc && node dist/index.js`).
- `npm run build` — transpiles TypeScript into `dist/` (`dist/index.js` and `dist/shared/*`).
- `npm test` — runs unit tests (Node test runner via `tsx`).
- `npm run typecheck` — type-checks source and tests without emitting files.
- `npm run typecheck:watch` — type-checks in watch mode.

The HTTP server responds with `OK` on `GET /healthz` and `404` on all other routes. Socket.IO CORS is open (`origin: '*'`).

## Frontend

Commands run from the `Frontend` directory:

- `npm run start` — starts the Vite dev server on `http://127.0.0.1:3000` (`strictPort: true`, opens the browser automatically).
- `npm run build:dev` — development build into `build/` with source maps.
- `npm run build:prod` — production build into `build/`.
- `npm run preview` — serves the production build locally.
- `npm test` — runs unit tests (Vitest + Testing Library in jsdom).
- `npm run test:watch` — runs unit tests in watch mode.
- `npm run typecheck` — type-checks without emitting files.
- `npm run typecheck:watch` — type-checks in watch mode.
- `npm run analyze` — opens the bundle visualizer for the built project.
- `npm run emoji:build` — regenerates emoji components and `src/features/Emoji/emojiMap.ts`.

The source tree in `Backend/src/shared/` is required during a Frontend source build (dev or build). Make sure the full repository is checked out when building the frontend; if you only deploy the prebuilt static files from `Frontend/build/`, no backend files are needed at runtime.

### Backend URL

- In development (`import.meta.env.DEV`), the client connects to `http://localhost:5122`.
- In production, the client connects to `import.meta.env.VITE_BACKEND_URL` from `Frontend/.env` (for example `VITE_BACKEND_URL='https://your-backend.example.com'`). Make sure this variable is set before `npm run build:prod`.

In development mode, the header also shows debug controls for connection status and manual connect/disconnect.

## Running locally

1. Start the backend: `cd Backend && npm run start`.
2. In another terminal start the frontend: `cd Frontend && npm run start`.
3. Open two browser tabs at `http://127.0.0.1:3000` to pair with another client and start chatting.
