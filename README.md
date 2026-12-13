# UniReserve

UniReserve is a campus resource booking platform. The browser app is assembled from independently built Module Federation frontends and uses a NestJS API Gateway backed by Identity, Resources, Bookings, and Event Processor services.

## Run with Docker

Requirements: Docker Desktop with Compose v2. From the repository root:

```powershell
Copy-Item .env.example .env
docker compose up --build
```

Open <http://localhost:8080>. Sign in with `student@ubbcluj.ro` and `demo123`. New registrations and bookings persist in PostgreSQL. Booking notifications are stored in PostgreSQL, published through RabbitMQ, and delivered to connected clients through Socket.IO.

The Compose setup contains four backend services and four separately owned PostgreSQL databases with persistent named volumes. Two API Gateway instances sit behind Nginx: REST requests are balanced across both, while `/socket.io` uses sticky routing for polling compatibility. The gateway validates JWTs and forwards requests to internal services; the services also validate tokens, and Bookings enforces reservation ownership.

Booking changes produce two independent integrations. RabbitMQ carries durable notification messages to a shared queue consumed by the gateway replicas; Redis distributes Socket.IO room events across those replicas. Kafka retains keyed booking lifecycle events for the Event Processor, which invokes Booking Insights and stores an idempotent enriched projection in its own database. Compose runs the function in AWS's Node.js Lambda image with the Runtime Interface Emulator (RIE); `backend/booking-insights-lambda/template.yaml` defines an AWS SAM deployment of the same handler. The local emulator is not AWS-managed Lambda and does not provide Lambda autoscaling. Only Nginx publishes a host port; backend services, Redis, RabbitMQ, Kafka, the Lambda runtime, and databases remain on private Docker networks.

The passwords and JWT/RabbitMQ credentials in `.env.example` are development defaults only. Replace them before any deployment beyond local development. The services use TypeORM schema synchronization in development; production deployment needs versioned database migrations and managed secrets.

## API routes

All API routes are served through Nginx at `/api`:

- `POST /api/auth/register` and `POST /api/auth/login` — create an account or issue a signed JWT.
- `GET /api/resources` — list campus resources (JWT required).
- `GET /api/bookings`, `POST /api/bookings`, `PATCH /api/bookings/:id`, `DELETE /api/bookings/:id` — manage the signed-in user's bookings.
- `GET /api/notifications` — retrieve the user's persisted booking notifications.
- `GET /api/booking-events` — retrieve the signed-in user's Kafka-projected booking event history, including Lambda-computed booking duration, lead time, and time-of-day band.

The frontend API client stores the returned session and sends its bearer token with protected requests. The gateway and internal services both verify the token. Registration accepts any valid email for this demo; university email verification and production identity management are not implemented.

Booking notifications use the durable `unireserve.events` topic exchange with routing key `booking.notification`. The gateway replicas compete on the durable `unireserve.gateway.notifications` queue; malformed events are routed to a dead-letter queue. RabbitMQ carries notification delivery work, while the notification itself is also persisted in the Bookings database for later retrieval.

Kafka booking events are keyed by booking ID and include an event ID and schema version. The Event Processor consumer group invokes `booking-insights-lambda` before inserting the enriched event into its projection database; the event ID is unique, so reprocessing does not create duplicate projection rows. The handler calculates booking duration, days until the booking, and a time band. Locally, Compose invokes the function through RIE. For AWS, deploy it with AWS SAM (`sam build --template-file backend/booking-insights-lambda/template.yaml`, then `sam deploy --guided`) and configure the Event Processor with `LAMBDA_FUNCTION_NAME` and `AWS_REGION`; the Event Processor's AWS execution role needs `lambda:InvokeFunction` permission for the deployed function.

## Architecture and assessment documentation

The documentation describes the actual service boundaries, data ownership, protocols, broker topology, and Compose configuration:

- [Service architecture and communication](docs/architecture/frontend-architecture.md) — component inventory, service-to-service communication matrix, environment configuration, and local-versus-production notes.
- [C4 system context](docs/diagrams/c4-context.md) and [C4 container model](docs/diagrams/c4-containers.md).
- [UML-style booking and notification sequence](docs/diagrams/frontend-events.md) and [micro-frontend deployment diagram](docs/diagrams/module-federation.md).
- [Tutorial: Kafka booking events with Lambda enrichment](docs/tutorials/kafka-lambda-booking-events.md) — a working, locally testable walkthrough of the event-streaming path.

The configured repository URL is <https://github.com/JakabGergo/campus-resource-platform-microservices>. Its public visibility was not verified; confirm that it is accessible without authentication before submitting it as the required public Git example.

## Workspaces

- `apps/shell`: layout, routes, session state, error/loading boundaries, and one shared Socket.IO connection.
- `apps/auth-mfe`: login and registration UI.
- `apps/resources-mfe`: resource search, filters, and reservation entry point.
- `apps/bookings-mfe`: create, update, list, and cancel flows.
- `apps/notifications-mfe`: notification history updated through the shared browser event bus.
- `packages/platform`: API client, types, session helpers, and typed CustomEvent contracts.
- `backend/api-gateway`: JWT validation, API routing, RabbitMQ notification consumer, Socket.IO endpoint, and Redis cross-instance adapter (deployed twice).
- `backend/identity-service`: registration, password hashing, demo account seed, and JWT issuance.
- `backend/resources-service`: persistent resource catalog.
- `backend/bookings-service`: booking/notification persistence, RabbitMQ event publisher, and resource-service lookup.
- `backend/event-processor`: Kafka consumer group, idempotent event projection, and authenticated booking-event history endpoint.
- `backend/booking-insights-lambda`: AWS Lambda handler, container runtime emulator setup, and SAM deployment template.
- `backend/mock-api`: legacy in-memory demo API; no longer used by Docker Compose.

## Development commands

- `npm run dev` starts the integrated Docker Compose stack.
- `npm run typecheck` checks the TypeScript workspaces.
- `npm run build` builds the frontend and backend workspaces.
- `npm run format` formats source files.

Individual Vite and NestJS workspace scripts are also available when connecting them to separately configured databases. Running the API Gateway and backend services outside Compose requires Redis (`REDIS_URL`), RabbitMQ (`RABBITMQ_URL`), Kafka (`KAFKA_BROKERS`), and either the local Lambda invocation URL or AWS Lambda credentials/permissions; Compose starts the local dependencies automatically. The included Kafka broker and Lambda runtime are single-node development setups and do not provide production-level high availability or Lambda autoscaling.

## Scope and next infrastructure phase

Implemented assessment components include secured REST endpoints, more than two internal backend services, PostgreSQL persistence, Nginx ingress and API load balancing, RabbitMQ messaging, Kafka event streaming, an AWS Lambda-compatible FaaS, Redis-backed cross-instance server notifications, micro-frontends, and Docker Compose deployment. The architecture diagrams and event-streaming tutorial are included above. Remaining production-readiness work includes versioned database migrations, managed secrets, high-availability broker/database configurations, and deployment of the Lambda function and Event Processor to AWS.
