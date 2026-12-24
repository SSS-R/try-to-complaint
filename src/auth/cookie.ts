// "__Host-" makes the browser refuse the cookie unless it is Secure and for this host only. That needs https, so not on a dev PC.
export const LIVE = process.env.NODE_ENV === "production";
export const COOKIE = LIVE ? "__Host-session" : "ttc-session";
