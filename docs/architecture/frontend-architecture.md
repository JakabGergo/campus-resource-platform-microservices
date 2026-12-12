# Frontend architecture — Phase 1

## Runtime shape

The browser loads one host shell. The shell's Vite Module Federation manifest points to separately built authentication, resources, bookings, and notifications remotes. React and ReactDOM are configured as shared dependencies so the remotes render inside the shell's React tree. Nginx proxies each remote prefix to its own static container; each entry is routed at `/<remote>/remoteEntry.js`, and its relative assets remain same-origin at `localhost:8080`. Nginx alone joins the ingress network that publishes the browser port. Frontend and backend service networks remain internal to Docker.

The shell owns the top-level React Router, navigation, session state, loading/error boundary, and a single Socket.IO connection. The authentication remote receives a login callback. The other remotes consume the shared API client and dispatch typed CustomEvents where user navigation must cross remote boundaries. A resource's reserve action emits `booking:start`; the shell routes to the booking form with that resource selected.

## Data and notification paths

REST requests use `/api` through Nginx to the mock API. The mock API owns its in-memory resources, reservations, and notification history. Booking POST/PATCH/DELETE handlers validate the request, update the in-memory booking collection, persist a notification item, and publish the item through Socket.IO. The shell socket listener broadcasts a typed `unireserve:notification:received` CustomEvent; the notifications remote subscribes and updates its view without refreshing.

## Replace the mock API

Keep the frontend contract in `packages/platform/src/api/client.ts`. In a later phase, point Nginx `/api` to the NestJS API Gateway and configure the shell's Socket.IO connection to its notification endpoint. Preserve the existing REST shapes and notification payload (or adapt them in the shared client). The browser should not know which business service owns a resource or booking; the gateway and internal service contracts handle that routing.

## Important limitations

The demo credentials, placeholder token, local-storage session, and in-memory records are not production security or persistence. The registration page is a presentation stub in this milestone. Each remote is independently built, but this Compose setup is a single instance of each service. Browser runtime URLs currently target `http://localhost:8080` for Docker assessment use.
