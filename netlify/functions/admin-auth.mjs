import crypto from "node:crypto";

const COOKIE = "cps_admin_session";
const TTL_SECONDS = 8 * 60 * 60;

function b64url(input) {
  return Buffer.from(input).toString("base64url");
}
function sign(value, secret) {
  return crypto.createHmac("sha256", secret).update(value).digest("base64url");
}
function safeEqual(a, b) {
  const aa = Buffer.from(a || "");
  const bb = Buffer.from(b || "");
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}
function cookieValue(header, name) {
  const part = (header || "").split(";").map(v => v.trim()).find(v => v.startsWith(name + "="));
  return part ? decodeURIComponent(part.slice(name.length + 1)) : "";
}
function makeCookie(value, maxAge) {
  return `${COOKIE}=${encodeURIComponent(value)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`;
}
function validSession(event, secret) {
  const token = cookieValue(event.headers.cookie || event.headers.Cookie, COOKIE);
  const [payload, signature] = token.split(".");
  if (!payload || !signature || !safeEqual(signature, sign(payload, secret))) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return data.exp > Math.floor(Date.now() / 1000) && data.role === "admin";
  } catch { return false; }
}
function response(statusCode, body, headers = {}) {
  return { statusCode, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers }, body: JSON.stringify(body) };
}

export default async (event) => {
  const secret = process.env.SESSION_SECRET;
  const password = process.env.ADMIN_PASSWORD;
  if (!secret || !password) return response(500, { error: "Admin authentication is not configured. Set ADMIN_PASSWORD and SESSION_SECRET in Netlify environment variables." });

  const action = event.queryStringParameters?.action;
  if (action === "session" && event.httpMethod === "GET") {
    return response(200, { authenticated: validSession(event, secret) });
  }
  if (action === "logout" && event.httpMethod === "POST") {
    return response(200, { ok: true }, { "Set-Cookie": makeCookie("", 0) });
  }
  if (action === "login" && event.httpMethod === "POST") {
    let submitted = "";
    try { submitted = JSON.parse(event.body || "{}").password || ""; } catch {}
    if (!safeEqual(submitted, password)) return response(401, { ok: false, error: "Incorrect password." });
    const payload = b64url(JSON.stringify({ role: "admin", exp: Math.floor(Date.now() / 1000) + TTL_SECONDS }));
    const token = `${payload}.${sign(payload, secret)}`;
    return response(200, { ok: true }, { "Set-Cookie": makeCookie(token, TTL_SECONDS) });
  }
  return response(405, { error: "Method not allowed." }, { Allow: "GET, POST" });
};
