import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  api,
  emitPlatformEvent,
  saveSession,
  type User,
} from "@unireserve/platform";
export default function App({ onLogin }: { onLogin?: (user: User) => void }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [register, setRegister] = useState(location.pathname === "/register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("student@ubbcluj.ro");
  const [password, setPassword] = useState("demo123");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    setRegister(location.pathname === "/register");
    setError("");
  }, [location.pathname]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const session = register
        ? await api.register(name, email, password)
        : await api.login(email, password);
      saveSession(session);
      onLogin?.(session.user);
      emitPlatformEvent("auth:changed", { user: session.user });
      navigate("/");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not sign in. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-page">
      <section className="auth-visual">
        <div className="brand">
          <div className="brand-mark">U</div>
          <div>
            <b>UniReserve</b>
            <span>Campus services</span>
          </div>
        </div>
        <div>
          <h1>
            Find your focus.
            <br />
            Make room for <em>what matters.</em>
          </h1>
          <p>
            Your campus, thoughtfully connected. Reserve inspiring spaces and
            the resources you need to do your best work.
          </p>
        </div>
        <div className="auth-quote">
          UNIVERSITY OF BABEȘ-BOLYAI&nbsp; · &nbsp;CLUJ-NAPOCA
        </div>
      </section>
      <section className="auth-form-wrap">
        <form className="auth-form" onSubmit={submit}>
          <div className="eyebrow">WELCOME TO UNIRESERVE</div>
          <h2>{register ? "Create your account" : "Welcome back"}</h2>
          <p>
            {register
              ? "Join your campus community and start planning."
              : "Sign in with your university account to continue."}
          </p>
          {error && <div className="alert">{error}</div>}
          {register && (
            <label>
              Full name
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </label>
          )}
          <label>
            University email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@ubbcluj.ro"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
          </label>
          <button className="primary-button" disabled={busy}>
            {busy
              ? "Please wait…"
              : register
                ? "Create account"
                : "Sign in securely"}{" "}
            <span style={{ float: "right" }}>→</span>
          </button>
          <div className="auth-foot">
            {register ? "Already registered?" : "New to UniReserve?"}{" "}
            <button
              type="button"
              onClick={() => {
                const nextRegister = !register;
                setRegister(nextRegister);
                setError("");
                navigate(nextRegister ? "/register" : "/login");
              }}
            >
              {register ? "Sign in" : "Create an account"}
            </button>
          </div>
          <div className="auth-foot" style={{ marginTop: 30 }}>
            Demo access: <b>student@ubbcluj.ro</b> / <b>demo123</b>
          </div>
        </form>
      </section>
    </div>
  );
}
