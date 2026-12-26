// Minimal Supabase Auth over fetch (email one-time code). Session kept in localStorage.
import * as local from "./store.js";
import { APP_NAME, LS_SESSION } from "./config.js";

const URL_ = import.meta.env.VITE_SUPABASE_URL;
const KEY  = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const DEBUG = import.meta.env.VITE_DEBUG === "true";

const DEBUG_CODES = {};
const SESSION = LS_SESSION;

let session = null;
try {
  session = JSON.parse(localStorage.getItem(SESSION));
} catch {
  session = null;
}
const listeners = new Set();

function setSession(s) {
  session = s;
  if (s) localStorage.setItem(SESSION, JSON.stringify(s));
  else localStorage.removeItem(SESSION);
  listeners.forEach((fn) => fn(s));
}

export const onAuth = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
export const getSession = () => session;
export const getUser = () => session?.user || null;

async function auth(path, body) {
  const res = await fetch(`${URL_}/auth/v1/${path}`, {
    method: "POST",
    headers: { apikey: KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.msg || json.error_description || "Sign-in failed");
  return json;
}

// Step 1: email a 6-digit code.
export async function sendCode(email) {
  if (DEBUG) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    DEBUG_CODES[email.toLowerCase()] = code;
    // In debug mode the code never leaves the browser.
    console.groupCollapsed(`%c[${APP_NAME} DEBUG] OTP for ${email}`, "color:#1f5f4f;font-weight:bold");
    console.log("Code:", code);
    console.log("Paste this into the sign-in form.");
    console.groupEnd();
    return; // skip the real Supabase request
  }
  return auth("otp", { email, create_user: true });
}

// Step 2: verify the code and store the session.
export async function verifyCode(email, token) {
  if (DEBUG) {
    const stored = DEBUG_CODES[email.toLowerCase()];
    if (!stored || stored !== token.trim()) throw new Error("Incorrect code. Check the browser console.");
    delete DEBUG_CODES[email.toLowerCase()];
    // Create a fake local session so the rest of the app works offline.
    const fakeUser = { id: "debug-" + email.toLowerCase().replace(/\W/g, ""), email };
    local.saveMe({ id: fakeUser.id, name: email, phone: "" });
    setSession({
      access_token: "debug-token",
      refresh_token: "debug-refresh",
      expires_at: Date.now() + 3600 * 1000,
      user: fakeUser,
    });
    return;
  }
  const s = await auth("verify", { type: "email", email, token });
  setSession({
    access_token: s.access_token,
    refresh_token: s.refresh_token,
    expires_at: Date.now() + (s.expires_in || 3600) * 1000,
    user: s.user,
  });
}

export function signOut() {
  setSession(null);
}

async function refresh() {
  if (DEBUG) {
    // Extend the fake session without hitting the network.
    setSession({ ...session, expires_at: Date.now() + 3600 * 1000 });
    return;
  }
  const s = await auth("token?grant_type=refresh_token", { refresh_token: session.refresh_token });
  setSession({
    access_token: s.access_token,
    refresh_token: s.refresh_token,
    expires_at: Date.now() + (s.expires_in || 3600) * 1000,
    user: s.user,
  });
}

// Returns a valid access token, refreshing shortly before expiry. Null if signed out.
export async function token() {
  if (!session) return null;
  if (session.expires_at - Date.now() < 60000) {
    try {
      await refresh();
    } catch {
      setSession(null);
      return null;
    }
  }
  return session.access_token;
}
