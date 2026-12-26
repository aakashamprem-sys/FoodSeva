import { useEffect, useMemo, useRef, useState } from "react";
import MapView from "./MapView.jsx";
import Welcome from "./Welcome.jsx";
import Card from "./Card.jsx";
import Detail from "./Detail.jsx";
import PostFlow from "./PostFlow.jsx";
import { Icon } from "./icons.jsx";
import { haversine, isLive, seedNear } from "./store.js";
import SignIn from "./SignIn.jsx";
import Legal from "./Legal.jsx";
import Admin from "./Admin.jsx";
import { act, isAdmin, isRemote, loadPosts } from "./api.js";
import { DEBUG, getUser, onAuth, signOut } from "./auth.js";
import MyListings from "./MyListings.jsx";
import { getLang, onLang, setLang, LANGS, t } from "./i18n.js";

export default function App() {
  const [user, setUser] = useState(getUser());
  const [lang, setLangState] = useState(getLang());
  const switchLang = (l) => { setLang(l); setLangState(l); };
  const [signin, setSignin] = useState(null);
  const [legal, setLegal] = useState(null);
  const [admin, setAdmin] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [myOpen, setMyOpen] = useState(false);
  useEffect(() => onAuth((s) => setUser(s?.user || null)), []);
  useEffect(() => onLang((l) => setLangState(l)), []);
  useEffect(() => {
    let alive = true;
    isAdmin().then((v) => alive && setAdmin(v));
    return () => { alive = false; };
  }, [user]);
  // Remote mode needs an account for posting, voting and phone numbers.
  const needLogin = (reason, then) => {
    if (!isRemote || user) return then();
    setSignin({ reason, then });
  };
  const [loc, setLoc] = useState(null);
  const [posts, setPosts] = useState([]);
  const [view, setView] = useState("list");
  const [diet, setDiet] = useState("all");
  const [selected, setSelected] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [posting, setPosting] = useState(false);
  const [toast, setToast] = useState("");
  const [now, setNow] = useState(0);

  const [loading, setLoading] = useState(false);

  const refresh = async (l = loc) => {
    if (!l) return;
    setLoading(true);
    try {
      setPosts(await loadPosts(l));
    } catch {
      say("Could not load listings. Check your connection.");
    } finally {
      setLoading(false);
    }
  };
  const say = (m) => {
    setToast(m);
    setTimeout(() => setToast(""), 2400);
  };

  // Pull-to-refresh on the list
  const listRef = useRef(null);
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    let startY = 0, pulling = false;
    const onTouchStart = (e) => { startY = e.touches[0].clientY; pulling = el.scrollTop === 0; };
    const onTouchEnd = async (e) => {
      if (!pulling) return;
      const dy = e.changedTouches[0].clientY - startY;
      if (dy > 60) { say("Refreshing…"); await refresh(); }
      pulling = false;
    };
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => { el.removeEventListener("touchstart", onTouchStart); el.removeEventListener("touchend", onTouchEnd); };
  }, [loc]);
  const locRef = useRef(null);
  useEffect(() => { locRef.current = loc; }, [loc]);

  useEffect(() => {
    const t = setInterval(() => {
      setNow((n) => n + 1);
      if (isRemote && locRef.current) refresh(locRef.current);
    }, 30000);
    return () => clearInterval(t);
  }, []); // runs once — loc is read from the ref

  const visible = useMemo(() => {
    if (!loc) return [];
    return posts
      .filter(isLive)
      .filter((p) => diet === "all" || p.diet === diet)
      .map((p) => ({ ...p, dist: haversine(loc, p) }))
      .sort((a, b) => a.dist - b.dist);
  }, [posts, loc, diet, now]);

  if (!loc) {
    return (
      <Welcome
        onLoc={(l) => {
          if (!isRemote) seedNear(l);
          setLoc(l);
          refresh(l);
        }}
      />
    );
  }

  const sel = visible.find((p) => p.id === selected);
  const open = (id) => { setSelected(id); setDetailOpen(true); };
  const close = () => { setDetailOpen(false); };
  const onAct = (a, msg) =>
    needLogin(t("signInToAct"), () => doAct(a, msg));
  const doAct = async (a, msg) => {
    try {
      await act(sel.id, a);
      await refresh();
      if (msg) say(msg);
    } catch {
      say(t("actErr"));
    }
    if (a === "gone") { setSelected(null); setDetailOpen(false); }
  };

  return (
    <div className="app">
      {DEBUG && (
        <div className="debug-bar">
          DEBUG MODE — OTP codes appear in the browser console (F12). No emails are sent.
        </div>
      )}
      <header className="top">
        <div className="brandrow">
          <div className="brand">{t("brand")}</div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <select className="lang-sel" value={lang} onChange={(e) => switchLang(e.target.value)}>
              {Object.entries(LANGS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            {isRemote && user && (
              <button className="link" style={{ fontSize: ".82rem" }} onClick={() => setMyOpen(true)}>{t("myListings")}</button>
            )}
            {isRemote && (user
              ? <button className="link" onClick={() => { signOut(); refresh(); }}>{t("signOut")}</button>
              : <button className="link" onClick={() => setSignin({ reason: t("signInToPostOrAct"), then: () => refresh() })}>{t("signIn")}</button>)}
          </div>
        </div>
        <div className="chips">
          {[["all", t("all")], ["veg", t("veg")], ["nonveg", t("nonveg")]].map(([k, l]) => (
            <button key={k} className={`chip ${diet === k ? "on" : ""}`} onClick={() => setDiet(k)}>{l}</button>
          ))}
        </div>
      </header>

      <main className="main">
        <div className="summary">
          <span>
            {loading
              ? t("loading")
              : visible.length
              ? <><b>{visible.length}</b> {visible.length === 1 ? t("listings_one") : t("listings_other")}</>
              : t("noListings")}
          </span>
          <div className="seg">
            <button className={view === "list" ? "on" : ""} onClick={() => setView("list")}>{t("list")}</button>
            <button className={view === "map" ? "on" : ""} onClick={() => setView("map")}>{t("map")}</button>
          </div>
        </div>

        {view === "list" ? (
          <div className="list" ref={listRef}>
            {loading && posts.length === 0 && (
              <div className="empty"><p className="muted">{t("loadingList")}</p></div>
            )}
            {!loading && visible.length === 0 && (
              <div className="empty">
                <p>{t("noNearby")}</p>
                <p>{t("noNearbyHint")}</p>
              </div>
            )}
            {visible.map((p) => <Card key={p.id} p={p} onOpen={() => open(p.id)} />)}
            <div className="foot tiny">
              <button className="link" onClick={() => setLegal("safety")}>{t("safety")}</button>
              <button className="link" onClick={() => setLegal("terms")}>{t("terms")}</button>
              <button className="link" onClick={() => setLegal("privacy")}>{t("privacyTab")}</button>
              {admin && <button className="link" onClick={() => setAdminOpen(true)}>{t("reviewReports")}</button>}
            </div>
          </div>
        ) : (
          <div className="mapwrap">
            <MapView center={loc} posts={visible} selectedId={selected} onSelect={(id) => { setSelected(id); setDetailOpen(true); }} />
            {sel && (
              <div className="mapcard">
                <button
                  className="mapcard-close"
                  onClick={() => { setSelected(null); setDetailOpen(false); }}
                  aria-label="Dismiss"
                >×</button>
                <Card p={sel} onOpen={() => { setSelected(sel.id); setDetailOpen(true); }} />
              </div>
            )}
            <div className="map-foot tiny">
              <button className="link" onClick={() => setLegal("safety")}>{t("safety")}</button>
              <button className="link" onClick={() => setLegal("terms")}>{t("terms")}</button>
              <button className="link" onClick={() => setLegal("privacy")}>{t("privacyTab")}</button>
              {admin && <button className="link" onClick={() => setAdminOpen(true)}>{t("reviewReports")}</button>}
            </div>
          </div>
        )}
      </main>

      <button className="fab" onClick={() => needLogin(t("signInToPost"), () => setPosting(true))}><Icon n="plus" /> {t("postBtn")}</button>

      {sel && detailOpen && (
        <Detail
          p={sel}
          allPosts={posts}
          onClose={close}
          onAct={onAct}
          signedIn={!isRemote || !!user}
          onSignIn={() => setSignin({ reason: t("signInToCall"), then: () => refresh() })}
        />
      )}
      {signin && (
        <SignIn
          reason={signin.reason}
          onClose={() => setSignin(null)}
          onDone={() => { const cb = signin.then; setSignin(null); refresh().then(() => cb?.()); }}
        />
      )}
      {posting && (
        <PostFlow
          loc={loc}
          onClose={() => setPosting(false)}
          onDone={() => { setPosting(false); refresh(); setView("list"); say(t("liveNow")); }}
        />
      )}
      {myOpen && (
        <MyListings onClose={() => setMyOpen(false)} onRefreshMain={refresh} />
      )}
      {legal && <Legal start={legal} onClose={() => setLegal(null)} />}
      {adminOpen && <Admin onClose={() => { setAdminOpen(false); refresh(); }} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
