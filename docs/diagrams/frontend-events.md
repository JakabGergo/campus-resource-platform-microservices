# UML-style booking, notification, and event-stream sequence

```mermaid
sequenceDiagram
  actor User
  participant UI as Shell and micro frontends
  participant N as Nginx
  participant G1 as API Gateway 1
  participant G2 as API Gateway 2
  participant BS as Bookings service
  participant RS as Resources service
  participant BDB as Bookings PostgreSQL
  participant R as RabbitMQ
  participant Redis as Redis adapter
  participant K as Kafka
  participant EP as Event Processor
  participant EDB as Event Processor PostgreSQL
  participant L as Booking Insights Lambda

  User->>UI: Submit booking form
  UI->>N: POST /api/bookings with bearer JWT
  N->>G1: Load-balanced REST request
  G1->>G1: Verify JWT
  G1->>BS: Forward request and authorization header
  BS->>RS: GET /resources/{id} with user's JWT
  RS-->>BS: Resource details and availability
  BS->>BDB: Save booking
  BS->>BDB: Save notification history row
  BS->>R: Publish durable booking.notification
  BS->>K: Publish lifecycle event keyed by bookingId

  par REST response
    BS-->>G1: Booking response
    G1-->>N: REST response
    N-->>UI: Booking response
  and RabbitMQ notification
    R->>G2: Deliver to one competing gateway consumer
    G2->>Redis: Emit to authenticated user room
    Redis-->>G1: Share event if user is connected to G1
    G1-->>UI: Socket.IO notification
    UI-->>User: Update notification view
  and Kafka projection
    K->>EP: Consumer group reads lifecycle event
    EP->>EP: Validate event schema
    EP->>L: Invoke function (local RIE or AWS Lambda)
    L-->>EP: duration, daysUntilBooking, timeBand
    EP->>EDB: Persist enriched projection using unique eventId
  end

```

The sequence shows one possible load-balanced request path; either gateway can handle REST or consume the RabbitMQ message. RabbitMQ delivery and Kafka processing are independent of the HTTP response. The RabbitMQ notification is also stored in Bookings PostgreSQL for later history requests. Broker publishing is best-effort after database persistence in this implementation; see the failure and recovery notes in [service architecture and communication](../architecture/frontend-architecture.md).
