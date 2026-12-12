# C4 Container Model — UniReserve

```mermaid
flowchart LR
  Browser[Browser: React shell and four micro frontends]
  Nginx[Nginx: ingress and reverse proxy]
  Gateway[API Gateway: JWT validation, REST routing, Socket.IO]
  Identity[Identity service: NestJS]
  Resources[Resources service: NestJS]
  Bookings[Bookings service: NestJS]
  IdentityDB[(Identity PostgreSQL)]
  ResourcesDB[(Resources PostgreSQL)]
  BookingsDB[(Bookings PostgreSQL)]

  Browser -->|HTTPS in deployment; REST and Socket.IO| Nginx
  Nginx -->|/api and /socket.io| Gateway
  Gateway -->|Auth REST| Identity
  Gateway -->|Resource REST| Resources
  Gateway -->|Booking and notification REST| Bookings
  Identity --> IdentityDB
  Resources --> ResourcesDB
  Bookings --> BookingsDB
  Bookings -->|Resource lookup with user's JWT| Resources
  Bookings -->|Internal notification HTTP| Gateway
```

The backend services and databases are on a private Docker network. PostgreSQL databases have separate containers and persistent named volumes. RabbitMQ, Kafka, FaaS, production migrations, and horizontal scaling are not part of this phase.
