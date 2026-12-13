# Frontend event and server notification flow

```mermaid
sequenceDiagram
  participant U as User
  participant RM as Resources MFE
  participant S as Host Shell
  participant B as Bookings MFE
  participant N as Nginx
  participant G1 as API Gateway 1
  participant G2 as API Gateway 2
  participant BS as Bookings service
  participant Q as RabbitMQ
  participant RD as Redis
  participant K as Kafka
  participant EP as Event Processor
  participant L as Booking Insights Lambda
  participant F as Notifications MFE
  U->>RM: Select Reserve space
  RM-->>S: CustomEvent booking:start(resourceId)
  S-->>B: Route to booking form with resource ID
  U->>B: Submit reservation
  B->>N: POST /api/bookings
  N->>G1: REST request
  G1->>BS: Forward booking request
  BS-->>G1: Created booking
  BS->>Q: Publish durable notification event
  Q->>G2: Competing consumer receives event
  G2->>RD: Publish to user's Socket.IO room
  RD-->>G1: Forward room event across gateways
  G1-->>S: Socket.IO notification
  BS->>K: Append keyed booking lifecycle event
  K->>EP: Consumer group reads event
  EP->>L: Invoke booking insights function
  L-->>EP: Return duration, lead time, and time band
  EP->>EP: Idempotently persist enriched audit projection
  S-->>F: CustomEvent notification:received
  F-->>U: Update notification history immediately
```
