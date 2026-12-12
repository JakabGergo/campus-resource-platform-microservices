# UniReserve

UniReserve is a campus resource booking platform. The browser app is assembled from independently built Module Federation frontends and uses a NestJS API Gateway backed by Identity, Resources, and Bookings services.

## Run with Docker

Requirements: Docker Desktop with Compose v2. From the repository root:

```powershell
Copy-Item .env.example .env
docker compose up --build
```

Open <http://localhost:8080>. Sign in with `student@ubbcluj.ro` and `demo123`. New registrations and bookings persist in PostgreSQL. Booking notifications are stored and delivered to connected clients through Socket.IO.

The Compose setup contains three separately deployed backend services and three separate PostgreSQL databases with persistent named volumes. Two API Gateway instances sit behind Nginx: REST requests are balanced across both, while Socket.IO requests use sticky routing for polling compatibility. A Redis adapter distributes notification events between the gateway instances. The API Gateway validates JWTs and routes requests to internal services. Identity stores bcrypt password hashes; Resources and Bookings verify JWTs themselves, and booking ownership is checked by the Bookings service. Only Nginx publishes the app port; backend services, Redis, and databases remain on private Docker networks.

The passwords and JWT/internal API keys in `.env.example` are development defaults only. Replace them before any deployment beyond local development. The services use TypeORM schema synchronization in development; production deployment needs versioned database migrations and managed secrets.

## API routes

All API routes are served through Nginx at `/api`:

- `POST /api/auth/register` and `POST /api/auth/login` — create an account or issue a signed JWT.
- `GET /api/resources` — list campus resources (JWT required).
- `GET /api/bookings`, `POST /api/bookings`, `PATCH /api/bookings/:id`, `DELETE /api/bookings/:id` — manage the signed-in user's bookings.
- `GET /api/notifications` — retrieve the user's persisted booking notifications.

The frontend API client stores the returned session and sends its bearer token with protected requests. The gateway and internal services both verify the token. Registration accepts any valid email for this demo; university email verification and production identity management are not implemented.

## Workspaces

- `apps/shell`: layout, routes, session state, error/loading boundaries, and one shared Socket.IO connection.
- `apps/auth-mfe`: login and registration UI.
- `apps/resources-mfe`: resource search, filters, and reservation entry point.
- `apps/bookings-mfe`: create, update, list, and cancel flows.
- `apps/notifications-mfe`: notification history updated through the shared browser event bus.
- `packages/platform`: API client, types, session helpers, and typed CustomEvent contracts.
- `backend/api-gateway`: JWT validation, API routing, Socket.IO endpoint, and Redis cross-instance adapter (deployed twice).
- `backend/identity-service`: registration, password hashing, demo account seed, and JWT issuance.
- `backend/resources-service`: persistent resource catalog.
- `backend/bookings-service`: booking/notification persistence and resource-service lookup.
- `backend/mock-api`: legacy in-memory demo API; no longer used by Docker Compose.

## Development commands

- `npm run dev` starts the integrated Docker Compose stack.
- `npm run typecheck` checks the TypeScript workspaces.
- `npm run build` builds the frontend and backend workspaces.
- `npm run format` formats source files.

Individual Vite and NestJS workspace scripts are also available when connecting them to separately configured databases. Running the API Gateway outside Compose also requires a Redis instance configured with `REDIS_URL`; Compose starts Redis automatically.

## Scope and next infrastructure phase

This phase provides secured REST endpoints, more than two internal backend services, PostgreSQL persistence, Nginx ingress and API load balancing, Redis-backed scalable server-side notifications, and multi-instance API Gateway deployment. RabbitMQ, Kafka, FaaS, production database migrations, and the tutorial assignment are not implemented yet. Architecture notes and diagrams are in `docs/architecture` and `docs/diagrams`.
