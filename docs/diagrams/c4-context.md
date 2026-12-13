# C4 Context — UniReserve

```mermaid
flowchart LR
  Student[Student or staff member]
  Staff[Campus staff]
  System[UniReserve campus resource booking platform]
  Student -->|Browse resources, manage bookings, receive notifications| System
  Staff -->|Review resource availability and bookings| System
```

This C4 context view shows the people who use UniReserve and the system boundary. The React application is the user-facing interface; authentication, resource and booking services, notifications, messaging infrastructure, and persistence are internal implementation details shown in the [container model](c4-containers.md). The web application exposes secured REST operations and server-push notifications to signed-in users.
