import React, { Suspense, lazy, useEffect, useState } from "react";
import {
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { io, type Socket } from "socket.io-client";
import {
  clearSession,
  getSession,
  onPlatformEvent,
  type AppNotification,
  type User,
} from "@unireserve/platform";
const Auth = lazy(() => import("auth/App"));
const Resources = lazy(() => import("resources/App"));
const Bookings = lazy(() => import("bookings/App"));
const Notifications = lazy(() => import("notifications/App"));
function RemoteFallback() {
  return (
    <div className="remote-fallback">
      <span className="spinner" /> Loading campus workspace…
    </div>
  );
}
class RemoteBoundary extends React.Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="content-card alert">
        This campus section could not be loaded. Refresh the page to try again.
      </div>
    ) : (
      this.props.children
    );
  }
}
function RemoteError({ children }: { children: React.ReactNode }) {
  return (
    <RemoteBoundary>
      <React.Suspense fallback={<RemoteFallback />}>{children}</React.Suspense>
    </RemoteBoundary>
  );
}
export default function Shell() {
  const [user, setUser] = useState<User | null>(
    () => getSession()?.user ?? null,
  );
  const [unread, setUnread] = useState(0);
  const [socketState, setSocketState] = useState("connecting");
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if (!user) {
      setSocketState("disconnected");
      return;
    }
    const token = getSession()?.token;
    if (!token) {
      setSocketState("disconnected");
      return;
    }
    setSocketState("connecting");
    const socket: Socket = io({
      path: "/socket.io",
      transports: ["websocket", "polling"],
      auth: { token },
    });
    socket.on("connect", () => setSocketState("live"));
    socket.on("disconnect", () => setSocketState("reconnecting"));
    socket.on("notification", (item: AppNotification) => {
      setUnread((n) => n + 1);
      window.dispatchEvent(
        new CustomEvent("unireserve:notification:received", {
          detail: { notification: item },
        }),
      );
    });
    return () => {
      socket.off("disconnect");
      socket.disconnect();
    };
  }, [user?.id]);
  useEffect(() => {
    const stopAuth = onPlatformEvent("auth:changed", ({ user }) =>
      setUser(user),
    );
    const stopBooking = onPlatformEvent("booking:start", ({ resourceId }) =>
      navigate(`/bookings?resource=${encodeURIComponent(resourceId)}`),
    );
    return () => {
      stopAuth();
      stopBooking();
    };
  }, [navigate]);
  const logout = () => {
    clearSession();
    setUser(null);
    navigate("/login");
  };
  if (
    !user &&
    location.pathname !== "/login" &&
    location.pathname !== "/register"
  )
    return (
      <RemoteError>
        <Auth onLogin={setUser} onLogout={logout} />
      </RemoteError>
    );
  if (location.pathname === "/login" || location.pathname === "/register")
    return (
      <RemoteError>
        <Auth onLogin={setUser} onLogout={logout} />
      </RemoteError>
    );
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">U</div>
          <div>
            <b>UniReserve</b>
            <span>Campus services</span>
          </div>
        </div>
        <div className="campus-select">
          <span className="campus-icon">⌂</span>
          <span>
            <b>UBB Cluj-Napoca</b>
            <small>Main campus</small>
          </span>
          <span className="chevron">⌄</span>
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav className="main-nav">
          <NavLink to="/" end>
            <span>◫</span> Overview
          </NavLink>
          <NavLink to="/resources">
            <span>▦</span> Find a space
          </NavLink>
          <NavLink to="/bookings">
            <span>▣</span> My reservations
          </NavLink>
          <NavLink to="/notifications">
            <span>♧</span> Notifications{unread > 0 && <em>{unread}</em>}
          </NavLink>
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">✳</div>
            <b>Need a hand?</b>
            <p>Our campus team is here to help with your reservations.</p>
            <button>
              Visit help centre <span>↗</span>
            </button>
          </div>
          <div className="profile-row">
            <div className="avatar">
              {user?.name
                ?.split(" ")
                .map((n) => n[0])
                .join("")}
            </div>
            <div className="profile-copy">
              <b>{user?.name}</b>
              <small>{user?.role} account</small>
            </div>
            <button className="icon-button" onClick={logout} title="Sign out">
              ↪
            </button>
          </div>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs">
            Workspace <span>/</span>{" "}
            <b>
              {location.pathname === "/"
                ? "Overview"
                : location.pathname
                    .slice(1)
                    .replace(/^./, (x) => x.toUpperCase())}
            </b>
          </div>
          <div className="top-actions">
            <span className={`connection ${socketState}`}>
              <i /> {socketState === "live" ? "Live updates" : "Connecting"}
            </span>
            <button
              className="top-icon"
              onClick={() => navigate("/notifications")}
              aria-label="Notifications"
            >
              ♧{unread > 0 && <i />}
            </button>
            <div className="top-avatar">
              {user?.name
                ?.split(" ")
                .map((n) => n[0])
                .join("")}
            </div>
          </div>
        </header>
        <div className="page-content">
          <Routes>
            <Route path="/" element={<Overview user={user!} />} />
            <Route
              path="/resources/*"
              element={
                <RemoteError>
                  <Resources />
                </RemoteError>
              }
            />
            <Route
              path="/bookings/*"
              element={
                <RemoteError>
                  <Bookings />
                </RemoteError>
              }
            />
            <Route
              path="/notifications/*"
              element={
                <RemoteError>
                  <Notifications />
                </RemoteError>
              }
            />
            <Route path="*" element={<Overview user={user!} />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
function Overview({ user }: { user: User }) {
  const nav = useNavigate();
  const [items, setItems] = useState(0);
  useEffect(() => {
    import("@unireserve/platform").then(({ api }) =>
      api
        .bookings()
        .then((b) => setItems(b.length))
        .catch(() => {}),
    );
  }, []);
  return (
    <>
      <section className="welcome-row">
        <div>
          <div className="eyebrow">
            SATURDAY, DECEMBER 12, 2026{" "}
            <span className="weather">☀ 8° Cluj-Napoca</span>
          </div>
          <h1>
            Good morning, {user.name.split(" ")[0]} <span>✦</span>
          </h1>
          <p>Make today a little more productive. What are you looking for?</p>
        </div>
        <button className="primary-button" onClick={() => nav("/resources")}>
          ＋&nbsp; New reservation
        </button>
      </section>
      <section className="hero-card">
        <div className="hero-content">
          <div className="hero-tag">
            <i /> CAMPUS, MADE YOURS
          </div>
          <h2>
            Your next great idea
            <br />
            needs the <em>right space.</em>
          </h2>
          <p>
            Discover inspiring rooms and resources across campus, all in one
            place.
          </p>
          <button className="hero-button" onClick={() => nav("/resources")}>
            Explore campus spaces <span>→</span>
          </button>
          <div className="hero-counts">
            <span>
              <b>120+</b> bookable spaces
            </span>
            <span>
              <b>8</b> campus buildings
            </span>
          </div>
        </div>
        <div className="hero-art">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-building">
            <div className="roof" />
            <div className="columns">
              <i />
              <i />
              <i />
              <i />
            </div>
            <div className="building-base" />
          </div>
          <div className="art-sun" />
        </div>
      </section>
      <section className="section-heading">
        <div>
          <h2>Your workspace</h2>
          <p>Everything you need to plan your campus day.</p>
        </div>
        <button className="text-button" onClick={() => nav("/bookings")}>
          View all reservations <span>→</span>
        </button>
      </section>
      <section className="stat-grid">
        <button className="stat-card" onClick={() => nav("/bookings")}>
          <div className="stat-icon blue">▣</div>
          <div className="stat-top">
            UPCOMING BOOKINGS <span>↗</span>
          </div>
          <strong>{items.toString().padStart(2, "0")}</strong>
          <small>Active reservations</small>
        </button>
        <button className="stat-card" onClick={() => nav("/resources")}>
          <div className="stat-icon green">▦</div>
          <div className="stat-top">
            AVAILABLE SPACES <span>↗</span>
          </div>
          <strong>36</strong>
          <small>Ready to reserve today</small>
        </button>
        <button className="stat-card" onClick={() => nav("/notifications")}>
          <div className="stat-icon amber">✳</div>
          <div className="stat-top">
            CAMPUS UPDATES <span>↗</span>
          </div>
          <strong>Live</strong>
          <small>Stay in the know</small>
        </button>
      </section>
      <section className="tip-banner">
        <div className="tip-mark">✦</div>
        <div>
          <b>A good space makes all the difference.</b>
          <p>
            Browse by capacity, equipment, or building to find your perfect
            spot.
          </p>
        </div>
        <button onClick={() => nav("/resources")}>
          Find your space&nbsp; →
        </button>
      </section>
    </>
  );
}
