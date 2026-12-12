# C4 Context — UniReserve

```mermaid
flowchart LR
  Student[Student or staff member]
  Admin[University administrator]
  System[UniReserve campus booking platform]
  Gateway[API Gateway]
  Student -->|Browse spaces, book, receive updates| System
  Admin -->|Review campus workspace| System
  System -->|REST + Socket.IO| Gateway
```

The Gateway routes authenticated REST requests to the Identity, Resources, and Bookings services. Its internal implementation and PostgreSQL data stores are shown in the C4 container model.
