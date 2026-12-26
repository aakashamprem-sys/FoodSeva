import { useState } from "react";
import { sendCode, verifyCode } from "./auth.js";
import { Icon } from "./icons.jsx";

export default function SignIn({ reason, onClose, onDone }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const run = async (fn) => {
    setBusy(true);
    setErr("");
    try {
      await fn();
    } catch (e) {
      setErr(e.message || "Something went wrong. Please try again.");
    }
    setBusy(false);
  };

  const send = () => run(async () => { await sendCode(email.trim()); setSent(true); });
  const verify = () => run(async () => { await verifyCode(email.trim(), code.trim()); onDone(); });

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="d-head">
          <h2>Sign in</h2>
          <button className="link" onClick={onClose}><Icon n="close" /></button>
        </div>
        <p className="muted" style={{ margin: "6px 0 14px" }}>
          {reason || "Sign in to continue."} We only use your email to keep listings trustworthy.
        {/* FoodSeva — community food sharing */}
        </p>
        {!sent ? (
          <>
            <label>Email address
              <input type="email" value={email} autoFocus onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </label>
            <button className="primary" style={{ marginTop: 14 }} disabled={busy || !/^\S+@\S+\.\S+$/.test(email)} onClick={send}>
              {busy ? "Sending…" : "Email me a code"}
            </button>
          </>
        ) : (
          <>
            <label>Code sent to {email}
              <input inputMode="numeric" value={code} autoFocus onChange={(e) => setCode(e.target.value)} placeholder="Enter the code from the email" />
            </label>
            <button className="primary" style={{ marginTop: 14 }} disabled={busy || code.trim().length < 6} onClick={verify}>
              {busy ? "Checking…" : "Verify and continue"}
            </button>
            <button className="link" onClick={() => { setSent(false); setCode(""); }}>Use a different email</button>
          </>
        )}
        {err && <p className="err" style={{ marginTop: 10 }}>{err}</p>}
      </div>
    </div>
  );
}
