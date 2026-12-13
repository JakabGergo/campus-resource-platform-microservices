# Tutorial: Kafka booking events with Lambda enrichment

This tutorial follows a real UniReserve booking lifecycle event from the REST API through Kafka, into a serverless function, and finally into the Event Processor's database. It explains how the services connect, how Compose configures them, and how to verify the complete path locally.

The configured project repository is <https://github.com/JakabGergo/campus-resource-platform-microservices>. Its public visibility has not been verified; confirm anonymous access before submitting it as a public example repository.

## 1. What the example demonstrates

UniReserve separates a synchronous user request from asynchronous processing:

1. A signed-in user submits a booking through the micro-frontend application.
2. Nginx forwards the secured REST call to one of two API Gateway replicas.
3. The gateway verifies the JWT and routes the request to Bookings. Bookings calls Resources over internal HTTP to validate the selected resource and persists the booking in its own PostgreSQL database.
4. Bookings publishes a lifecycle event to Kafka. The record is keyed by booking ID, so updates to a single booking are assigned to the same partition.
5. The Event Processor consumes the stream as the `unireserve-booking-event-projector` consumer group. It validates the event, synchronously invokes Booking Insights, and persists the enriched projection in its separate PostgreSQL database.
6. The signed-in user can retrieve their projected event history through `GET /api/booking-events`.

The same booking creates a separate notification path. Bookings saves a notification history row and publishes a `booking.notification` message to RabbitMQ. One gateway replica consumes the shared queue and emits a Socket.IO event to the user's room. Redis distributes the event across gateway instances if the user's socket is connected to a different replica.

RabbitMQ and Kafka are deliberately distinct. RabbitMQ provides work-queue delivery for realtime notifications; once handled and acknowledged, a message leaves the queue. Kafka retains an ordered, partitioned event log for consumer groups and replay. Redis is neither a database nor a message history: it coordinates live Socket.IO events across gateway replicas.

```mermaid
flowchart LR
  Client[Browser: authenticated booking request] -->|REST + JWT| N[Nginx]
  N --> G[API Gateway replicas]
  G -->|HTTP + JWT| B[Bookings service]
  B -->|HTTP + JWT resource lookup| R[Resources service]
  B -->|Persist| DB[(Bookings PostgreSQL)]
  B -->|booking.created / updated / cancelled| K[(Kafka topic)]
  K -->|Consumer group| EP[Event Processor]
  EP -->|Synchronous invoke| L[Booking Insights Lambda]
  EP -->|Persist enriched event| EDB[(Event Processor PostgreSQL)]
  EP -->|GET /api/booking-events| G
  B -->|booking.notification| Q[(RabbitMQ)]
  Q --> G
  G <-->|Socket.IO room events| Redis[(Redis adapter)]
  G -->|Socket.IO| Client
```

## 2. Start the working system

Requirements are Docker Desktop and Docker Compose v2. In PowerShell, from the repository root:

```powershell
Copy-Item .env.example .env
docker compose up --build -d
docker compose ps
```

Wait until the application and infrastructure containers report healthy. The local function is served by AWS's Lambda Node.js 22 container image and Runtime Interface Emulator (RIE). This makes the Lambda handler callable using the Lambda invocation protocol, but it does not provision AWS Lambda or provide AWS-managed scaling.

Open <http://localhost:8080> and use the seeded account `student@ubbcluj.ro` / `demo123`. These are development credentials; do not use the example secrets for a deployed environment. You can also create a booking through the REST API, which is useful for repeating and inspecting the event-stream exercise.

## 3. Understand the event contract

For each create, update, or cancellation, Bookings publishes a JSON record to `unireserve.booking-events`. The Kafka key is the booking ID. The record includes:

| Field                               | Meaning                                                            |
| ----------------------------------- | ------------------------------------------------------------------ |
| `eventId`                           | Unique event identifier used to prevent duplicate projection rows. |
| `eventType`                         | `booking.created`, `booking.updated`, or `booking.cancelled`.      |
| `schemaVersion`                     | Starts at `1`; the consumer rejects unsupported shapes.            |
| `occurredAt`                        | UTC ISO timestamp for the lifecycle change.                        |
| `bookingId`, `userId`, `resourceId` | IDs for ordering and ownership-aware queries.                      |
| `booking`                           | Snapshot of the booking at the time of the event.                  |

Booking Insights accepts this event and returns `eventId`, `durationMinutes`, `daysUntilBooking`, and `timeBand` (`morning`, `afternoon`, or `evening`). The Event Processor checks that the function's response refers to the same event before persisting it. The API returns at most the latest 100 events for the signed-in user; an admin can see all projected events.

## 4. How Compose connects the services

The Compose file is the local source of truth. Container-to-container calls use service DNS names on the private `backend` network, not host `localhost`. Nginx is the only container with a published host port.

