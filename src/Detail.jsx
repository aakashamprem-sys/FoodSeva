import { Icon, Diet } from "./icons.jsx";
import { Status } from "./Card.jsx";
import { ago, fmtDist, hasVoted, posterBadge, recentConfirms, timeLeft } from "./store.js";
import { currentUserId } from "./api.js";

export default function Detail({ p, allPosts, onClose, onAct, signedIn = true, onSignIn }) {
  const badge = posterBadge(allPosts, p.posterId);
  const c = recentConfirms(p);
  const dir = `https://www.openstreetmap.org/directions?to=${p.lat}%2C${p.lng}`;
  const done = (a) => hasVoted(p.id, a);
  const mine = p.posterId && p.posterId === currentUserId();
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="d-head">
          <h2>{p.title}</h2>
          <Status p={p} />
        </div>
        <div className="tags">
          <Diet diet={p.diet} label />
          <span>{p.servings} servings</span>
          <span>{fmtDist(p.dist)} away</span>
        </div>
        {p.photo && <img className="photo" src={p.photo} alt="" />}
        {p.desc && <p className="desc">{p.desc}</p>}
        <div className="facts">
          <div><span>Pickup location</span><b>{p.address || "See map"}</b></div>
          <div><span>Prepared</span><b>{ago(p.cookedAt)}</b></div>
          <div>
            <span>Collect before</span>
            <b>
              {new Date(p.expiresAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} (
              {timeLeft(p.expiresAt)})
            </b>
          </div>
        </div>
        <div className="trust">
          <span className={`badge ${badge.cls}`}><Icon n="shield" size={14} />{badge.label}</span>
          <span className="muted">{badge.n} confirmed pickup{badge.n === 1 ? "" : "s"}</span>
        </div>
        <div className="live">
          <Icon n="check" />
          {c.count > 0 ? (
            <span>
              Confirmed by {c.count} {c.count === 1 ? "person" : "people"} in the last hour, most
              recently {ago(c.last)}.
            </span>
          ) : (
            <span>Not confirmed recently. Call ahead if you can.</span>
          )}
        </div>
        {p.contact ? (
          <a className="contact" href={`tel:${p.contact}`}>
            <Icon n="phone" />Call {p.contactName || "poster"} · {p.contact}
          </a>
        ) : !signedIn ? (
          <button className="contact" onClick={onSignIn}>
            <Icon n="phone" />Sign in to see the contact number
          </button>
        ) : null}
        <a className="primary" href={dir} target="_blank" rel="noreferrer">
          <Icon n="nav" />Get directions
        </a>

        <div className="help">Update this listing</div>
        <div className="actions">
          <button disabled={done("confirm")} onClick={() => onAct("confirm", "Confirmation recorded.")}>Still available</button>
          <button disabled={done("pickup")} onClick={() => onAct("pickup", "Pickup recorded.")}>I collected it</button>
          <button disabled={done("gone")} className="warn" onClick={() => onAct("gone", "Marked as finished.")}>No longer there</button>
        </div>
        <div className="safety">
          <span>Check that food looks and smells fresh before eating. Prefer public, well-lit pickup spots.</span>
          <button className="link" disabled={done("report")} onClick={() => onAct("report", "Report submitted.")}>
            <Icon n="flag" size={14} />{done("report") ? "Reported" : "Report listing"}
          </button>
        </div>
        {mine && (
          <div className="owner">
            <b>Your listing</b>
            <div className="actions">
              <button onClick={() => onAct("low", "Marked as limited.")}>Limited</button>
              <button onClick={() => onAct("available", "Marked as available.")}>Available</button>
              <button className="warn" onClick={() => onAct("gone", "Listing closed.")}>Close</button>
            </div>
          </div>
        )}
        <button className="close" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
