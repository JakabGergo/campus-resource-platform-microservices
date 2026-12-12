# Module Federation runtime

```mermaid
flowchart LR
  Browser[Browser: one UniReserve app] -->|GET /| Nginx[Nginx: localhost:8080]
  Nginx --> Shell[Host Shell static container]
  Shell -->|runtime remoteEntry.js| Nginx
  Nginx --> Auth[Authentication MFE]
  Nginx --> Resources[Resources MFE]
  Nginx --> Bookings[Bookings MFE]
  Nginx --> Notifications[Notifications MFE]
  Shell -. shared singleton .-> React[React + ReactDOM]
  Auth -. shared singleton .-> React
  Resources -. shared singleton .-> React
  Bookings -. shared singleton .-> React
  Notifications -. shared singleton .-> React
```
