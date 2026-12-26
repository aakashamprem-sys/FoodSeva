import { useEffect, useState } from "react";
import { Icon, Diet } from "./icons.jsx";
import { adminReview, loadReported } from "./api.js";
import { ago } from "./store.js";

export default function Admin({ onClose }) {
  const [items, setItems] = useState(null);
  const [err, setErr] = useState("");
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    try {
      setItems(await loadReported());
    } catch (e) {
      setErr(e.message || "Could not load reports.");
    }
  };
  useEffect(() => { load(); }, []);

  const decide = async (id, decision) => {
    setBusyId(id);
    setErr("");
    try {
      await adminReview(id, decision);
      await load();
    } catch (e) {
      setErr(e.message || "Action failed.");
    }
    setBusyId(null);
  };

  const state = (p) =>
    p.status === "gone" || p.reports >= 3 ? "Hidden" : p.expiresAt < Date.now() ? "Expired" : "Live";

  return (
    <div className="overlay full">
      <div className="flow">
        <div className="flow-top">
          <button className="link" onClick={onClose}><Icon n="back" />Back</button>
          <b>Reported listings</b>
          <span />
        </div>
        <div className="step">
          {err && <p className="err">{err}</p>}
          {items === null && !err && <p className="muted">Loading…</p>}
          {items?.length === 0 && <p className="muted">No reported listings in the last 7 days.</p>}
          {items?.map((p) => (
            <div className="review" key={p.id}>
              <div className="row1">
                <b>{p.title}</b>
                <span className={`badge ${state(p) === "Live" ? "active" : "new"}`}>{state(p)}</span>
              </div>
              <span><Diet diet={p.diet} /> {p.servings} servings · posted {ago(p.createdAt)}</span>
              <span>{p.address || "No address"} · {p.contactName} {p.contact && `· ${p.contact}`}</span>
              {p.desc && <span>{p.desc}</span>}
              <span><b style={{ color: "var(--red)" }}>{p.reports}</b> report{p.reports === 1 ? "" : "s"}</span>
              <div className="actions" style={{ gridTemplateColumns: "1fr 1fr", marginTop: 8 }}>
                <button disabled={busyId === p.id} onClick={() => decide(p.id, "keep")}>Keep listing</button>
                <button className="warn" disabled={busyId === p.id} onClick={() => decide(p.id, "remove")}>Remove</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
