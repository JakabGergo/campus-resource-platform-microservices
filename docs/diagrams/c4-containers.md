# C4 Container Model — UniReserve

```mermaid
flowchart LR
  Browser[Browser: React shell and four micro frontends]
  Nginx[Nginx: ingress and reverse proxy]
  Gateway1[API Gateway instance 1]
  Gateway2[API Gateway instance 2]
  Redis[(Redis Pub/Sub)]
  RabbitMQ[(RabbitMQ: booking notification exchange and queue)]
  Kafka[(Kafka: booking event stream)]
  Identity[Identity service: NestJS]
  Resources[Resources service: NestJS]
  Bookings[Bookings service: NestJS]
  EventProcessor[Event Processor: Kafka consumer group]
  IdentityDB[(Identity PostgreSQL)]
  ResourcesDB[(Resources PostgreSQL)]
  BookingsDB[(Bookings PostgreSQL)]
  EventsDB[(Event projection PostgreSQL)]

  Browser -->|HTTPS in deployment; REST and Socket.IO| Nginx
  Nginx -->|Round-robin /api; sticky /socket.io| Gateway1
  Nginx -->|Round-robin /api; sticky /socket.io| Gateway2
  Gateway1 <-->|Socket.IO room events| Redis
  Gateway2 <-->|Socket.IO room events| Redis
  Bookings -->|Durable notification events| RabbitMQ
  RabbitMQ -->|Shared consumer queue| Gateway1
  RabbitMQ -->|Shared consumer queue| Gateway2
  Gateway1 -->|Auth, resource, booking REST| Identity
  Gateway1 -->|Auth, resource, booking REST| Resources
  Gateway1 -->|Auth, resource, booking REST| Bookings
  Gateway2 -->|Auth, resource, booking REST| Identity
  Gateway2 -->|Auth, resource, booking REST| Resources
  Gateway2 -->|Auth, resource, booking REST| Bookings
  Gateway1 -->|Booking event history REST| EventProcessor
  Gateway2 -->|Booking event history REST| EventProcessor
  Identity --> IdentityDB
  Resources --> ResourcesDB
  Bookings --> BookingsDB
  EventProcessor --> EventsDB
  Bookings -->|Resource lookup with user's JWT| Resources
  Bookings -->|Keyed lifecycle events| Kafka
  Kafka -->|Consumer group| EventProcessor
```

The backend services, Redis, RabbitMQ, Kafka, and databases are on a private Docker network. PostgreSQL databases, RabbitMQ, and Kafka have persistent named volumes. RabbitMQ distributes booking notification events to one gateway consumer; Redis carries resulting Socket.IO room events between gateway replicas. Kafka retains keyed booking lifecycle events for the Event Processor consumer group. Nginx balances REST requests and pins polling sessions to one replica. FaaS and production migrations are not part of this phase.
