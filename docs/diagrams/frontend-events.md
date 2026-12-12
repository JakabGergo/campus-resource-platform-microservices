# Frontend event and server notification flow

```mermaid
sequenceDiagram
  participant U as User
  participant R as Resources MFE
  participant S as Host Shell
  participant B as Bookings MFE
  participant N as Nginx
  participant A as Mock API + Socket.IO
  participant F as Notifications MFE
  U->>R: Select Reserve space
  R-->>S: CustomEvent booking:start(resourceId)
  S-->>B: Route to booking form with resource ID
  U->>B: Submit reservation
  B->>N: POST /api/bookings
  N->>A: REST request
  A-->>B: Created booking
  A-->>N: Socket.IO notification event
  N-->>S: WebSocket notification
  S-->>F: CustomEvent notification:received
  F-->>U: Update notification history immediately
```
