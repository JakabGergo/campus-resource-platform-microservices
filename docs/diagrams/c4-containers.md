# C4 Container Model — UniReserve

```mermaid
flowchart LR
  Browser[Browser: React shell and four micro frontends]
  Nginx[Nginx: ingress and reverse proxy]
  Gateway1[API Gateway instance 1]
  Gateway2[API Gateway instance 2]
  Redis[(Redis Pub/Sub)]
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
  Bookings -->|Internal notification HTTP| Gateway1
  Bookings -->|Internal notification HTTP| Gateway2
```

The backend services, Redis, and databases are on a private Docker network. PostgreSQL databases have separate containers and persistent named volumes. Redis carries Socket.IO room events between gateway replicas, while Nginx balances REST requests and pins polling sessions to one replica. RabbitMQ, Kafka, FaaS, and production migrations are not part of this phase.
