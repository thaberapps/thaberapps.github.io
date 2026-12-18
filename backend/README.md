# thaberapps-comments backend

Cloudflare Worker plus a D1 database that serves the guest comments API for the site at
https://thaberapps.github.io (front end: `catalog-comments-v1.js` at the repo root).

Recovered from the deployed copy on 2026-12-18, after the source files were lost with the
agent that built it. `worker.js` is the code that is actually running in production.

## Files

- `worker.js` — the Worker exactly as deployed. It is a wrangler/esbuild build output, not the
  original source tree: it carries bundler helpers (`__defProp`, `__name`) and ends with a
  `//# sourceMappingURL=worker.js.map` comment. The map was not uploaded with the script, so the
  original pre-bundle modules cannot be recovered. The code itself is complete and readable.
- `schema.sql` — D1 schema (table and indexes) dumped from the live database.

## Live resources

| What | Value |
| --- | --- |
| Worker | `thaberapps-comments` |
| Account | oh033729@gmail.com, account id `d0397b788c89f4943283b9ce41f9be79` |
| URL | https://thaberapps-comments.omar-hossam.workers.dev |
| D1 database | `thaberapps-comments`, id `947b0a98-1648-4135-8a36-74ef5e530e4b` |
| compatibility_date | `2025-12-01` |
| usage model | `standard` |

## Bindings and secrets

Names only; no values are stored in this repo.

| Name | Type | Notes |
| --- | --- | --- |
| `DB` | D1 database binding | points at `thaberapps-comments` |
| `MOD_TOKEN` | secret text | required by every `/api/mod/*` route; without it those routes answer 503 `moderation_not_configured`. Set with `npx wrangler secret put MOD_TOKEN`. |
| `RATE_LIMITER` | rate limiting binding | `namespace_id` 1001, `simple: { limit: 6, period: 60 }`. Optional: if the binding is missing the Worker silently falls back to its in-memory limiter. |

There are no other environment variables. `ORIGIN` is a constant in the code
(`https://thaberapps.github.io`) and controls the CORS allowlist.

## Redeploy

`wrangler.toml`:

```toml
name = "thaberapps-comments"
main = "backend/worker.js"
compatibility_date = "2025-12-01"

[[d1_databases]]
binding = "DB"
database_name = "thaberapps-comments"
database_id = "947b0a98-1648-4135-8a36-74ef5e530e4b"

[[ratelimits]]
name = "RATE_LIMITER"
namespace_id = "1001"
simple = { limit = 6, period = 60 }
```

Then:

```bash
npx wrangler secret put MOD_TOKEN          # once; paste the moderation key
npx wrangler deploy
npx wrangler d1 execute thaberapps-comments --remote --file=backend/schema.sql   # only on a fresh database
```

The D1 database already exists and already has this schema, so the schema file is for recovery
or a rebuild, not part of a normal deploy.

## Routes

| Method | Path | Result |
| --- | --- | --- |
| GET | `/`, `/api` | 200 `{ok:true, service:"thaberapps-comments", version:1}` |
| GET | `/moderate` | 200, Arabic moderation page (no-store, `X-Frame-Options: DENY`) |
| GET | `/api/comments?page=<path>&limit=<1-100>` | 200 `{page, count, comments[]}` of approved comments, oldest first. 400 `bad_page` when `page` is missing/invalid. 429 `rate_limited` (120 reads per IP per minute). |
| POST | `/api/comments` | 201 `{ok:true, status:"pending", id}`. Errors: 400 `bad_json`, 400 `bad_page`, 400 `empty_body`, 413 `too_long`, 429 `rate_limited`. |
| GET | `/api/mod/comments?status=pending\|approved\|deleted&limit=<1-200>` | 200, requires `Authorization: Bearer <MOD_TOKEN>`. 400 `bad_status`. |
| GET | `/api/mod/stats` | 200 `{counts:[{status,n}]}`, requires the token. |
| POST | `/api/mod/comments/<id>/approve\|delete\|restore` | 200 `{ok, id, status, changed}`, requires the token. |
| any | anything else | 404 `not_found` |
| OPTIONS | any | 204 with CORS headers |

All `/api/mod/*` routes answer 401 `unauthorized` for a wrong or missing token and 503
`moderation_not_configured` when `MOD_TOKEN` is not set.

## Behaviour worth knowing

- `page` is normalised: full URLs are reduced to their path, query and hash dropped, duplicate
  slashes collapsed, capped at 300 characters. The site sends `/thaber.html`, `/zakerti.html`,
  `/notes.html` and `/app.html/<id>`.
- Comments are stored `pending` and only shown once approved. Delete is a soft delete
  (`status='deleted'`); restore puts it back to `pending` and clears `approved_at`.
- Incoming text is stripped of HTML tags and control characters, whitespace is collapsed, body is
  capped at 2000 characters and nickname at 40. A body longer than 8000 characters is rejected with
  413; a body between 2000 and 8000 characters is accepted and silently truncated to 2000. The
  site's own form blocks anything over 2000, so this only matters for direct API calls.
- Rate limiting is per IP (`CF-Connecting-IP`): 5 posts, 120 reads and 20 moderation calls per
  60 seconds in memory, plus the `RATE_LIMITER` edge binding on POST.
- CORS only echoes `Access-Control-Allow-Origin` for `https://thaberapps.github.io`; other origins
  get no allow-origin header. The moderation page is same-origin and unaffected.
- The moderation token is compared in constant time and is kept in the browser's `localStorage`
  by the `/moderate` page.

## Verified against production on 2026-12-18

| Check | Result |
| --- | --- |
| `GET /` and `GET /api` | 200 `{"ok":true,"service":"thaberapps-comments","version":1}` |
| `GET /api/comments?page=/` | 200 `{"page":"/","count":0,"comments":[]}` |
| `GET /api/comments` without page | 400 `{"error":"bad_page"}` |
| `POST /api/comments` with invalid JSON | 400 `{"error":"bad_json"}` |
| `POST /api/comments` with a 9000-character body | 413 `{"error":"too_long","max":2000}` |
| `GET /api/mod/stats` without a token | 401 `{"error":"unauthorized"}` (so `MOD_TOKEN` is set) |
| `GET /nope` | 404 `{"error":"not_found"}` |
| `OPTIONS /api/comments` | 204 |
| `GET /moderate` | 200, HTML title "إدارة التعليقات" |
| CORS from `https://thaberapps.github.io` | allow-origin echoed; not echoed for other origins |
| Worker settings | bindings `DB` (d1), `MOD_TOKEN` (secret_text), `RATE_LIMITER` (ratelimit 6/60) all present |
