// =====================================================================
//  SERVER UJI: meniru GoTrue (Supabase Auth) + proxy /rest/v1 → PostgREST
//  Dipakai hanya untuk pengujian lokal (sandbox tidak bisa menjangkau
//  *.supabase.co). Aplikasi memakai supabase-js asli tanpa perubahan.
// =====================================================================
import http from "node:http";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { URL } from "node:url";

const SECRET = "supersecretjwtkeythatisatleast32charslong!!";
const PGRST = "http://127.0.0.1:3999";
const PSQL = ["-h", "/tmp", "-p", "5433", "-U", "postgres", "-d", "lsi_v2", "-t", "-A", "-q", "-c"];

const b64 = (b) => Buffer.from(b).toString("base64url");
function sign(payload) {
  const h = b64(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const p = b64(JSON.stringify(payload));
  const s = crypto.createHmac("sha256", SECRET).update(`${h}.${p}`).digest("base64url");
  return `${h}.${p}.${s}`;
}
function verify(token) {
  const [h, p, s] = String(token || "").split(".");
  if (!h || !p || !s) return null;
  const exp = crypto.createHmac("sha256", SECRET).update(`${h}.${p}`).digest("base64url");
  if (exp !== s) return null;
  try { return JSON.parse(Buffer.from(p, "base64url").toString()); } catch { return null; }
}
const sql = (q) => execFileSync("psql", [...PSQL, q], { encoding: "utf8" }).trim();

function route(pathname) {
  return pathname.replace(/^\/auth\/v1/, "").replace(/^\/rest\/v1/, "");
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://127.0.0.1:54321");
  const cors = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, prefer, accept-profile, content-profile, x-supabase-api-version",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
    "Access-Control-Expose-Headers": "content-range",
  };
  if (req.method === "OPTIONS") { res.writeHead(204, cors); return res.end(); }

  // ---------- AUTH (GoTrue tiruan) ----------
  if (u.pathname.startsWith("/auth/v1")) {
    const p = route(u.pathname);

    if (p === "/health") { res.writeHead(200, { ...cors, "Content-Type": "application/json" }); return res.end('{"name":"mock-goTrue"}'); }

    if (p === "/token" && req.method === "POST") {
      let body = ""; for await (const c of req) body += c;
      const { email = "", password = "" } = JSON.parse(body || "{}");
      const ok = sql(`select id from auth.users where lower(email)=lower('${email.replace(/'/g, "''")}')
                        and encrypted_password = crypt('${password.replace(/'/g, "''")}', encrypted_password)`);
      if (!ok) {
        res.writeHead(400, { ...cors, "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: "invalid_grant", error_description: "Invalid login credentials", msg: "Invalid login credentials" }));
      }
      const userId = ok.split("\n")[0].trim();
      const now = Math.floor(Date.now() / 1000);
      const access = sign({
        sub: userId, email, role: "authenticated", aud: "authenticated",
        iat: now, exp: now + 3600, session_id: crypto.randomUUID(),
      });
      const refresh = crypto.randomUUID();
      const user = { id: userId, aud: "authenticated", role: "authenticated", email, email_confirmed_at: new Date().toISOString(), app_metadata: {}, user_metadata: {} };
      res.writeHead(200, { ...cors, "Content-Type": "application/json" });
      return res.end(JSON.stringify({ access_token: access, token_type: "bearer", expires_in: 3600, expires_at: now + 3600, refresh_token: refresh, user }));
    }

    if (p === "/user") {
      const claims = verify((req.headers.authorization || "").replace("Bearer ", ""));
      if (!claims) { res.writeHead(401, { ...cors, "Content-Type": "application/json" }); return res.end('{"message":"invalid claim"}'); }
      res.writeHead(200, { ...cors, "Content-Type": "application/json" });
      return res.end(JSON.stringify({ id: claims.sub, aud: "authenticated", role: "authenticated", email: claims.email, app_metadata: {}, user_metadata: {} }));
    }

    if (p === "/logout") { res.writeHead(204, cors); return res.end(); }
    if (p === "/token" && req.method === "DELETE") { res.writeHead(204, cors); return res.end(); }

    res.writeHead(404, { ...cors, "Content-Type": "application/json" });
    return res.end('{"message":"mock endpoint belum ada"}');
  }

  // ---------- REST (proxy ke PostgREST) ----------
  if (u.pathname.startsWith("/rest/v1")) {
    const target = PGRST + route(u.pathname) + (u.search || "");
    const headers = { ...req.headers };
    delete headers.host;
    const chunks = []; for await (const c of req) chunks.push(c);
    const up = await fetch(target, { method: req.method, headers, body: chunks.length ? Buffer.concat(chunks) : undefined });
    const text = await up.text();
    res.writeHead(up.status, { ...cors, "Content-Type": up.headers.get("content-type") || "application/json", "content-range": up.headers.get("content-range") || "" });
    return res.end(text);
  }

  res.writeHead(404, { ...cors, "Content-Type": "application/json" });
  res.end('{"message":"not found"}');
});

server.listen(54321, "0.0.0.0", () => console.log("mock supabase (auth+rest) di :54321 → PostgREST :3999"));
