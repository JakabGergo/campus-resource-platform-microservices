# UniReserve architecture

## Runtime shape

The browser loads the host shell. Its Vite Module Federation manifest points to separately built authentication, resources, bookings, and notifications remotes. The shell owns top-level routing, navigation, the local session display, loading/error boundaries, and one Socket.IO client. Nginx routes remote assets, balances REST requests across two API Gateway instances, and uses sticky routing for Socket.IO polling; only Nginx publishes a host port.

## Backend services and data

Two NestJS API Gateway instances provide the browser's REST entry point. Each validates bearer JWTs for protected routes, forwards the authorization header, and routes requests to three internal services:

- Identity owns accounts and issues signed JWTs after validating passwords.
- Resources owns the resource catalog.
- Bookings owns reservations and their notification history. It calls Resources to validate the selected resource and publishes notification events to RabbitMQ.
- The Event Processor consumes booking lifecycle events from Kafka, invokes the AWS Lambda-compatible Booking Insights function, and stores an idempotent enriched projection in its own PostgreSQL database.
- Booking Insights computes duration, lead time, and time-of-day band. Compose runs the function in the AWS Lambda Node.js 22 base image with the Runtime Interface Emulator; an AWS SAM template deploys the same handler to managed Lambda.

Each service has its own PostgreSQL container and persistent named volume. Database ports and backend ports are not published to the host. Resources, Bookings, and the Event Processor verify JWTs as well as the gateway, and Bookings enforces reservation ownership.

The gateway instances consume notification events from a shared RabbitMQ queue and use the Socket.IO Redis adapter to distribute room events through a private Redis service. RabbitMQ handles service messaging; Redis handles cross-instance socket delivery, not persisted booking or notification data.

## REST and notification paths

The shared browser API client calls `/api` through Nginx and adds its stored bearer token to protected requests. The Gateway forwards those requests to an internal service. When a booking is created, edited, or cancelled, Bookings stores a notification in its database and publishes a durable RabbitMQ event. One gateway replica consumes the event and emits it to the user's Socket.IO room; Redis propagates the room event to clients connected to either replica. The shell dispatches the received item to the notifications remote through a browser CustomEvent.

Kafka partitions booking events by booking ID so lifecycle changes for one booking retain order. The Event Processor enriches events by invoking Booking Insights before recording them, then commits progress after the database write; unique event IDs make replayed deliveries idempotent. RabbitMQ carries notification work, while Kafka is the retained, replayable booking event stream. The single-node Compose broker and Lambda emulator are for development and do not provide production-level high availability or Lambda autoscaling. Production database migrations are future work. TypeORM schema synchronization is enabled only in the Compose development configuration.
