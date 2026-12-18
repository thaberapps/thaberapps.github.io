var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// worker.js
var ORIGIN = "https://thaberapps.github.io";
var PAGE_MAX = 300;
var NICK_MAX = 40;
var BODY_MAX = 2e3;
var WIN = 6e4;
var POST_LIMIT = 5;
var READ_LIMIT = 120;
var MOD_LIMIT = 20;
var hits = /* @__PURE__ */ new Map();
function limited(key, limit) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < WIN);
  if (arr.length >= limit) {
    hits.set(key, arr);
    return true;
  }
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 4e3) {
    for (const [k, v] of hits) {
      if (!v.length || now - v[v.length - 1] > WIN) hits.delete(k);
    }
  }
  return false;
}
__name(limited, "limited");
async function edgeLimit(env, key) {
  try {
    if (!env || !env.RATE_LIMITER || typeof env.RATE_LIMITER.limit !== "function") return false;
    const r = await env.RATE_LIMITER.limit({ key });
    return !r.success;
  } catch (e) {
    return false;
  }
}
__name(edgeLimit, "edgeLimit");
var CORS_BASE = {
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400",
  Vary: "Origin"
};
function cors(origin) {
  const h = Object.assign({}, CORS_BASE);
  if (origin === ORIGIN) h["Access-Control-Allow-Origin"] = ORIGIN;
  return h;
}
__name(cors, "cors");
function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: Object.assign(
      { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
      cors(origin)
    )
  });
}
__name(json, "json");
function clean(s, max) {
  let t = String(s == null ? "" : s);
  t = t.replace(/<[^>]*>/g, " ");
  t = t.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  t = t.replace(/\r\n?/g, "\n");
  t = t.replace(/[ \t]+/g, " ");
  t = t.replace(/\n{3,}/g, "\n\n").trim();
  return t.length > max ? t.slice(0, max).trim() : t;
}
__name(clean, "clean");
function normPage(input) {
  let p = String(input == null ? "" : input).trim();
  if (!p) return null;
  if (/^https?:\/\//i.test(p)) {
    try {
      p = new URL(p).pathname;
    } catch (e) {
      return null;
    }
  }
  p = p.split("#")[0].split("?")[0];
  if (!p.startsWith("/")) p = "/" + p;
  p = p.replace(/\/{2,}/g, "/");
  if (p.length > PAGE_MAX) return null;
  return p;
}
__name(normPage, "normPage");
function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || !a.length || !b.length) return false;
  const ea = new TextEncoder().encode(a), eb = new TextEncoder().encode(b);
  if (ea.length !== eb.length) return false;
  let d = 0;
  for (let i = 0; i < ea.length; i++) d |= ea[i] ^ eb[i];
  return d === 0;
}
__name(safeEqual, "safeEqual");
var MOD_PAGE = `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0639\u0644\u064A\u0642\u0627\u062A</title>
<style>
:root{color-scheme:light dark}
body{font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;margin:0;background:#f6f7f9;color:#111}
@media (prefers-color-scheme:dark){body{background:#111;color:#eee} .card{background:#1b1b1f!important;border-color:#2a2a30!important}}
header{background:#f48120;color:#fff;padding:14px 18px;font-weight:700}
main{max-width:820px;margin:0 auto;padding:16px}
.card{background:#fff;border:1px solid #e3e5e9;border-radius:12px;padding:14px;margin:12px 0}
.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
input,button,textarea{font:inherit;padding:9px 11px;border-radius:9px;border:1px solid #c9ccd2}
input{flex:1;min-width:200px}
button{cursor:pointer;background:#fff}
button.p{background:#116329;color:#fff;border-color:#116329}
button.d{background:#b42318;color:#fff;border-color:#b42318}
.tabs button{border-radius:999px}
.tabs button.on{background:#111;color:#fff;border-color:#111}
.c{white-space:pre-wrap;word-break:break-word;line-height:1.5;margin:6px 0}
.meta{font-size:12px;opacity:.65}
.nick{font-weight:700}
#msg{font-size:13px;opacity:.8;min-height:18px}
</style></head><body>
<header>\u0625\u062F\u0627\u0631\u0629 \u062A\u0639\u0644\u064A\u0642\u0627\u062A thaberapps</header>
<main>
<div class="card">
  <div class="row"><input id="tok" type="password" placeholder="\u0645\u0641\u062A\u0627\u062D \u0627\u0644\u0625\u062F\u0627\u0631\u0629" autocomplete="current-password"><button id="save">\u062D\u0641\u0638 \u0627\u0644\u0645\u0641\u062A\u0627\u062D</button><button id="forget">\u0646\u0633\u064A\u0627\u0646</button></div>
  <div id="msg"></div>
</div>
<div class="card tabs row">
  <button data-s="pending" class="on">\u0642\u064A\u062F \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629</button>
  <button data-s="approved">\u0645\u0646\u0634\u0648\u0631\u0629</button>
  <button data-s="deleted">\u0645\u062D\u0630\u0648\u0641\u0629</button>
  <button id="reload" style="margin-inline-start:auto">\u062A\u062D\u062F\u064A\u062B</button>
</div>
<div id="list"></div>
</main>
<script>
var KEY="thaberapps_mod_token", status="pending", list=document.getElementById("list"), msg=document.getElementById("msg");
function tok(){return localStorage.getItem(KEY)||""}
function say(t){msg.textContent=t||""}
document.getElementById("tok").value=tok();
document.getElementById("save").onclick=function(){var v=document.getElementById("tok").value.trim();localStorage.setItem(KEY,v);say(v?"\u062A\u0645 \u0627\u0644\u062D\u0641\u0638":"\u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0641\u0627\u0636\u064A");load()};
document.getElementById("forget").onclick=function(){localStorage.removeItem(KEY);document.getElementById("tok").value="";say("\u062A\u0645 \u0627\u0644\u0645\u0633\u062D");list.innerHTML=""};
document.getElementById("reload").onclick=load;
Array.prototype.forEach.call(document.querySelectorAll("[data-s]"),function(b){b.onclick=function(){
  status=b.getAttribute("data-s");
  Array.prototype.forEach.call(document.querySelectorAll("[data-s]"),function(x){x.classList.toggle("on",x===b)});
  load();
}});
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function act(id,what){
  fetch("/api/mod/comments/"+id+"/"+what,{method:"POST",headers:{"Authorization":"Bearer "+tok()}})
    .then(function(r){return r.json().then(function(j){return {ok:r.ok,j:j}})})
    .then(function(o){if(!o.ok){say(o.j.error||"\u062E\u0637\u0623");return}say("\u062A\u0645");load()})
    .catch(function(){say("\u0641\u0634\u0644 \u0627\u0644\u0627\u062A\u0635\u0627\u0644")});
}
function load(){
  if(!tok()){say("\u0627\u0643\u062A\u0628 \u0645\u0641\u062A\u0627\u062D \u0627\u0644\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0623\u0648\u0644");return}
  say("\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u062D\u0645\u064A\u0644...");
  fetch("/api/mod/comments?status="+status+"&limit=100",{headers:{"Authorization":"Bearer "+tok()}})
    .then(function(r){return r.json().then(function(j){return {ok:r.ok,j:j}})})
    .then(function(o){
      if(!o.ok){say(o.j.error==="unauthorized"?"\u0627\u0644\u0645\u0641\u062A\u0627\u062D \u063A\u0644\u0637":"\u062E\u0637\u0623: "+(o.j.error||""));list.innerHTML="";return}
      say(o.j.count+" \u062A\u0639\u0644\u064A\u0642");
      list.innerHTML="";
      (o.j.comments||[]).forEach(function(c){
        var d=el("div","card");
        var head=el("div","meta", "#"+c.id+" \xB7 "+(c.created_at||"")+" \xB7 "+c.page);
        var nick=el("div","nick", c.nickname||"\u0628\u062F\u0648\u0646 \u0627\u0633\u0645");
        var body=el("div","c", c.body);
        var row=el("div","row");
        if(status!=="approved"){var b1=el("button","p","\u0645\u0648\u0627\u0641\u0642\u0629");b1.onclick=function(){act(c.id,"approve")};row.appendChild(b1)}
        if(status!=="deleted"){var b2=el("button","d","\u062D\u0630\u0641");b2.onclick=function(){act(c.id,"delete")};row.appendChild(b2)}
        if(status==="deleted"){var b3=el("button","","\u0625\u0631\u062C\u0627\u0639 \u0644\u0644\u0645\u0631\u0627\u062C\u0639\u0629");b3.onclick=function(){act(c.id,"restore")};row.appendChild(b3)}
        d.appendChild(head);d.appendChild(nick);d.appendChild(body);d.appendChild(row);
        list.appendChild(d);
      });
      if(!(o.j.comments||[]).length) list.appendChild(el("div","card","\u0645\u0641\u064A\u0634 \u062A\u0639\u0644\u064A\u0642\u0627\u062A \u0647\u0646\u0627"));
    })
    .catch(function(){say("\u0641\u0634\u0644 \u0627\u0644\u0627\u062A\u0635\u0627\u0644")});
}
if(tok())load();
<\/script>
</body></html>`;
var worker_default = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const origin = request.headers.get("Origin") || "";
    const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
    if (path === "/" || path === "/api") {
      return json({ ok: true, service: "thaberapps-comments", version: 1 }, 200, origin);
    }
    if (path === "/moderate") {
      return new Response(MOD_PAGE, {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer" }
      });
    }
    if (path === "/api/comments" && request.method === "GET") {
      if (limited("r:" + ip, READ_LIMIT)) return json({ error: "rate_limited" }, 429, origin);
      const page = normPage(url.searchParams.get("page"));
      if (!page) return json({ error: "bad_page" }, 400, origin);
      let limit = parseInt(url.searchParams.get("limit") || "50", 10);
      if (!Number.isFinite(limit) || limit < 1) limit = 50;
      if (limit > 100) limit = 100;
      const rs = await env.DB.prepare(
        "SELECT id, nickname, body, created_at FROM comments WHERE page = ? AND status = 'approved' ORDER BY id DESC LIMIT ?"
      ).bind(page, limit).all();
      const comments = (rs.results || []).reverse().map((r) => ({
        id: r.id,
        nickname: r.nickname || null,
        body: r.body,
        created_at: r.created_at
      }));
      return json({ page, count: comments.length, comments }, 200, origin);
    }
    if (path === "/api/comments" && request.method === "POST") {
      if (await edgeLimit(env, "p:" + ip) || limited("p:" + ip, POST_LIMIT)) return json({ error: "rate_limited", retry_after_seconds: 60 }, 429, origin);
      let data;
      try {
        data = await request.json();
      } catch (e) {
        return json({ error: "bad_json" }, 400, origin);
      }
      if (!data || typeof data !== "object") return json({ error: "bad_json" }, 400, origin);
      if (typeof data.body === "string" && data.body.length > 8e3) return json({ error: "too_long", max: BODY_MAX }, 413, origin);
      const page = normPage(data.page);
      const body = clean(data.body, BODY_MAX);
      const nickname = clean(data.nickname, NICK_MAX) || null;
      if (!page) return json({ error: "bad_page" }, 400, origin);
      if (!body) return json({ error: "empty_body" }, 400, origin);
      const rs = await env.DB.prepare(
        "INSERT INTO comments (page, nickname, body, status, created_at) VALUES (?, ?, ?, 'pending', datetime('now'))"
      ).bind(page, nickname, body).run();
      const id = rs.meta && rs.meta.last_row_id ? rs.meta.last_row_id : null;
      return json({ ok: true, status: "pending", id }, 201, origin);
    }
    if (path.startsWith("/api/mod/")) {
      if (limited("m:" + ip, MOD_LIMIT)) return json({ error: "rate_limited" }, 429, origin);
      if (!env.MOD_TOKEN) return json({ error: "moderation_not_configured" }, 503, origin);
      const auth = request.headers.get("Authorization") || "";
      const token = auth.replace(/^Bearer\s+/i, "").trim();
      if (!safeEqual(token, env.MOD_TOKEN)) return json({ error: "unauthorized" }, 401, origin);
      if (path === "/api/mod/comments" && request.method === "GET") {
        const st = url.searchParams.get("status") || "pending";
        if (["pending", "approved", "deleted"].indexOf(st) === -1) return json({ error: "bad_status" }, 400, origin);
        let limit = parseInt(url.searchParams.get("limit") || "100", 10);
        if (!Number.isFinite(limit) || limit < 1) limit = 100;
        if (limit > 200) limit = 200;
        const rs = await env.DB.prepare(
          "SELECT id, page, nickname, body, status, created_at, approved_at FROM comments WHERE status = ? ORDER BY id DESC LIMIT ?"
        ).bind(st, limit).all();
        return json({ status: st, count: (rs.results || []).length, comments: rs.results || [] }, 200, origin);
      }
      if (path === "/api/mod/stats" && request.method === "GET") {
        const rs = await env.DB.prepare("SELECT status, COUNT(*) AS n FROM comments GROUP BY status").all();
        return json({ counts: rs.results || [] }, 200, origin);
      }
      const m = path.match(/^\/api\/mod\/comments\/(\d+)\/(approve|delete|restore)$/);
      if (m && request.method === "POST") {
        const id = parseInt(m[1], 10);
        const what = m[2];
        let sql, binds;
        if (what === "approve") {
          sql = "UPDATE comments SET status = 'approved', approved_at = datetime('now') WHERE id = ?";
          binds = [id];
        } else if (what === "delete") {
          sql = "UPDATE comments SET status = 'deleted' WHERE id = ?";
          binds = [id];
        } else {
          sql = "UPDATE comments SET status = 'pending', approved_at = NULL WHERE id = ?";
          binds = [id];
        }
        const rs = await env.DB.prepare(sql).bind(...binds).run();
        return json({ ok: true, id, status: what === "approve" ? "approved" : what === "delete" ? "deleted" : "pending", changed: rs.meta ? rs.meta.changes : null }, 200, origin);
      }
      return json({ error: "not_found" }, 404, origin);
    }
    return json({ error: "not_found" }, 404, origin);
  }
};
export {
  worker_default as default
};
//# sourceMappingURL=worker.js.map
