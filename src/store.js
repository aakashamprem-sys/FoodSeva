// Local data layer (localStorage). Replace these functions with Supabase calls later.
import {
  ACTIVE_THRESHOLD, CONFIRM_WINDOW_MS, LS_ME, LS_POSTS, LS_VOTES,
  MAX_SERVINGS, REPORT_THRESHOLD, TRUST_THRESHOLD,
} from "./config.js";

const KEY   = LS_POSTS;
const VOTES = LS_VOTES;
const ME    = LS_ME;

export const uid = () => Math.random().toString(36).slice(2, 10);

export function haversine(a, b) {
  const R = 6371;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

export const fmtDist = (km) =>
  km < 1 ? `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m` : `${km.toFixed(1)} km`;

export function timeLeft(ts) {
  const m = Math.round((ts - Date.now()) / 60000);
  if (m <= 0) return "Expired";
  if (m < 60) return `${m} min left`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m left`;
}

export function ago(ts) {
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  return `${Math.round(m / 60)} h ago`;
}

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export const getMe = () => read(ME, null);
export const saveMe = (me) => localStorage.setItem(ME, JSON.stringify(me));

export function getPosts() {
  return read(KEY, []);
}
function savePosts(p) {
  localStorage.setItem(KEY, JSON.stringify(p));
}

export function seedNear(loc) {
  if (getPosts().length) return;
  const now = Date.now();
  const mk = (title, desc, servings, diet, dLat, dLng, address, mins, pickups, status, posterId) => ({
    id: uid(),
    demo: true,
    title,
    desc,
    servings,
    diet,
    lat: loc.lat + dLat,
    lng: loc.lng + dLng,
    address,
    cookedAt: now - 40 * 60000,
    expiresAt: now + mins * 60000,
    contactName: "Demo poster",
    contact: "",
    photo: "",
    status,
    confirms: [now - 8 * 60000, now - 3 * 60000],
    reports: 0,
    pickups,
    posterId,
    createdAt: now - 30 * 60000,
  });
  savePosts([
    mk("Dal, rice & sabzi", "Home-cooked, packed in boxes. Bring a container if you can.", 8, "veg", 0.004, 0.003, "Near the main market gate", 150, 5, "available", "p1"),
    mk("Wedding leftovers: biryani", "Sealed trays from tonight's function. Pick up from the back gate.", 25, "nonveg", -0.009, 0.006, "Community hall, side entrance", 90, 1, "low", "p2"),
    mk("Fresh chapati & paneer", "Restaurant surplus at closing time, still warm.", 12, "veg", 0.012, -0.008, "Café on 2nd Road", 60, 0, "available", "p3"),
  ]);
}

export function addPost(data) {
  const me = getMe();
  const post = {
    ...data,
    id: uid(),
    status: "available",
    confirms: [Date.now()],
    reports: 0,
    pickups: 0,
    posterId: me?.id,
    createdAt: Date.now(),
  };
  savePosts([post, ...getPosts()]);
  return post;
}

function update(id, fn) {
  const all = getPosts().map((p) => (p.id === id ? fn({ ...p }) : p));
  savePosts(all);
  return all;
}

const votedKey = (id, action) => `${id}:${action}`;
export const hasVoted = (id, action) => read(VOTES, []).includes(votedKey(id, action));
export function markVoted(id, action) {
  localStorage.setItem(VOTES, JSON.stringify([...read(VOTES, []), votedKey(id, action)]));
}

// action: confirm | gone | pickup | report | low | available
export function act(id, action) {
  if (["confirm", "gone", "pickup", "report"].includes(action)) {
    if (hasVoted(id, action)) return getPosts();
    markVoted(id, action);
  }
  return update(id, (p) => {
    if (action === "confirm") p.confirms = [...p.confirms, Date.now()];
    if (action === "gone") p.status = "gone";
    if (action === "pickup") p.pickups += 1;
    if (action === "report") p.reports += 1;
    if (action === "low") p.status = "low";
    if (action === "available") p.status = "available";
    return p;
  });
}

export function posterBadge(posts, posterId) {
  const n = posts.filter((p) => p.posterId === posterId).reduce((s, p) => s + p.pickups, 0);
  if (n >= TRUST_THRESHOLD)  return { label: "Trusted giver", cls: "trusted", n };
  if (n >= ACTIVE_THRESHOLD) return { label: "Active giver",  cls: "active",  n };
  return { label: "New giver", cls: "new", n };
}

export const isLive = (p) =>
  p.expiresAt > Date.now() && p.status !== "gone" && p.reports < REPORT_THRESHOLD;

export function recentConfirms(p) {
  const recent = p.confirms.filter((t) => t > Date.now() - CONFIRM_WINDOW_MS);
  return { count: recent.length, last: p.confirms[p.confirms.length - 1] };
}
