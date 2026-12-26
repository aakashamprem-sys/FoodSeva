import { useState } from "react";
import MapView from "./MapView.jsx";
import { Icon } from "./icons.jsx";
import { getMe, saveMe } from "./store.js";
import { createPost } from "./api.js";
import { MAX_SERVINGS } from "./config.js";

function fileToDataUrl(file) {
  return new Promise((res) => {
    const img = new Image();
    const r = new FileReader();
    r.onload = () => {
      img.onload = () => {
        const s = Math.min(1, 640 / img.width);
        const cv = document.createElement("canvas");
        cv.width = img.width * s;
        cv.height = img.height * s;
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        res(cv.toDataURL("image/jpeg", 0.7));
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  });
}

const Pills = ({ value, options, onChange }) => (
  <div className="pills">
    {options.map(([v, l]) => (
      <button key={v} className={value === v ? "on" : ""} onClick={() => onChange(v)}>{l}</button>
    ))}
  </div>
);

export default function PostFlow({ loc, onClose, onDone }) {
  const [step, setStep] = useState(1);
  const me = getMe();
  const [f, setF] = useState({
    title: "", desc: "", servings: 4, diet: "veg", photo: "",
    pos: loc, address: "", hours: 2, cookedAgo: 0,
    contactName: me?.name || "", contact: me?.phone || "",
  });
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [agreed, setAgreed] = useState(false);

  const canNext =
    step === 1 ? f.title.trim().length > 2
    : step === 2 ? true
    : f.contactName.trim() && f.contact.trim().length >= 7 && agreed;

  const submit = async () => {
    setBusy(true);
    setError("");
    saveMe({ ...(me || {}), id: me?.id || crypto.randomUUID(), name: f.contactName, phone: f.contact });
    const now = Date.now();
    try {
      await createPost({
        title: f.title.trim(), desc: f.desc.trim(), servings: Number(f.servings), diet: f.diet,
        photo: f.photo, lat: f.pos.lat, lng: f.pos.lng, address: f.address.trim(),
        cookedAt: now - f.cookedAgo * 3600000, expiresAt: now + f.hours * 3600000,
        contactName: f.contactName.trim(), contact: f.contact.trim(),
      });
      onDone();
    } catch {
      setBusy(false);
      setError("Could not publish the listing. Please try again.");
    }
  };

  const useMine = () =>
    navigator.geolocation?.getCurrentPosition((p) =>
      set("pos", { lat: p.coords.latitude, lng: p.coords.longitude })
    );

  return (
    <div className="overlay full">
      <div className="flow">
        <div className="flow-top">
          <button className="link" onClick={step === 1 ? onClose : () => setStep(step - 1)}>
            <Icon n={step === 1 ? "close" : "back"} />{step === 1 ? "Cancel" : "Back"}
          </button>
          <div className="dots">{[1, 2, 3].map((n) => <i key={n} className={n <= step ? "on" : ""} />)}</div>
          <span className="muted">Step {step} of 3</span>
        </div>

        {step === 1 && (
          <div className="step">
            <h2>What food is available?</h2>
            <label>Food name
              <input value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Dal, rice and sabzi" autoFocus />
            </label>
            <div className="two">
              <div>
                <span className="lbl">Type</span>
                <div className="seg wide">
                  <button className={f.diet === "veg" ? "on" : ""} onClick={() => set("diet", "veg")}>Veg</button>
                  <button className={f.diet === "nonveg" ? "on" : ""} onClick={() => set("diet", "nonveg")}>Non-veg</button>
                </div>
              </div>
              <div>
                <span className="lbl">Servings</span>
                <div className="stepper">
                  <button type="button" onClick={() => set("servings", Math.max(1, Number(f.servings) - 1))}>−</button>
                  <input
                    className="stepper-input"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max={MAX_SERVINGS}
                    value={f.servings}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      if (e.target.value === "") set("servings", "");
                      else if (!isNaN(v) && v >= 1 && v <= MAX_SERVINGS) set("servings", v);
                    }}
                    onBlur={() => {
                      const v = parseInt(f.servings, 10);
                      set("servings", isNaN(v) || v < 1 ? 1 : Math.min(v, MAX_SERVINGS));
                    }}
                  />
                  <button type="button" onClick={() => set("servings", Math.min(MAX_SERVINGS, Number(f.servings) + 1))}>+</button>
                </div>
              </div>
            </div>
            <label>Details (optional)
              <textarea rows="3" value={f.desc} onChange={(e) => set("desc", e.target.value)} placeholder="Packaging, allergens, whether to bring a container" />
            </label>
            <label className="photo-up">
              {f.photo ? <img src={f.photo} alt="" /> : <span><Icon n="camera" />Add a photo (recommended)</span>}
              <input type="file" accept="image/*" hidden onChange={async (e) => e.target.files[0] && set("photo", await fileToDataUrl(e.target.files[0]))} />
            </label>
          </div>
        )}

        {step === 2 && (
          <div className="step">
            <h2>Pickup location and time</h2>
            <p className="muted">Tap the map to set the pickup point.</p>
            <div className="pickmap">
              <MapView center={loc} picker onPick={(p) => set("pos", p)} pickedPos={f.pos} />
            </div>
            <button className="link" onClick={useMine}><Icon n="pin" />Use my current location</button>
            <label>Landmark or address
              <input value={f.address} onChange={(e) => set("address", e.target.value)} placeholder="e.g. Gate 2, green building" />
            </label>
            <span className="lbl">Prepared</span>
            <Pills value={f.cookedAgo} onChange={(v) => set("cookedAgo", v)} options={[[0, "Just now"], [1, "1 h ago"], [2, "2 h ago"], [4, "4 h ago"]]} />
            <span className="lbl">Available for</span>
            <Pills value={f.hours} onChange={(v) => set("hours", v)} options={[[1, "1 hour"], [2, "2 hours"], [3, "3 hours"], [5, "5 hours"]]} />
          </div>
        )}

        {step === 3 && (
          <div className="step">
            <h2>Contact details</h2>
            <p className="muted">Shown on your listing so people can call before collecting.</p>
            <label>Name
              <input value={f.contactName} onChange={(e) => set("contactName", e.target.value)} placeholder="Name" />
            </label>
            <label>Phone number
              <input type="tel" value={f.contact} onChange={(e) => set("contact", e.target.value)} placeholder="Phone" />
            </label>
            <div className="review">
              <b>{f.title}</b>
              <span>{f.diet === "veg" ? "Vegetarian" : "Non-vegetarian"} · {f.servings} servings · available {f.hours} h</span>
            </div>
            <label className="consent">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
              <span>
                I confirm the food is fresh and safe to eat, I have listed any common allergens, and I
                accept the Terms of use and Food safety guidelines.
              </span>
            </label>
          </div>
        )}

        <div className="flow-foot">
          {step < 3
            ? <button className="primary" disabled={!canNext} onClick={() => setStep(step + 1)}>Continue</button>
            : <button className="primary" disabled={!canNext || busy} onClick={submit}>{busy ? "Publishing…" : "Publish listing"}</button>}
          {error && <p className="err">{error}</p>}
        </div>
      </div>
    </div>
  );
}
