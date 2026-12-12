import React, { useEffect, useState } from "react";
import {
  api,
  onPlatformEvent,
  type AppNotification,
} from "@unireserve/platform";
export default function App() {
  const [items, setItems] = useState<AppNotification[]>([]);
  useEffect(() => {
    api
      .notifications()
      .then(setItems)
      .catch(() => {});
    return onPlatformEvent("notification:received", ({ notification }) =>
      setItems((prev) => [notification, ...prev]),
    );
  }, []);
  const unread = items.filter((i) => !i.read).length;
  return (
    <>
      <div className="eyebrow">STAY IN THE LOOP</div>
      <h1 className="page-title">Notifications</h1>
      <p className="page-subtitle">
        Updates about your campus reservations, delivered as they happen.
      </p>
      <div className="content-card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 8,
          }}
        >
          <div className="eyebrow">RECENT ACTIVITY · {items.length}</div>
          {unread > 0 && <span className="status-pill">{unread} new</span>}
        </div>
        {items.length === 0 ? (
          <div className="empty-state">
            You're all caught up. Reservation updates will appear here in real
            time.
          </div>
        ) : (
          items.map((item) => (
            <div className="notification-row" key={item.id}>
              <i
                className={`notification-dot ${item.type === "warning" ? "warning" : ""}`}
              />
              <div>
                <b>{item.title}</b>
                <p>{item.message}</p>
                <small>{new Date(item.createdAt).toLocaleString()}</small>
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
}
