import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api, type Booking, type Resource } from "@unireserve/platform";
const today = () => new Date().toISOString().slice(0, 10);
export default function App() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [resourceId, setResourceId] = useState("");
  const [date, setDate] = useState(today());
  const [startTime, setStart] = useState("09:00");
  const [endTime, setEnd] = useState("10:00");
  const [purpose, setPurpose] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  async function refresh() {
    try {
      const rows = await api.bookings();
      setBookings(rows);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => {
    api
      .resources()
      .then(setResources)
      .catch(() => {});
    refresh();
  }, []);
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("resource");
    if (id) {
      setResourceId(id);
      setCreating(true);
    }
  }, [location.search]);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.createBooking({
        resourceId,
        date,
        startTime,
        endTime,
        purpose,
      });
      setCreating(false);
      setPurpose("");
      await refresh();
      navigate("/bookings");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function cancel(id: string) {
    try {
      await api.cancelBooking(id);
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function move(b: Booking) {
    const next = prompt("Choose a new date (YYYY-MM-DD)", b.date);
    if (!next) return;
    try {
      await api.updateBooking(b.id, { date: next });
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <>
      <div className="eyebrow">YOUR CAMPUS SCHEDULE</div>
      <h1 className="page-title">My reservations</h1>
      <p className="page-subtitle">
        Keep your campus plans in one place. Make changes whenever you need.
      </p>
      {error && <div className="alert">{error}</div>}
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          marginBottom: 12,
        }}
      >
        <button
          className="primary-button"
          onClick={() => setCreating(!creating)}
        >
          {creating ? "Close" : "＋ New reservation"}
        </button>
      </div>
      {creating && (
        <form className="content-card booking-form" onSubmit={save}>
          <label className="full">
            Campus resource
            <select
              className="form-control"
              required
              value={resourceId}
              onChange={(e) => setResourceId(e.target.value)}
            >
              <option value="">Choose a space</option>
              {resources.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} · {r.building}
                </option>
              ))}
            </select>
          </label>
          <label>
            Date
            <input
              className="form-control"
              type="date"
              min={today()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </label>
          <label>
            Purpose
            <input
              className="form-control"
              placeholder="What are you working on?"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              required
            />
          </label>
          <label>
            Start time
            <input
              className="form-control"
              type="time"
              value={startTime}
              onChange={(e) => setStart(e.target.value)}
              required
            />
          </label>
          <label>
            End time
            <input
              className="form-control"
              type="time"
              value={endTime}
              onChange={(e) => setEnd(e.target.value)}
              required
            />
          </label>
          <div className="booking-actions">
            <button
              type="button"
              className="outline-button"
              onClick={() => setCreating(false)}
            >
              Cancel
            </button>
            <button className="primary-button" disabled={busy}>
              {busy ? "Saving…" : "Confirm reservation →"}
            </button>
          </div>
        </form>
      )}
      <div className="content-card" style={{ marginTop: 14 }}>
        <div className="eyebrow" style={{ marginBottom: 6 }}>
          UPCOMING & RECENT
        </div>
        {bookings.length === 0 ? (
          <div className="empty-state">
            No reservations yet. Find a space and make your first booking.
          </div>
        ) : (
          bookings.map((b) => (
            <div className="booking-row" key={b.id}>
              <div>
                <b>{b.resourceName}</b>
                <small>{b.purpose}</small>
              </div>
              <div>
                <b>
                  {new Date(`${b.date}T12:00:00`).toLocaleDateString(
                    undefined,
                    { month: "short", day: "numeric", year: "numeric" },
                  )}
                </b>
                <small>
                  {b.startTime} – {b.endTime}
                </small>
              </div>
              <div>
                <span
                  className={`status-pill ${b.status === "Cancelled" ? "cancelled" : ""}`}
                >
                  {b.status}
                </span>
              </div>
              <div className="row-actions">
                <button className="outline-button" onClick={() => move(b)}>
                  Edit
                </button>
                <button className="outline-button" onClick={() => cancel(b.id)}>
                  Cancel
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
}
