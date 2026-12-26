// Central config — all values come from .env variables.
// Change behaviour by editing .env, not source files.

export const APP_NAME        = import.meta.env.VITE_APP_NAME        || "FoodSeva";
export const APP_TAGLINE     = import.meta.env.VITE_APP_TAGLINE     || "Surplus food, shared nearby.";
export const APP_DESCRIPTION = import.meta.env.VITE_APP_DESCRIPTION || "Find and share surplus cooked food near you.";
export const SUPPORT_EMAIL   = import.meta.env.VITE_SUPPORT_EMAIL   || "support@foodseva.in";

// Map / location
export const DEFAULT_LOC = {
  lat: Number(import.meta.env.VITE_DEFAULT_LAT || 28.6139),
  lng: Number(import.meta.env.VITE_DEFAULT_LNG || 77.209),
};
export const SEARCH_RADIUS   = Number(import.meta.env.VITE_SEARCH_RADIUS   || 0.5);

// Business rules
export const MAX_HOURS        = Number(import.meta.env.VITE_MAX_HOURS        || 12);
export const MAX_SERVINGS     = Number(import.meta.env.VITE_MAX_SERVINGS     || 500);
export const REPORT_THRESHOLD = Number(import.meta.env.VITE_REPORT_THRESHOLD || 3);
export const TRUST_THRESHOLD  = Number(import.meta.env.VITE_TRUST_THRESHOLD  || 3);
export const ACTIVE_THRESHOLD = Number(import.meta.env.VITE_ACTIVE_THRESHOLD || 1);
export const CONFIRM_WINDOW_MS = Number(import.meta.env.VITE_CONFIRM_WINDOW_MIN || 60) * 60000;

// localStorage key prefix — change APP_NAME in .env to isolate storage between apps
const NS = APP_NAME.toLowerCase().replace(/\s+/g, "");
export const LS_POSTS   = `${NS}.posts.v1`;
export const LS_VOTES   = `${NS}.votes.v1`;
export const LS_ME      = `${NS}.me.v1`;
export const LS_SESSION = `${NS}.session.v1`;
export const LS_LANG    = `${NS}.lang.v1`;
