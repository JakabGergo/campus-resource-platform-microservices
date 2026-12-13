# C4 Container Model — UniReserve

```mermaid
flowchart LR
  Browser[Browser: React shell and four frontend remotes]
  Nginx[Nginx ingress]
  Gateway1[API Gateway 1]
  Gateway2[API Gateway 2]
  Redis[(Redis\nSocket.IO adapter)]
  RabbitMQ[(RabbitMQ\nTopic exchange and durable queue)]
  Kafka[(Kafka\nunireserve.booking-events)]
  Lambda[Booking Insights\nLambda handler]
  Identity[Identity service]
  Resources[Resources service]
  Bookings[Bookings service]
  EventProcessor[Event Processor]
  IdentityDB[(Identity PostgreSQL)]
  ResourcesDB[(Resources PostgreSQL)]
  BookingsDB[(Bookings PostgreSQL)]
  EventsDB[(Event projection PostgreSQL)]

  Browser -->|HTTP REST and Socket.IO| Nginx
  Nginx -->|Static assets and remoteEntry files| Browser
  Nginx -->|Round-robin REST /api| Gateway1
  Nginx -->|Round-robin REST /api| Gateway2
  Nginx -->|ip_hash Socket.IO /socket.io| Gateway1
  Nginx -->|ip_hash Socket.IO /socket.io| Gateway2
  Gateway1 <-->|Pub/Sub room broadcasts| Redis
  Gateway2 <-->|Pub/Sub room broadcasts| Redis
  RabbitMQ -->|AMQP consumer delivery| Gateway1
  RabbitMQ -->|AMQP consumer delivery| Gateway2
  Bookings -->|AMQP publish: booking.notification| RabbitMQ
  Gateway1 -->|HTTP REST; bearer JWT except login/register| Identity
  Gateway1 -->|HTTP REST; bearer JWT| Resources
  Gateway1 -->|HTTP REST; bearer JWT| Bookings
  Gateway1 -->|HTTP REST; bearer JWT| EventProcessor
  Gateway2 -->|HTTP REST; bearer JWT except login/register| Identity
  Gateway2 -->|HTTP REST; bearer JWT| Resources
  Gateway2 -->|HTTP REST; bearer JWT| Bookings
  Gateway2 -->|HTTP REST; bearer JWT| EventProcessor
  Identity -->|PostgreSQL| IdentityDB
  Resources -->|PostgreSQL| ResourcesDB
  Bookings -->|PostgreSQL| BookingsDB
  EventProcessor -->|PostgreSQL| EventsDB
  Bookings -->|HTTP REST with user's JWT| Resources
  Bookings -->|Kafka produce, key=bookingId| Kafka
  Kafka -->|Consumer group| EventProcessor
  EventProcessor -->|HTTP to local RIE or AWS Lambda Invoke| Lambda
```

Only Nginx publishes a host port (`8080` in Compose). Internal APIs, databases, Redis, RabbitMQ, Kafka, and the local Lambda runtime are on private Docker networks. Each backend service owns a separate PostgreSQL database.

Nginx balances REST requests across both gateway replicas and uses `ip_hash` for Socket.IO polling affinity. RabbitMQ consumers compete on one queue, so each notification is handled by one gateway; the Redis Socket.IO adapter then makes the room emission available to clients connected to either replica. Kafka is a separate lifecycle stream: Bookings publishes events keyed by booking ID, and the Event Processor consumer group invokes Booking Insights before persisting a projection. The local Compose function uses the Lambda Runtime Interface Emulator; the same handler is deployable with the AWS SAM template.

For the configuration and failure semantics behind these connections, see [service architecture and communication](../architecture/frontend-architecture.md).
