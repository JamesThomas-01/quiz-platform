# Real-time multiplayer quiz platform

Stage 1 sets up the project and tests communication between the browser and
server. Read the [architecture notes](docs/architecture.md) for the database
relationships, five proposed host endpoints and game state diagram.

## Run locally

Use Node.js 22.20 or a compatible newer LTS version and npm. Open two
PowerShell terminals in the repository root. Run npm ci once per folder
after cloning, or whenever its lockfile changes.

**Terminal 1 - Express API**

```powershell
Set-Location server
npm.cmd ci
npm.cmd run dev
```

Open http://127.0.0.1:3000/api/health to see `{"status":"ok"}`.

**Terminal 2 - React client**

```powershell
Set-Location client
npm.cmd ci
npm.cmd run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).
"Server connected" means React reached Express through Vite's /api proxy.
Stop Express and refresh to see the offline message. Use Ctrl+C in each
terminal to stop development.

## What each part does

- **client/index.html** supplies the page and **src/main.jsx** renders the
  status with React. **src/style.css** loads Tailwind. **vite.config.js**
  enables Tailwind and forwards API calls to the server during development.
- **server/src/index.js** starts Express. Follow a request from
  **routes/health.js** to **controllers/health.js** to see how a URL becomes
  JSON. The services and sockets folders describe where future logic goes.
- **server/prisma/schema.prisma** defines the PostgreSQL tables we plan to
  create. No migrations or database connection are needed yet.
- Each **package.json** lists tools and commands. Each **package-lock.json**
  pins the installed versions so npm ci can reproduce the setup.
- **server/.env.example** documents settings. Defaults work as-is. To change
  the port, copy it to server/.env, edit PORT and restart both processes.
  DATABASE_URL is a placeholder for later. **.gitignore** keeps local
  settings, dependencies and build output out of Git.

## Checks

Run `npm.cmd run build` inside client to check the production build.
Run `npm.cmd run schema:check` inside server to validate the Prisma models.
The only live endpoint is GET /api/health. The quiz editor, persistence
and multiplayer features belong to later milestones.

## Git workflow

Keep main stable. Review and merge the Stage 1 branch locally, then start
each milestone from updated main, for example with
`git switch -c feature/milestone-1-quiz-management`. Commit related changes
together and run the checks before merging.
