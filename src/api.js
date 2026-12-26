// Data access. Uses Supabase (plain fetch) when configured, otherwise local demo storage.
import * as local from "./store.js";
import { getUser, token, DEBUG } from "./auth.js";
import { SEARCH_RADIUS } from "./config.js";

const URL_ = import.meta.env.VITE_SUPABASE_URL;
const KEY  = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isRemote = Boolean(URL_ && KEY) && !DEBUG;

const BASE_COLS =
  "id,title,description,servings,diet,lat,lng,address,photo_url,contact_name," +
  "cooked_at,expires_at,status,confirms,last_confirmed_at,pickups,reports,poster_id,created_at";

async function call(path, init = {}) {
  const jwt = DEBUG ? null : await token(); // debug sessions use fake tokens, skip them
  const res = await fetch(`${URL_}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: KEY,
      // New-style publishable keys (sb_publishable_...) are not JWTs, so only send
      // Authorization when there is a signed-in user's token.
      ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}),
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
  if (!res.ok) {
    const j = await res.json().catch(() => ({}));
    throw new Error(j.message || `Request failed (${res.status})`);
  }
  return res.status === 204 ? null : res.json().catch(() => null);
}

const ms = (t) => (t ? new Date(t).getTime() : 0);

function fromRow(r) {
  const last = ms(r.last_confirmed_at);
  const recent = last > Date.now() - 3600000;
  return {
    id: r.id,
    title: r.title,
    desc: r.description || "",
    servings: r.servings,
    diet: r.diet,
    lat: r.lat,
    lng: r.lng,
    address: r.address || "",
    photo: r.photo_url || "",
    contactName: r.contact_name,
    contact: r.contact || "", // empty for signed-out visitors
    cookedAt: ms(r.cooked_at),
    expiresAt: ms(r.expires_at),
    status: r.status,
    confirms: last ? (recent ? Array(Math.max(1, r.confirms)).fill(last) : [last]) : [],
    reports: r.reports,
    pickups: r.pickups,
    posterId: r.poster_id,
    createdAt: ms(r.created_at),
  };
}

export const currentUserId = () => (isRemote ? getUser()?.id : local.getMe()?.id);

export async function loadMyPosts() {
  if (!isRemote) {
    const me = local.getMe();
    return local.getPosts().filter((p) => p.posterId === me?.id);
  }
  const q = `posts?select=${BASE_COLS},contact&poster_id=eq.${getUser().id}&order=created_at.desc&limit=100`;
  return (await call(q)).map(fromRow);
}

export async function loadPosts(loc) {
  if (!isRemote) return local.getPosts();
  const cols = getUser() ? `${BASE_COLS},contact` : BASE_COLS;
  const d = SEARCH_RADIUS;
  const q =
    `posts?select=${cols}&expires_at=gt.${new Date().toISOString()}&status=neq.gone&reports=lt.3` +
    `&lat=gte.${loc.lat - d}&lat=lte.${loc.lat + d}&lng=gte.${loc.lng - d}&lng=lte.${loc.lng + d}` +
    `&order=created_at.desc&limit=200`;
  return (await call(q)).map(fromRow);
}

async function uploadPhoto(dataUrl) {
  if (!dataUrl) return "";
  const blob = await (await fetch(dataUrl)).blob();
  const path = `${getUser().id}/${crypto.randomUUID()}.jpg`;
  const res = await fetch(`${URL_}/storage/v1/object/photos/${path}`, {
    method: "POST",
    headers: { apikey: KEY, Authorization: `Bearer ${await token()}`, "Content-Type": "image/jpeg" },
    body: blob,
  });
  if (!res.ok) throw new Error("Photo upload failed");
  return `${URL_}/storage/v1/object/public/photos/${path}`;
}

export async function createPost(data) {
  if (!isRemote) {
    const me = local.getMe() || {};
    return local.addPost({ ...data, posterId: me.id });
  }
  const photo_url = await uploadPhoto(data.photo);
  await call("posts", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      title: data.title,
      description: data.desc,
      servings: data.servings,
      diet: data.diet,
      lat: data.lat,
      lng: data.lng,
      address: data.address,
      photo_url,
      contact_name: data.contactName,
      contact: data.contact,
      cooked_at: new Date(data.cookedAt).toISOString(),
      expires_at: new Date(data.expiresAt).toISOString(),
    }),
  });
}

// action: confirm | pickup | report | gone | low | available
export async function act(id, action) {
  if (!isRemote) return local.act(id, action);
  if (["low", "available"].includes(action)) {
    await call(`posts?id=eq.${id}`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ status: action }),
    });
    return;
  }
  await call("rpc/vote", { method: "POST", body: JSON.stringify({ post_id: id, action }) });
  local.markVoted(id, action);
}

// ---- Moderation (admins only; the database enforces this) ----
export async function isAdmin() {
  if (!isRemote || !getUser()) return false;
  try {
    return (await call("rpc/is_admin", { method: "POST", body: "{}" })) === true;
  } catch {
    return false;
  }
}

export async function loadReported() {
  const since = new Date(Date.now() - 7 * 86400000).toISOString();
  const q =
    `posts?select=${BASE_COLS},contact&reports=gte.1&created_at=gte.${since}` +
    `&order=reports.desc,created_at.desc&limit=100`;
  return (await call(q)).map(fromRow);
}

export const adminReview = (id, decision) =>
  call("rpc/admin_review", { method: "POST", body: JSON.stringify({ post_id: id, decision }) });
