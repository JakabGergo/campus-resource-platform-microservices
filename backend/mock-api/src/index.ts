import express from "express";
import cors from "cors";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { Server } from "socket.io";
import type {
  AppNotification,
  Booking,
  Resource,
  User,
} from "@unireserve/platform";

const app = express();
const server = createServer(app);
const io = new Server(server, { cors: { origin: true, credentials: true } });
app.use(cors());
app.use(express.json());
const demoEmail = process.env.DEMO_USER_EMAIL ?? "student@ubbcluj.ro";
const demoPassword = process.env.DEMO_USER_PASSWORD ?? "demo123";
const user: User = {
  id: "user-student-1",
  name: "Alex Student",
  email: demoEmail,
  role: "student",
};
const resources: Resource[] = [
  {
    id: "r1",
    name: "Avram Iancu 101",
    kind: "Classroom",
    building: "Main Building",
    capacity: 48,
    image:
      "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=80",
    features: ["Projector", "Whiteboard", "Hybrid-ready"],
    status: "Available",
  },
  {
    id: "r2",
    name: "Computer Lab C2",
    kind: "Computer lab",
    building: "FSEGA Campus",
    capacity: 30,
    image:
      "https://images.unsplash.com/photo-1581092918056-0c4c3cd5e0e0?auto=format&fit=crop&w=900&q=80",
    features: ["30 workstations", "GPU enabled", "Dual displays"],
    status: "Available",
  },
  {
    id: "r3",
    name: "Horea Meeting Room",
    kind: "Meeting room",
    building: "Central Library",
    capacity: 10,
    image:
      "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=900&q=80",
    features: ["Video conferencing", "Display", "Quiet zone"],
    status: "Available",
  },
  {
    id: "r4",
    name: "Multimedia Studio",
    kind: "Equipment",
    building: "Media Centre",
    capacity: 6,
    image:
      "https://images.unsplash.com/photo-1492619375914-88005aa9e8fb?auto=format&fit=crop&w=900&q=80",
    features: ["Camera kit", "Lighting", "Audio booth"],
    status: "Available",
  },
];
const bookings: Booking[] = [
  {
    id: "b1",
    resourceId: "r2",
    resourceName: "Computer Lab C2",
    userId: user.id,
    userName: user.name,
    date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    startTime: "10:00",
    endTime: "12:00",
    purpose: "Distributed systems project",
    status: "Confirmed",
  },
];
const notifications: AppNotification[] = [];
const accounts = new Map<string, { password: string; user: User }>([
  [demoEmail.toLowerCase(), { password: demoPassword, user }],
]);
const notify = (
  title: string,
  message: string,
  type: AppNotification["type"] = "success",
) => {
  const notification: AppNotification = {
    id: randomUUID(),
    title,
    message,
    createdAt: new Date().toISOString(),
    read: false,
    type,
  };
  notifications.unshift(notification);
  io.emit("notification", notification);
  return notification;
};
app.get("/health", (_req, res) => res.json({ status: "ok" }));
app.get("/api/resources", (_req, res) => res.json(resources));
app.get("/api/bookings", (_req, res) => res.json(bookings));
app.get("/api/notifications", (_req, res) => res.json(notifications));
app.post("/api/auth/login", (req, res) => {
  const email = String(req.body?.email ?? "")
    .trim()
    .toLowerCase();
  const password = String(req.body?.password ?? "");
  const account = accounts.get(email);
  if (!account || account.password !== password)
    return res.status(401).json({ message: "Email or password is incorrect." });
  res.json({ user: account.user, token: "demo-token-not-for-production" });
});
app.post("/api/auth/register", (req, res) => {
  const name = String(req.body?.name ?? "").trim();
  const email = String(req.body?.email ?? "")
    .trim()
    .toLowerCase();
  const password = String(req.body?.password ?? "");
  if (!name || !email || password.length < 6)
    return res.status(400).json({
      message:
        "Enter a name, a valid email, and a password with at least 6 characters.",
    });
  if (accounts.has(email))
    return res
      .status(409)
      .json({ message: "An account already exists for this email." });
  const registeredUser: User = {
    id: `user-${randomUUID()}`,
    name,
    email,
    role: "student",
  };
  accounts.set(email, { password, user: registeredUser });
  res
    .status(201)
    .json({ user: registeredUser, token: "demo-token-not-for-production" });
});
app.post("/api/bookings", (req, res) => {
  const { resourceId, date, startTime, endTime, purpose } = req.body ?? {};
  const resource = resources.find((item) => item.id === resourceId);
  if (!resource || !date || !startTime || !endTime || !purpose)
    return res
      .status(400)
      .json({ message: "Choose a resource, date, time and purpose." });
  if (startTime >= endTime)
    return res
      .status(400)
      .json({ message: "End time must be after start time." });
  const booking: Booking = {
    id: randomUUID(),
    resourceId,
    resourceName: resource.name,
    userId: user.id,
    userName: user.name,
    date,
    startTime,
    endTime,
    purpose,
    status: "Confirmed",
  };
  bookings.unshift(booking);
  notify(
    "Reservation confirmed",
    `${resource.name} is booked for ${date} from ${startTime} to ${endTime}.`,
  );
  res.status(201).json(booking);
});
app.patch("/api/bookings/:id", (req, res) => {
  const booking = bookings.find((item) => item.id === req.params.id);
  if (!booking)
    return res.status(404).json({ message: "Reservation not found." });
  Object.assign(booking, req.body);
  if (booking.startTime >= booking.endTime)
    return res
      .status(400)
      .json({ message: "End time must be after start time." });
  notify(
    "Reservation updated",
    `${booking.resourceName} reservation has been changed to ${booking.date}, ${booking.startTime}–${booking.endTime}.`,
    "info",
  );
  res.json(booking);
});
app.delete("/api/bookings/:id", (req, res) => {
  const index = bookings.findIndex((item) => item.id === req.params.id);
  if (index < 0)
    return res.status(404).json({ message: "Reservation not found." });
  const [booking] = bookings.splice(index, 1);
  notify(
    "Reservation cancelled",
    `${booking.resourceName} reservation for ${booking.date} was cancelled.`,
    "warning",
  );
  res.status(204).end();
});
const port = Number(process.env.PORT ?? 4000);
server.listen(port, "0.0.0.0", () =>
  console.log(`UniReserve demo API listening on ${port}`),
);
