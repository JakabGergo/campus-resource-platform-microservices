# UniReserve

UniReserve is a campus resource booking platform. Phase 1 provides a single React application assembled at runtime from independently built Module Federation frontends and a temporary Express API.

## Run with Docker

Requirements: Docker Desktop with Compose v2. From the repository root:

```sh
docker compose up --build
```

Open <http://localhost:8080>. Sign in with `student@ubbcluj.ro` and `demo123`. Browse a room or lab and select **Reserve space**, create a booking, then open Notifications. A server generated notification appears immediately through Socket.IO. The booking can be edited or cancelled from My reservations.

Only Nginx publishes a host port. It routes the shell, four separately built static remotes, REST API traffic, and the Socket.IO upgrade. The browser requests remote entries through Nginx on the same origin. Docker services share private frontend/backend networks. Mock data is held in memory and resets when its container restarts.

To work outside Docker, run `npm install` and then `npm run dev`. The workspaces serve on ports 5173–5177 and the mock API on 4000. The Docker URL is the supported integrated runtime; local Vite federation URLs can be adjusted as needed during development.

## Workspaces

- `apps/shell`: layout, routes, session state, error/loading boundaries, and one shared Socket.IO connection.
- `apps/auth-mfe`: demo login and registration presentation.
- `apps/resources-mfe`: resource search, filters, and reservation entry point.
- `apps/bookings-mfe`: create, update, list, and cancel flows.
- `apps/notifications-mfe`: notification history updated through the shared browser event bus.
- `packages/platform`: API client, types, session helpers, and typed CustomEvent contracts.
- `backend/mock-api`: development-only REST and Socket.IO server.

## Demo security notice

The mock API uses a hard-coded demo identity and returns a placeholder token. The frontend stores that demo session in local storage. This is intentionally for development and must not be used for real authentication, authorization, or personal data. Phase 2 will introduce the NestJS API Gateway and Identity service; the frontend-facing REST contract and socket event will be retained behind the shared client.

## Phase 1 scope

This milestone demonstrates React, TypeScript, Vite, Module Federation, REST consumption, server-originated real-time notifications, and containerized deployment with Nginx. It does not yet implement the production backend, persistence, real identity, load-balanced application instances, RabbitMQ, Kafka, gRPC, FaaS, or the ten business services. Architecture notes and diagrams are in `docs/architecture` and `docs/diagrams`.
