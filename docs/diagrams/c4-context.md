# C4 Context — UniReserve Phase 1

```mermaid
flowchart LR
  Student[Student or staff member]
  Admin[University administrator]
  System[UniReserve campus booking platform]
  Api[Temporary Mock API]
  Student -->|Browse spaces, book, receive updates| System
  Admin -->|Review campus workspace| System
  System -->|REST + Socket.IO| Api
```

The mock API represents the future API Gateway and notification service boundary. It is intentionally not a production backend.
