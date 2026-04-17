# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI**: Gemini via Replit AI Integrations (`@workspace/integrations-gemini-ai`)

## Artifacts

### Tactical Logistics Ops Center (`artifacts/tactical-ops`)
- React + Vite frontend at `/`
- Dark military tactical UI (neon green/cyan/red on near-black)
- Interactive world map (Leaflet + CartoDB dark tiles)
- Shows Noida → Chicago primary route with London waypoint
- "Simulate Port Strike" triggers Gemini AI to generate a strike scenario
- AI returns headline, risk score (7-10), redirect route, and alternate port coords
- Alternate route drawn on map in red dashes when strike is active

### API Server (`artifacts/api-server`)
- Express 5 backend at `/api`
- Route: `POST /api/logistics/simulate-strike` — calls Gemini to generate strike data

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