| Configuration                        | Used by                       | Compose behavior                                                                                                                                      |
| ------------------------------------ | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `JWT_SECRET`                         | Gateways and backend services | Shared JWT signing/verification secret.                                                                                                               |
| `RESOURCES_SERVICE_URL`              | Bookings and gateways         | Points to `http://resources-service:4102`.                                                                                                            |
| `RABBITMQ_URL`                       | Bookings and both gateways    | AMQP connection to `rabbitmq:5672`; gateway replicas compete on a shared durable queue.                                                               |
| `KAFKA_BROKERS`                      | Bookings and Event Processor  | Kafka bootstrap address `kafka:9092`.                                                                                                                 |
| `KAFKA_TOPIC`                        | Bookings and Event Processor  | Shared topic `unireserve.booking-events`.                                                                                                             |
| `REDIS_URL`                          | Both gateways                 | Socket.IO Redis adapter connects to `redis:6379`.                                                                                                     |
| `LAMBDA_INVOKE_URL`                  | Event Processor               | Calls the local RIE endpoint inside the Compose network. If set, this local HTTP path takes precedence over AWS invocation.                           |
| `LAMBDA_FUNCTION_NAME`, `AWS_REGION` | Event Processor in AWS mode   | Select the deployed Lambda function and region when no local invocation URL is configured. The AWS execution role must allow `lambda:InvokeFunction`. |

The broker is one Kafka node with three partitions and replication factor one. It is suitable for a local demonstration, not high availability. The Event Processor uses the fixed consumer group `unireserve-booking-event-projector` and subscribes from the beginning when that group has no committed offsets. Once offsets exist, Kafka resumes the group from its committed position.

The Lambda source is `backend/booking-insights-lambda/index.mjs`. For an AWS deployment, the SAM template is `backend/booking-insights-lambda/template.yaml`; build and deploy with:

```powershell
sam build --template-file backend/booking-insights-lambda/template.yaml
sam deploy --guided
```

The template deploys the function, not the Event Processor. Configure AWS credentials and grant the Event Processor's AWS execution role permission to invoke the deployed function. Keep credentials and production secrets out of `.env` files committed to Git.

## 5. Exercise and verify the full path

Log in and retrieve an available resource. In PowerShell:

```powershell
$login = Invoke-RestMethod `
  -Uri "http://localhost:8080/api/auth/login" `
  -Method Post `
  -ContentType "application/json" `
  -Body (@{ email = "student@ubbcluj.ro"; password = "demo123" } | ConvertTo-Json)
$headers = @{ Authorization = "Bearer $($login.token)" }
$resources = Invoke-RestMethod `
  -Uri "http://localhost:8080/api/resources" `
  -Headers $headers
$resources | Select-Object id, name, status
```

Choose an available resource ID from the output and create a booking for tomorrow. Use a time that does not overlap an existing booking for that resource:

```powershell
$resourceId = "<available-resource-id>"
$date = (Get-Date).AddDays(1).ToString("yyyy-MM-dd")
$booking = @{
  resourceId = $resourceId
  date       = $date
  startTime  = "14:00"
  endTime    = "15:00"
  purpose    = "Kafka event-stream tutorial"
} | ConvertTo-Json
$created = Invoke-RestMethod `
  -Uri "http://localhost:8080/api/bookings" `
  -Method Post `
  -Headers $headers `
  -ContentType "application/json" `
  -Body $booking
$created
```

If Kafka is reachable, the successful request produces a `booking.created` event. Wait briefly for the consumer and Lambda invocation, then query the protected projection endpoint:

```powershell
Start-Sleep -Seconds 2
$events = Invoke-RestMethod `
  -Uri "http://localhost:8080/api/booking-events" `
  -Headers $headers
$events | Select-Object -First 5 eventType, bookingId, occurredAt, insights
```

Find the event whose `bookingId` matches `$created.id`. Its `insights` should contain a numeric duration, a lead-time value, and a time band. This endpoint confirms the event was consumed, enriched by the function, and persisted. To inspect service health and errors:

```powershell
docker compose ps
docker compose logs --since 5m bookings-service event-processor booking-insights-lambda kafka
```

The app's notification view and `GET /api/notifications` demonstrate the separate RabbitMQ and Socket.IO path. To verify a second lifecycle type, update or cancel the test booking in the application; the corresponding `booking.updated` or `booking.cancelled` event should appear in the event projection.

## 6. Failure behavior and production considerations

The example has important delivery boundaries. Bookings saves a booking and notification before publishing to RabbitMQ and Kafka. If a publish fails, it logs the failure and leaves the database write intact; there is no transactional outbox, so a broker outage can produce a missing event. Production systems should use an outbox or equivalent reliable publication strategy and alert on publish failures.

The Event Processor invokes Lambda before inserting its projection. The event ID is the database key and duplicate inserts are ignored, making repeated processing idempotent at the projection. However, the current consumer logs and skips malformed or unsupported messages rather than placing them in a dead-letter topic. Production deployments should define retry limits, poison-message handling, replay procedures, retention, and monitoring. Replaying a retained topic with a new consumer group is different from changing offsets for the current group; do not reset production offsets without a recovery plan.

The local stack also uses a single Kafka broker, single RabbitMQ and Redis instances, development credentials, and TypeORM schema synchronization. The function emulator is not managed Lambda. These choices keep the working example easy to run, but do not provide production availability, managed secrets, migration discipline, or autoscaling. The C4 models and complete service communication matrix are in [the architecture guide](../architecture/frontend-architecture.md), [the system context](../diagrams/c4-context.md), and [the container diagram](../diagrams/c4-containers.md).
