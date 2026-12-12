# UniReserve architecture

## Runtime shape

The browser loads the host shell. Its Vite Module Federation manifest points to separately built authentication, resources, bookings, and notifications remotes. The shell owns top-level routing, navigation, the local session display, loading/error boundaries, and one Socket.IO client. Nginx routes remote assets, balances REST requests across two API Gateway instances, and uses sticky routing for Socket.IO polling; only Nginx publishes a host port.

## Backend services and data

Two NestJS API Gateway instances provide the browser's REST entry point. Each validates bearer JWTs for protected routes, forwards the authorization header, and routes requests to three internal services:

- Identity owns accounts and issues signed JWTs after validating passwords.
- Resources owns the resource catalog.
- Bookings owns reservations and their notification history. It calls Resources to validate the selected resource and sends a signed internal notification request to the Gateway for Socket.IO delivery.

Each service has its own PostgreSQL container and persistent named volume. Database ports and backend ports are not published to the host. Resources and Bookings verify JWTs as well as the gateway, and Bookings enforces reservation ownership.

The gateway instances use the Socket.IO Redis adapter to distribute room events through a private Redis service. Redis is used for cross-instance notification delivery, not as the source of persisted booking or notification data.

## REST and notification paths

The shared browser API client calls `/api` through Nginx and adds its stored bearer token to protected requests. The Gateway forwards those requests to an internal service. When a booking is created, edited, or cancelled, Bookings stores a notification in its database and asks the Gateway to publish the notification to connected clients. The shell dispatches the received item to the notifications remote through a browser CustomEvent.

The current service-to-service notification delivery is direct HTTP with an internal API key. RabbitMQ/Kafka delivery and production database migrations are future work. TypeORM schema synchronization is enabled only in the Compose development configuration.
