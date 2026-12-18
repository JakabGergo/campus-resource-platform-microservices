## What your logs show

- **Nginx received the booking request:**  
  `POST /api/bookings ... 201` at `13:42:36` means the request reached the API and created a booking successfully. The following `GET /api/bookings ... 200` is the app refreshing its booking list.

- **The `304` responses are normal:**  
  `304 Not Modified` means the browser reused a cached response for those GET requests. It is not an error.

- **The Lambda runtime ran at the time of the booking:**  
  There is an invocation at `13:42:36`, the same second as the successful POST. That strongly suggests the booking event triggered Booking Insights. The invocations around `13:42:31` and `13:42:41` can be Compose health checks, which run periodically. The best confirmation is that the event appears in the processed events API with an `insights` object.

- **Your event API returned nine projected events:**  
  The results include `booking.created` and `booking.cancelled` records. Three cancellation records share a `bookingId` but have different `eventId` values, which indicates separate cancellation events were recorded for that booking. To identify the event from the POST at `13:42:36`, compare its booking ID with the POST response and the event records.

The Lambda runtime’s `produced bytes: 0` line is not enough on its own to say whether enrichment succeeded. Check the processed event’s `insights` field; the Event Processor stores that result only after a successful function response.

## Demo setup

Open separate Git Bash terminals in the project directory. Start these **before** creating a new booking.

### Terminal 1: watch Nginx requests

```bash
docker compose logs -f --tail=50 nginx
```

This shows requests arriving through the public entry point. During the demo, a successful booking should produce a `POST /api/bookings` with status `201`.

### Terminal 2: watch new Kafka records

```bash
MSYS_NO_PATHCONV=1 docker compose exec kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server kafka:9092 --topic unireserve.booking-events --property print.key=true --property print.timestamp=true
```

The `MSYS_NO_PATHCONV=1` prefix prevents Git Bash from rewriting the Linux path inside the Kafka container. This command listens for new records; it does not dump all the old records first.

After you create the booking, look for a `booking.created` record. Its Kafka key should be the booking ID.

### Terminal 3: observe Redis activity

```bash
docker compose exec redis redis-cli MONITOR
```

Keep the app connected and open to Notifications, then create the booking. Redis activity during the live update demonstrates the Socket.IO adapter communicating through Redis between gateway replicas.

Press **Ctrl+C** to stop monitoring. `MONITOR` can produce a lot of output.

### Terminal 4: watch the function and backend services

```bash
docker compose logs -f --tail=50 bookings-service event-processor booking-insights-lambda api-gateway-1 api-gateway-2
```

Create a booking and watch for a Lambda invocation at around the same time. You may also see periodic health-check invocations. The event API and its `insights` field are the stronger proof that the booking event was processed successfully.

### Before and after: check RabbitMQ

Run this before creating the booking, then run it again afterward:

```bash
docker compose exec rabbitmq rabbitmqctl list_queues name messages_ready messages_unacknowledged consumers
```

Your earlier output showed `consumers = 2`, so both gateway replicas are listening to the shared notification queue. The message can be consumed and acknowledged very quickly, so the queue may show zero both before and after the booking. That is expected for a work queue.

For the user-visible proof, keep the Notifications view open. The new notification should appear live. The app also fetches stored notification history, so you can still show the notification after it has left the queue.

## Run the demo

1. Confirm the services are running:

   ```bash
   docker compose ps
   ```

2. Start the four terminals above. For RabbitMQ, record the initial queue counts.

3. In the browser, sign in, open the Notifications view, and create a booking using an available resource and time.

4. Show the evidence in sequence:
   - **Nginx:** `POST /api/bookings` returns `201`.
   - **RabbitMQ path:** the notification appears in the app; the gateway replicas are queue consumers.
   - **Redis:** Redis activity appears while the live socket notification is delivered.
   - **Kafka:** a `booking.created` record appears, keyed by the booking ID.
   - **Function and projection:** a Lambda invocation appears, and the matching event is stored with insights.

5. To inspect the processed event, run this in the browser developer console while signed in:

   ```javascript
   const session = JSON.parse(localStorage.getItem("unireserve.session"));
   const events = await fetch("/api/booking-events", {
     headers: { Authorization: `Bearer ${session.token}` },
   }).then((r) => r.json());

   console.table(
     events.map(({ eventType, bookingId, occurredAt, insights }) => ({
       eventType,
       bookingId,
       occurredAt,
       insights,
     })),
   );
   ```

   Match `bookingId` to the ID in the booking request’s response in the browser Network panel.

**What your current output already demonstrates:** Nginx received a booking and returned success; a Lambda invocation occurred at the same time; and the event endpoint contains processed booking events. To make the demo especially clear, use a fresh booking and match its ID across the Kafka record and the event API result.
