# C4 Container Model — UniReserve

```mermaid
flowchart LR
  Browser[Browser: React shell and four micro frontends]
  Nginx[Nginx: ingress and reverse proxy]
  Gateway1[API Gateway instance 1]
  Gateway2[API Gateway instance 2]
  Redis[(Redis Pub/Sub)]
  RabbitMQ[(RabbitMQ: booking notification exchange and queue)]
  Identity[Identity service: NestJS]
  Resources[Resources service: NestJS]
  Bookings[Bookings service: NestJS]
  IdentityDB[(Identity PostgreSQL)]
  ResourcesDB[(Resources PostgreSQL)]
  BookingsDB[(Bookings PostgreSQL)]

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
  Identity --> IdentityDB
  Resources --> ResourcesDB
  Bookings --> BookingsDB
  Bookings -->|Resource lookup with user's JWT| Resources
```

The backend services, Redis, RabbitMQ, and databases are on a private Docker network. PostgreSQL databases and RabbitMQ have persistent named volumes. RabbitMQ distributes booking notification events to one gateway consumer; Redis carries resulting Socket.IO room events between gateway replicas. Nginx balances REST requests and pins polling sessions to one replica. Kafka, FaaS, and production migrations are not part of this phase.
