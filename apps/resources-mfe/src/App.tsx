import React, { useEffect, useMemo, useState } from "react";
import { api, emitPlatformEvent, type Resource } from "@unireserve/platform";
export default function App() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("All spaces");
  const [error, setError] = useState("");
  useEffect(() => {
    api
      .resources()
      .then(setResources)
      .catch((e) => setError(e.message));
  }, []);
  const filtered = useMemo(
    () =>
      resources.filter(
        (r) =>
          (kind === "All spaces" || r.kind === kind) &&
          `${r.name} ${r.building} ${r.features.join(" ")}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    [resources, kind, query],
  );
  return (
    <>
      <div className="eyebrow">THE CAMPUS IS YOURS</div>
      <h1 className="page-title">Find your space</h1>
      <p className="page-subtitle">
        Thoughtful spaces for focused work, collaboration, and everything in
        between.
      </p>
      <div className="toolbar">
        <input
          className="form-control"
          placeholder="⌕  Search spaces or buildings"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="form-control"
          value={kind}
          onChange={(e) => setKind(e.target.value)}
        >
          <option>All spaces</option>
          <option>Classroom</option>
          <option>Computer lab</option>
          <option>Meeting room</option>
          <option>Equipment</option>
        </select>
        <span className="muted">{filtered.length} spaces</span>
      </div>
      {error && <div className="alert">{error}</div>}
      <div className="resource-grid">
        {filtered.map((r) => (
          <article className="resource-card" key={r.id}>
            <img src={r.image} alt="" />
            <div className="resource-card-body">
              <div className="eyebrow">
                {r.kind.toUpperCase()} · {r.building.toUpperCase()}
              </div>
              <h3 style={{ marginTop: 7 }}>{r.name}</h3>
              <div className="muted">♙ &nbsp;Up to {r.capacity} people</div>
              <div className="resource-tags">
                {r.features.map((f) => (
                  <span key={f}>{f}</span>
                ))}
              </div>
              <div className="resource-footer">
                <b>
                  <span className="status-pill">{r.status}</span>
                </b>
                <button
                  className="small-button"
                  onClick={() =>
                    emitPlatformEvent("booking:start", { resourceId: r.id })
                  }
                >
                  Reserve space →
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {!error && !filtered.length && (
        <div className="content-card empty-state">
          No spaces match those filters yet.
        </div>
      )}
    </>
  );
}
