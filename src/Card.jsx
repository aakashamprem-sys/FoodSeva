import { Icon, Diet } from "./icons.jsx";
import { ago, fmtDist, recentConfirms, timeLeft } from "./store.js";

export function Status({ p }) {
  return p.status === "low"
    ? <span className="status low">Limited</span>
    : <span className="status ok">Available</span>;
}

export default function Card({ p, onOpen }) {
  const c = recentConfirms(p);
  return (
    <button className="card" onClick={onOpen}>
      <div className="thumb">{p.photo ? <img src={p.photo} alt="" /> : <Diet diet={p.diet} />}</div>
      <div className="info">
        <div className="row1"><b>{p.title}</b><span className="dist">{fmtDist(p.dist)}</span></div>
        <div className="row2">
          <Status p={p} />
          <span className="muted">{p.servings} servings</span>
          <Diet diet={p.diet} />
        </div>
        <div className="row3">
          <span><Icon n="clock" size={14} />{timeLeft(p.expiresAt)}</span>
          {c.count > 0 && <span><Icon n="check" size={14} />Confirmed {ago(c.last)}</span>}
        </div>
      </div>
    </button>
  );
}
