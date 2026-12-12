export type Role = "student" | "staff" | "admin";
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}
export type ResourceKind =
  "Classroom" | "Computer lab" | "Meeting room" | "Equipment";
export interface Resource {
  id: string;
  name: string;
  kind: ResourceKind;
  building: string;
  capacity: number;
  image: string;
  features: string[];
  status: "Available" | "In use" | "Maintenance";
}
export type BookingStatus = "Confirmed" | "Pending" | "Cancelled";
export interface Booking {
  id: string;
  resourceId: string;
  resourceName: string;
  userId: string;
  userName: string;
  date: string;
  startTime: string;
  endTime: string;
  purpose: string;
  status: BookingStatus;
}
export interface AppNotification {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  type: "success" | "info" | "warning";
}
