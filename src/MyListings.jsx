import { useEffect, useState } from "react";
import { Icon, Diet } from "./icons.jsx";
import { act, currentUserId, isRemote, loadMyPosts } from "./api.js";
import { ago, timeLeft, isLive } from "./store.js";
import { t } from "./i18n.js";
import { Status } from "./Card.jsx";

export default function MyListings({ onClose, onRefreshMain }) {
  const [items, setItems] = useState(null);
  const [err, setErr] = useState("");
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    setErr("");
    try {
      setItems(await loadMyPosts());
    } catch (e) {
      setErr(e.message || t("loadErr"));
    }
  };

  useEffect(() => { load(); }, []);

  const doAct = async (id, action) => {
    setBusyId(id + action);
    try {
      await act(id, action);
      await load();
      onRefreshMain?.();
    } catch {
      setErr(t("actErr"));
    }
    setBusyId(null);
  };

  const share = async (p) => {
    const url = `${location.origin}?id=${p.id}`;
    if (navigator.share) {
      await navigator.share({ title: p.title, text: p.desc, url });
    } else {
      await navigator.clipboard.writeText(url);
    }
  };

  return (
    <div className="overlay full">
      <div className="flow">
        <div className="flow-top">
          <button className="link" onClick={onClose}><Icon n="back" />{t("back")}</button>
          <b>{t("myListingsTitle")}</b>
          <span />
        </div>
        <div className="step">
          {err && <p className="err">{err}</p>}
          {items === null && !err && <p className="muted">{t("loading")}</p>}
          {items?.length === 0 && <p className="muted">{t("noMyListings")}</p>}
          {items?.map((p) => {
            const live = isLive(p);
            const busy = (a) => busyId === p.id + a;
            return (
              <div className="review" key={p.id}>
                <div className="row1">
                  <b>{p.title}</b>
                  <Status p={p} />
                </div>
                <div className="row2">
                  <Diet diet={p.diet} />
                  <span className="muted">{p.servings} {t("servings")}</span>
                </div>
                <div className="row3">
                  <span><Icon n="clock" size={13} />{live ? timeLeft(p.expiresAt) : "Expired"}</span>
                  <span className="muted">{ago(p.createdAt)}</span>
                  <span>↑ {p.pickups} {t("pickup_one")}</span>
                </div>
                {p.address && <span className="muted">{p.address}</span>}
                {live && (
                  <div className="actions" style={{ gridTemplateColumns: "repeat(3,1fr)", marginTop: 8 }}>
                    <button disabled={busy("low")} onClick={() => doAct(p.id, "low")}>{t("limited")}</button>
                    <button disabled={busy("available")} onClick={() => doAct(p.id, "available")}>{t("available")}</button>
                    <button className="warn" disabled={busy("gone")} onClick={() => doAct(p.id, "gone")}>{t("close")}</button>
                  </div>
                )}
                <button
                  className="link"
                  style={{ marginTop: 4, fontSize: ".82rem" }}
                  onClick={() => share(p)}
                >
                  <Icon n="nav" size={14} />{t("shareBtn")}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
