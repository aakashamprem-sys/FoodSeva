import { useState } from "react";

import { DEFAULT_LOC, SEARCH_RADIUS } from "./config.js";

export default function Welcome({ onLoc }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const fallback = () => onLoc(DEFAULT_LOC);
  const locate = () => {
    setBusy(true);
    setErr("");
    if (!navigator.geolocation) return fallback();
    navigator.geolocation.getCurrentPosition(
      (pos) => onLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {
        setBusy(false);
        setErr("Location access was not granted. You can still browse a sample area.");
      },
      { timeout: 8000 }
    );
  };
  return (
    <div className="welcome">
      <div className="logo">FoodSeva</div>
      <h1>Surplus food, shared nearby.</h1>
      <p>
        Homes, restaurants and events post extra cooked food. Anyone close by can see what is
        available and collect it.
      </p>
      <ol className="steps">
        <li><b>1</b>Share your location to see listings around you</li>
        <li><b>2</b>Check quantity, pickup time and recent confirmations</li>
        <li><b>3</b>Collect it, then confirm so others know</li>
      </ol>
      <button className="primary" onClick={locate} disabled={busy}>
        {busy ? "Locating…" : "Show listings near me"}
      </button>
      {err && <p className="err">{err}</p>}
      <button className="link" onClick={fallback}>Browse a sample area</button>
      <p className="tiny">
        Your exact location is not shown to other users. Community run, non-commercial.
      </p>
    </div>
  );
}
