// Greybreak R006.0a: private feedback, opt-in play statistics, owner view and read-only agent summary.
// One ES module for Cloudflare Pages advanced mode, no dependencies. _routes.json sends only /api/* here.
// It never writes to a log: no console call exists in this file, and errors leave as short codes only.
// Bindings and variables: see README.md. Fields and responses: see API-DOC.md.

const DAY = 86400000, IP_DAYS = 7, ID_DAYS = 30, OPEN_MS = 30 * 60000, MIN_CELL = 5;
const FREE = { requests: 100000, reads: 5000000, writes: 100000 }; // Cloudflare's daily free allowance, shared by the whole account
const PUBLIC_SHARE = 0.5, OWNER_SHARE = 0.8, MAX_DB_BYTES = 400e6;  // players stop at half of it, the owner at 80%; the free database size is 500 MB
const PLATFORMS = ['windows', 'macos', 'linux', 'other', 'unknown'], ACTUAL = [...PLATFORMS, 'skipped'], DESIRED = ['windows', 'macos', 'linux', 'web_only', 'unknown', 'skipped'];
const PRICES = ['free_only', '2.99', '4.99', '9.99', '14.99_plus', 'undecided'], PAID = ['2.99', '4.99', '9.99', '14.99_plus'];
const HARD = ['too_easy', 'just_right', 'too_hard'], RATES = ['overall', 'visuals', 'audio', 'controls'], REASONS = ['normal_end', 'voluntary_exit', 'unknown_interrupt'];
const TOPICS = ['none', 'bug', 'crash', 'performance', 'controls', 'visuals', 'audio', 'difficulty', 'saves', 'translation', 'accessibility', 'idea', 'other'];
const MAPS = { coast: 'campaign', fog: 'campaign', rail: 'campaign', tide: 'campaign', snow: 'campaign', storm: 'campaign', dam: 'campaign', kiln: 'campaign', reed: 'campaign', cable: 'campaign', hold: 'defence', pit: 'defence', frost: 'defence', mere: 'defence', slip: 'defence', tiers: 'defence', span: 'defence', silo: 'defence', palm: 'defence', mill: 'defence', range: 'practice' };
const WAVES = ['wave_1', 'wave_2_4', 'wave_5_9', 'wave_10_plus'], STEPS = { coast: ['survey', 'silence', 'out'], fog: ['find', 'find2', 'out'], rail: ['find', 'last', 'out'], tide: ['light', 'out'], snow: ['convoy', 'in'], storm: ['light', 'dark', 'out'], dam: ['gallery', 'valves', 'out'], kiln: ['ledger', 'press', 'out'], reed: ['barge', 'lock', 'out'], cable: ['lower', 'summit', 'out'] };
const STAGES = new Set(['title', 'menu', 'range', 'range.done', ...Object.keys(STEPS).flatMap(m => [...STEPS[m], 'won'].map(s => m + '.' + s)), ...Object.keys(MAPS).filter(m => MAPS[m] === 'defence').flatMap(m => WAVES.map(w => m + '.' + w))]);
const DIAG = { browser: /^(chrome|edge|safari|firefox|opera|other|unknown)$/, os: /^((windows|macos|linux|other)(_\d{1,2})?|unknown)$/, resolution: /^(up_to_720p|up_to_1080p|up_to_1440p|above_1440p|unknown)$/, quality: /^(low|medium|high|unknown)$/, fps: /^(under_20|20_29|30_44|45_59|60_plus|unknown)$/, input: /^(keyboard_mouse|controller|unknown)$/ };
const DIAG_KEYS = Object.keys(DIAG);

const TEXT = {
  bad_request: ['The request was not understood.', '\u65e0\u6cd5\u8bc6\u522b\u8be5\u8bf7\u6c42\u3002'],
  invalid: ['Some of the answers could not be accepted. Please check them and try again.', '\u90e8\u5206\u5185\u5bb9\u65e0\u6cd5\u63a5\u53d7\uff0c\u8bf7\u68c0\u67e5\u540e\u91cd\u8bd5\u3002'],
  empty: ['Please answer at least one question or write something first.', '\u8bf7\u81f3\u5c11\u56de\u7b54\u4e00\u4e2a\u95ee\u9898\u6216\u586b\u5199\u4e00\u4e9b\u5185\u5bb9\u3002'],
  too_large: ['That is too long to send.', '\u5185\u5bb9\u8fc7\u957f\uff0c\u65e0\u6cd5\u53d1\u9001\u3002'],
  unauthorized: ['A valid access token is required.', '\u9700\u8981\u6709\u6548\u7684\u8bbf\u95ee\u4ee4\u724c\u3002'],
  forbidden: ['Requests from other sites are not accepted.', '\u4e0d\u63a5\u53d7\u6765\u81ea\u5176\u4ed6\u7f51\u7ad9\u7684\u8bf7\u6c42\u3002'],
  not_found: ['Nothing was found.', '\u672a\u627e\u5230\u76f8\u5173\u5185\u5bb9\u3002'],
  method: ['That method is not available here.', '\u6b64\u5904\u4e0d\u652f\u6301\u8be5\u8bf7\u6c42\u65b9\u5f0f\u3002'],
  too_many: ['Too many requests. Please wait a minute and try again.', '\u8bf7\u6c42\u8fc7\u4e8e\u9891\u7e41\uff0c\u8bf7\u7a0d\u7b49\u4e00\u5206\u949f\u518d\u8bd5\u3002'],
  check_failed: ['The visitor check did not pass. Please try it again.', '\u8bbf\u5ba2\u9a8c\u8bc1\u672a\u901a\u8fc7\uff0c\u8bf7\u91cd\u8bd5\u3002'],
  not_configured: ['This part of the service has not been set up.', '\u8be5\u90e8\u5206\u670d\u52a1\u5c1a\u672a\u914d\u7f6e\u3002'],
  degraded: ['Feedback and statistics are resting to stay inside the free daily limit. The game is not affected. Please try again after 00:00 UTC.', '\u4e3a\u4e0d\u8d85\u51fa\u6bcf\u65e5\u514d\u8d39\u989d\u5ea6\uff0c\u53cd\u9988\u4e0e\u7edf\u8ba1\u529f\u80fd\u6682\u65f6\u505c\u7528\uff0c\u6e38\u620f\u4e0d\u53d7\u5f71\u54cd\u3002\u8bf7\u5728 UTC \u65f6\u95f4 00:00 \u4e4b\u540e\u518d\u8bd5\u3002'],
  unavailable: ['The service is not available right now. The game is not affected. Please try again later.', '\u670d\u52a1\u6682\u65f6\u4e0d\u53ef\u7528\uff0c\u6e38\u620f\u4e0d\u53d7\u5f71\u54cd\uff0c\u8bf7\u7a0d\u540e\u518d\u8bd5\u3002'],
};
class Stop extends Error { constructor(status, code, field, retry) { super(code); this.status = status; this.code = code; this.field = field; this.retry = retry; } }
const bad = field => new Stop(422, 'invalid', field);

// --- answers ---------------------------------------------------------------------------------------------------
const HEAD = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex', 'content-security-policy': "default-src 'none'; frame-ancestors 'none'" };
const reply = (body, status, more) => new Response(JSON.stringify(body), { status: status || 200, headers: { ...HEAD, ...more } });
const refuse = e => { const [en, zh] = TEXT[e.code] || TEXT.unavailable; return reply({ ok: false, error: { code: e.code, ...(e.field ? { field: e.field } : {}), message: { en, zh } } }, e.status, { ...(e.status === 401 ? { 'www-authenticate': 'Bearer' } : {}), ...(e.retry ? { 'retry-after': String(e.retry) } : {}) }); };

// --- small helpers ---------------------------------------------------------------------------------------------
const utcDay = ms => new Date(ms).toISOString().slice(0, 10), dayMs = d => Date.parse(d + 'T00:00:00Z'), addDays = (d, n) => utcDay(dayMs(d) + n * DAY);
const isDay = s => /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(dayMs(s)) && utcDay(dayMs(s)) === s;
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const sha = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const hex = u => [...u].map(b => b.toString(16).padStart(2, '0')).join('');
const round = (v, n) => Math.round(v * 10 ** n) / 10 ** n, ratio = (a, b) => b > 0 ? round(a / b, 4) : null;
const only = (o, keys, where) => { if (!isObj(o)) throw bad(where); for (const k of Object.keys(o)) if (!keys.includes(k)) throw bad((where ? where + '.' : '') + k.slice(0, 40)); return o; };
const pick = (v, L, f) => { if (typeof v !== 'string' || !L.includes(v)) throw bad(f); return v; };
const flag = (v, f) => { if (v === undefined) return false; if (typeof v !== 'boolean') throw bad(f); return v; };
const whole = (v, lo, hi, f) => { if (!Number.isInteger(v) || v < lo || v > hi) throw bad(f); return v; };
const words = (v, max, f, line) => { // plain text: control and direction-changing characters out, length checked
  if (v === undefined || v === null || v === '') return null; if (typeof v !== 'string' || v.length > max * 2) throw bad(f);
  const s = v.replace(/\r\n?/g, '\n').replace(line ? /[\x00-\x1f\x7f-\x9f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g : /[\x00-\x09\x0b-\x1f\x7f-\x9f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, ' ').trim(); if ([...s].length > max) throw bad(f); return s || null;
};
const release = (v, f) => { if (typeof v !== 'string' || !/^R\d{3}(\.\d{1,2}[a-z]?)?$/.test(v)) throw bad(f || 'version'); return v; };
const diagOf = d => { if (d === undefined || d === null) return null; only(d, DIAG_KEYS, 'diagnostics'); return DIAG_KEYS.map(k => { const v = d[k] === undefined ? 'unknown' : d[k]; if (typeof v !== 'string' || !DIAG[k].test(v)) throw bad('diagnostics.' + k); return v; }); };
// A browser ID is YYYYMMDD-<32 hex digits>: the day it was made, then chance. The day lets the 30 days be enforced here, whatever the browser does.
const idShape = (v, f) => { if (typeof v !== 'string' || !/^\d{8}-[0-9a-f]{32}$/.test(v)) throw bad(f || 'browser_id'); return v; };
const idExpiry = (v, now) => { const d = v.slice(0, 4) + '-' + v.slice(4, 6) + '-' + v.slice(6, 8); if (!isDay(d)) return 0; const end = dayMs(d) + ID_DAYS * DAY; return end > now && dayMs(d) <= now + DAY ? Math.min(end, now + ID_DAYS * DAY) : 0; };

async function readJson(req, max) { // stops reading as soon as the limit is passed
  if (!/^application\/json\b/i.test(req.headers.get('content-type') || '')) throw new Stop(415, 'bad_request'); if (+(req.headers.get('content-length') || 0) > max) throw new Stop(413, 'too_large'); if (!req.body) throw new Stop(400, 'bad_request');
  const parts = [], r = req.body.getReader(); let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; n += value.byteLength; if (n > max) { try { await r.cancel(); } catch (e) { /* closed already */ } throw new Stop(413, 'too_large'); } parts.push(value); }
  const all = new Uint8Array(n); let at = 0; for (const p of parts) { all.set(p, at); at += p.byteLength; } let o; try { o = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(all)); } catch (e) { throw new Stop(400, 'bad_request'); } if (!isObj(o)) throw new Stop(400, 'bad_request'); return o;
}

// --- rate limit: counted in this instance's memory under a salted hash that changes with every instance, never stored ----
let salt = '', hits = new Map(), full = { day: '', kind: '' };
async function limit(req, kind, max, now, peek) {
  if (!salt) salt = hex(crypto.getRandomValues(new Uint8Array(16))); const k = kind + hex((await sha(salt + (req.headers.get('cf-connecting-ip') || ''))).slice(0, 12)); if (hits.size > 5000) hits = new Map();
  let h = hits.get(k); if (!h || h.end <= now) { h = { n: 0, end: now + 60000 }; hits.set(k, h); } if (h.n >= max) throw new Stop(429, 'too_many', '', Math.ceil((h.end - now) / 1000)); if (!peek) h.n++;
}

// --- access ----------------------------------------------------------------------------------------------------
async function access(req, env, name, now) { // closed when a secret is missing, short, or the same as the other one
  const own = env[name], other = env[name === 'ADMIN_TOKEN' ? 'AGENT_TOKEN' : 'ADMIN_TOKEN']; if (typeof own !== 'string' || own.length < 24 || own === other) throw new Stop(503, 'not_configured');
  await limit(req, 'auth', 20, now, true); const m = /^Bearer ([\x21-\x7e]{1,512})$/.exec(req.headers.get('authorization') || ''), [a, b] = await Promise.all([sha(m ? m[1] : ''), sha(own)]); let d = m ? 0 : 1; for (let i = 0; i < 32; i++) d |= a[i] ^ b[i]; // digests of equal length, compared without stopping early
  if (d) { await limit(req, 'auth', 20, now); throw new Stop(401, 'unauthorized'); }
}
function sameSite(req, url) { const o = req.headers.get('origin'), s = req.headers.get('sec-fetch-site'); if (o && o !== url.origin || s && s !== 'same-origin' && s !== 'none') throw new Stop(403, 'forbidden'); }

// --- database, with the daily allowance --------------------------------------------------------------------------
const db = env => { if (!env.DB || typeof env.DB.prepare !== 'function') throw new Stop(503, 'not_configured'); return env.DB; };
const sql = (env, s, ...a) => db(env).prepare(s).bind(...a);
const cap = (env, name, k, share) => { const n = Math.floor(+env[name]), top = FREE[k] * share; return Math.floor(Number.isFinite(n) && n >= 0 && env[name] !== '' && env[name] !== undefined ? Math.min(n, FREE[k] * OWNER_SHARE) : top); };
const metaSum = (R, k) => R.reduce((a, r) => a + (r && r.meta && Number.isFinite(r.meta[k]) ? r.meta[k] : 0), 0);
async function reserve(env, now, reads, writes, owner) { // books the cost before the work, in one statement, so parallel requests cannot slip past
  const day = utcDay(now), left = Math.ceil((dayMs(addDays(day, 1)) - now) / 1000), S = owner ? OWNER_SHARE : PUBLIC_SHARE, L = owner ? [FREE.requests * S, FREE.reads * S, FREE.writes * S] : [cap(env, 'DAILY_REQUEST_BUDGET', 'requests', S), cap(env, 'DAILY_READ_BUDGET', 'reads', S), cap(env, 'DAILY_WRITE_BUDGET', 'writes', S)];
  if (!owner && full.day === day) throw new Stop(503, 'degraded', '', left); if (L[0] < 1 || reads > L[1] || writes > L[2]) throw new Stop(503, 'degraded', '', left);
  const r = await sql(env, 'INSERT INTO usage_daily (day, requests, rows_read, rows_written) VALUES (?1, 1, ?2, ?3) ON CONFLICT (day) DO UPDATE SET requests = requests + 1, rows_read = rows_read + ?2, rows_written = rows_written + ?3 WHERE requests < ?4 AND rows_read + ?2 <= ?5 AND rows_written + ?3 <= ?6 RETURNING requests', day, reads, writes, ...L).all();
  if (r.results.length) return; await sql(env, 'UPDATE usage_daily SET degraded = 1 WHERE day = ?1 AND degraded = 0', day).run(); if (!owner) full = { day, kind: 'budget' }; throw new Stop(503, 'degraded', '', left);
}
async function settle(env, now, R, reads, writes, exact) { // corrects the booking when the real cost was higher, or, for the large reads of a summary, when it was lower
  const size = R.reduce((a, r) => Math.max(a, r && r.meta && r.meta.size_after || 0), 0); if (size > MAX_DB_BYTES) full = { day: utcDay(now), kind: 'size' }; const a = metaSum(R, 'rows_read') - reads, b = metaSum(R, 'rows_written') - writes; if (exact ? a || b > 0 : a > 0 || b > 0) await sql(env, 'UPDATE usage_daily SET rows_read = MAX(0, rows_read + ?2), rows_written = rows_written + ?3 WHERE day = ?1', utcDay(now), exact ? a : Math.max(0, a), Math.max(0, b)).run();
}
const ipOn = env => String(env.ENABLE_TROUBLESHOOTING_IP || '').toLowerCase() === 'true';
function purge(env, now, n) { // part of every request that touches the database, and of the owner's clean-up. IPs also go at once when the owner turns that option off
  return [sql(env, 'UPDATE feedback SET ip = NULL, ip_expires = NULL WHERE id IN (SELECT id FROM feedback WHERE ip_expires IS NOT NULL AND ip_expires <= ?1 LIMIT ?2)', ipOn(env) ? now : 9e15, n),
    sql(env, 'UPDATE feedback SET browser_id = NULL, browser_id_expires = NULL WHERE id IN (SELECT id FROM feedback WHERE browser_id_expires IS NOT NULL AND browser_id_expires <= ?1 LIMIT ?2)', now, n),
    sql(env, 'UPDATE sessions SET browser = NULL, session_id = NULL WHERE browser IN (SELECT id FROM browsers WHERE expires IS NOT NULL AND expires <= ?1 ORDER BY expires, id LIMIT ?2)', now, n),
    sql(env, 'UPDATE browsers SET browser_id = NULL, expires = NULL WHERE id IN (SELECT id FROM browsers WHERE expires IS NOT NULL AND expires <= ?1 ORDER BY expires, id LIMIT ?2)', now, n)];
}
async function work(env, now, reads, writes, S) { await reserve(env, now, reads, writes); const R = await db(env).batch([...purge(env, now, 25), ...S]); await settle(env, now, R, reads, writes); return R.slice(4); }
const changed = r => r && r.meta && r.meta.changes || 0;

// --- feedback --------------------------------------------------------------------------------------------------
const siteCheck = env => { const s = env.TURNSTILE_SECRET_KEY, k = env.TURNSTILE_SITE_KEY; return s ? k ? 'on' : 'broken' : 'off'; };
function config(env) { const c = siteCheck(env); return reply({ ok: true, feedback_open: !!env.DB && c !== 'broken', turnstile_site_key: c === 'on' ? String(env.TURNSTILE_SITE_KEY) : null, troubleshooting_ip_available: ipOn(env), retention_days: { ip: IP_DAYS, browser_id: ID_DAYS } }); }
async function human(env, token) {
  if (siteCheck(env) === 'off') return; if (siteCheck(env) === 'broken') throw new Stop(503, 'not_configured'); if (typeof token !== 'string' || !token || token.length > 2048) throw new Stop(403, 'check_failed'); let j;
  try { const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.fromEntries([['secret', env.TURNSTILE_SECRET_KEY], ['response', token]])), signal: AbortSignal.timeout(8000) }); j = await r.json(); } catch (e) { throw new Stop(503, 'unavailable'); } // the visitor's IP is not passed on
  if (!isObj(j) || j.success !== true || j.action && j.action !== 'feedback') throw new Stop(403, 'check_failed');
}
const receipt = v => { if (typeof v !== 'string' || !/^[0-9a-f]{32}$/.test(v)) throw bad('receipt'); return v; };
async function sendFeedback(req, env, now) {
  await limit(req, 'send', 6, now); db(env); const b = only(await readJson(req, 24576), ['schema', 'receipt', 'version', 'lang', 'nickname', 'ratings', 'difficulty', 'category', 'details', 'suggestions', 'actual_platform', 'desired_platform', 'price', 'consent', 'diagnostics', 'browser_id', 'turnstile_token', 'website'], ''); if (b.schema !== 1) throw bad('schema'); if (b.website !== undefined && b.website !== '') throw bad('website'); // a field people never see
  const code = receipt(b.receipt), ver = release(b.version), lang = pick(b.lang, ['en', 'zh'], 'lang'), nick = words(b.nickname, 40, 'nickname', true), r = b.ratings === undefined ? {} : only(b.ratings, RATES, 'ratings'), rate = RATES.map(k => r[k] === undefined || r[k] === null ? null : whole(r[k], 1, 5, 'ratings.' + k)), hard = b.difficulty === undefined || b.difficulty === null ? null : pick(b.difficulty, HARD, 'difficulty'), topic = b.category === undefined || b.category === null ? 'none' : pick(b.category, TOPICS, 'category'), det = words(b.details, 2000, 'details'), sug = words(b.suggestions, 2000, 'suggestions');
  const act = b.actual_platform === undefined ? 'skipped' : pick(b.actual_platform, ACTUAL, 'actual_platform'), want = b.desired_platform === undefined ? 'skipped' : pick(b.desired_platform, DESIRED, 'desired_platform'), price = b.price === undefined || b.price === null ? null : pick(b.price, PRICES, 'price');
  const c = b.consent === undefined ? {} : only(b.consent, ['diagnostics', 'ip', 'browser_id'], 'consent'), okD = flag(c.diagnostics, 'consent.diagnostics'), okI = flag(c.ip, 'consent.ip'), okB = flag(c.browser_id, 'consent.browser_id'), diag = okD && diagOf(b.diagnostics) || DIAG_KEYS.map(() => null); // without the tick, whatever was sent along is not even looked at
  if (((det || '') + (sug || '')).split(/https?:\/\//i).length > 6) throw bad('details'); if (!nick && !det && !sug && !hard && !price && topic === 'none' && want === 'skipped' && rate.every(v => v === null)) throw new Stop(422, 'empty');
  await human(env, b.turnstile_token);
  let id = null, idEnd = null; if (okB && b.browser_id !== undefined) { idEnd = idExpiry(idShape(b.browser_id), now); if (idEnd) id = b.browser_id; else idEnd = null; } const addr = okI && ipOn(env) ? (req.headers.get('cf-connecting-ip') || '').slice(0, 45) || null : null, h = hex(await sha('receipt:' + code)), S = [];
  if (id) S.push(sql(env, 'UPDATE feedback SET superseded_at = ?1 WHERE browser_id = ?2 AND superseded_at IS NULL AND NOT EXISTS (SELECT 1 FROM feedback WHERE receipt_hash = ?3)', now, id, h));
  S.push(sql(env, 'INSERT INTO feedback (receipt_hash, created_at, day, version, lang, nickname, rate_overall, rate_visuals, rate_audio, rate_controls, difficulty, category, details, suggestions, actual_platform, desired_platform, price, d_browser, d_os, d_resolution, d_quality, d_fps, d_input, browser_id, browser_id_expires, ip, ip_expires) VALUES (' + Array.from({ length: 27 }, (q, i) => '?' + (i + 1)).join(', ') + ') ON CONFLICT (receipt_hash) DO NOTHING', h, now, utcDay(now), ver, lang, nick, ...rate, hard, topic, det, sug, act, want, price, ...diag, id, idEnd, addr, addr ? now + IP_DAYS * DAY : null));
  const R = await work(env, now, 40, 14, S), fresh = changed(R[R.length - 1]) > 0; return reply({ ok: true, duplicate: !fresh, ...(fresh ? { stored: { diagnostics: okD && !!diag[0], browser_id: !!id, ip: !!addr } } : {}) }, fresh ? 201 : 200);
}
async function dropFeedback(req, env, now) { await limit(req, 'drop', 10, now); const b = only(await readJson(req, 1024), ['receipt'], ''), h = hex(await sha('receipt:' + receipt(b.receipt))), R = await work(env, now, 25, 9, [sql(env, 'DELETE FROM feedback WHERE receipt_hash = ?1', h)]); if (!changed(R[0])) throw new Stop(404, 'not_found'); return reply({ ok: true, deleted: true }); }
async function forgetFeedbackId(req, env, now) { await limit(req, 'drop', 10, now); const b = only(await readJson(req, 1024), ['browser_id'], ''); await work(env, now, 60, 12, [sql(env, 'UPDATE feedback SET browser_id = NULL, browser_id_expires = NULL WHERE browser_id = ?1', idShape(b.browser_id))]); return reply({ ok: true }); }

// --- play statistics -------------------------------------------------------------------------------------------
const sid = v => { if (typeof v !== 'string' || !/^[0-9a-f]{32}$/.test(v)) throw bad('session_id'); return v; };
async function telemetry(req, env, now) {
  await limit(req, 'play', 60, now); db(env); const b = await readJson(req, 4096); if (b.schema !== 1) throw bad('schema'); if (b.consent !== true) throw bad('consent'); const id = idShape(b.browser_id), s = sid(b.session_id), end = idExpiry(id, now), today = utcDay(now); if (!end) throw bad('browser_id'); const d = diagOf(b.diagnostics);
  if (b.event === 'start') {
    only(b, ['schema', 'consent', 'event', 'browser_id', 'session_id', 'version', 'platform', 'diagnostics'], ''); const ver = release(b.version), plat = pick(b.platform, PLATFORMS, 'platform'), D = d || DIAG_KEYS.map(() => null);
    const R = await work(env, now, 60, 16, [sql(env, 'INSERT INTO browsers (browser_id, expires, first_day, first_version, first_platform) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT (browser_id) DO NOTHING', id, end, today, ver, plat),
      sql(env, 'UPDATE browsers SET d1 = 1 WHERE browser_id = ?1 AND first_day = ?2 AND d1 = 0', id, addDays(today, -1)), sql(env, 'UPDATE browsers SET d7 = 1 WHERE browser_id = ?1 AND first_day = ?2 AND d7 = 0', id, addDays(today, -7)),
      sql(env, 'INSERT INTO sessions (session_id, browser, is_first, day, started_at, last_at, version, platform, d_browser, d_os, d_resolution, d_quality, d_fps, d_input) SELECT ?1, id, NOT EXISTS (SELECT 1 FROM sessions WHERE browser = browsers.id), ?3, ?4, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12 FROM browsers WHERE browser_id = ?2 ON CONFLICT (session_id) DO NOTHING', s, id, today, now, ver, plat, ...D)]);
    return reply({ ok: true, duplicate: !changed(R[3]) }, changed(R[3]) ? 201 : 200);
  }
  if (b.event !== 'update') throw bad('event'); only(b, ['schema', 'consent', 'event', 'browser_id', 'session_id', 'seq', 'stage', 'exit', 'maps', 'diagnostics'], '');
  const seq = whole(b.seq, 1, 100000, 'seq'), x = b.exit === undefined || b.exit === null ? null : pick(b.exit, REASONS, 'exit'); if (typeof b.stage !== 'string' || !STAGES.has(b.stage)) throw bad('stage'); if (!Array.isArray(b.maps) || b.maps.length > Object.keys(MAPS).length) throw bad('maps'); const M = b.maps.map(m => { only(m, ['map', 'starts', 'active_s'], 'maps'); return [pick(m.map, Object.keys(MAPS), 'maps.map'), whole(m.starts, 0, 1000, 'maps.starts'), whole(m.active_s, 0, 86400, 'maps.active_s')]; }); if (new Set(M.map(m => m[0])).size !== M.length) throw bad('maps');
  // Totals only ever grow and are cut to the time that has really passed, so repeats, late arrivals and made-up numbers do little harm
  const own = '(SELECT s.id FROM sessions s JOIN browsers b ON b.id = s.browser WHERE s.session_id = ?1 AND b.browser_id = ?2)', S = [sql(env, 'UPDATE sessions SET active_s = MAX(active_s, MIN(?3, (?4 - started_at) / 1000 + 5)), last_at = ?4, seq = ?5, exit_stage = ?6, exit_reason = ?7' + (d ? ', d_browser = ?8, d_os = ?9, d_resolution = ?10, d_quality = ?11, d_fps = ?12, d_input = ?13' : '') + ' WHERE id = ' + own + ' AND seq < ?5', s, id, M.reduce((a, m) => a + m[2], 0), now, seq, b.stage, x, ...(d || [])), sql(env, 'SELECT ' + own + ' AS id', s, id)];
  for (const [m, st, a] of M) S.push(sql(env, 'INSERT INTO plays (session, map, mode, starts, active_s) SELECT id, ?3, ?4, ?5, MIN(?6, (?7 - started_at) / 1000 + 5) FROM sessions WHERE id = ' + own + ' ON CONFLICT (session, map) DO UPDATE SET starts = MAX(starts, excluded.starts), active_s = MAX(active_s, excluded.active_s) WHERE excluded.starts > starts OR excluded.active_s > active_s', s, id, m, MAPS[m], st, a, now));
  if (M.some(m => m[1] || m[2])) S.push(sql(env, 'UPDATE browsers SET first_play_at = ?2 WHERE browser_id = ?1 AND first_play_at IS NULL', id, now)); const R = await work(env, now, 30 + 10 * M.length, 5 + 2 * M.length, S); if (!R[1].results.length || !R[1].results[0].id) throw new Stop(404, 'not_found'); return reply({ ok: true, duplicate: !changed(R[0]) });
}
async function forgetPlay(req, env, now) { // withdrawal: everything still tied to the ID goes
  await limit(req, 'drop', 10, now); const b = only(await readJson(req, 1024), ['browser_id'], ''), id = idShape(b.browser_id), mine = '(SELECT id FROM browsers WHERE browser_id = ?1)'; await work(env, now, 100, 30, [sql(env, 'DELETE FROM plays WHERE session IN (SELECT id FROM sessions WHERE browser = ' + mine + ')', id), sql(env, 'DELETE FROM sessions WHERE browser = ' + mine, id), sql(env, 'DELETE FROM browsers WHERE browser_id = ?1', id)]); return reply({ ok: true });
}

// --- filters shared by the owner view and the summary ------------------------------------------------------------
function filters(url, now, extra) {
  const q = url.searchParams, ok = ['from', 'to', 'version', 'actual_platform', 'desired_platform', ...(extra || [])]; for (const k of q.keys()) if (!ok.includes(k)) throw new Stop(400, 'bad_request', k.slice(0, 40)); const g = k => q.get(k) || '', to = g('to') || utcDay(now), from = g('from') || (isDay(to) ? addDays(to, -89) : ''); if (!isDay(to)) throw new Stop(400, 'bad_request', 'to'); if (!isDay(from) || from > to || dayMs(to) - dayMs(from) > 366 * DAY) throw new Stop(400, 'bad_request', 'from');
  const F = { from, to, version: null, actual_platform: null, desired_platform: null }, soft = (k, f) => { if (g(k)) { try { F[k] = f(g(k)); } catch (e) { throw new Stop(400, 'bad_request', k); } } }; soft('version', v => release(v)); soft('actual_platform', v => pick(v, ACTUAL)); soft('desired_platform', v => pick(v, DESIRED)); return F;
}
const where = (F, map) => { const A = [F.from, F.to]; let w = map.day + ' BETWEEN ?1 AND ?2'; for (const k of ['version', 'actual_platform', 'desired_platform']) if (F[k] && map[k]) { A.push(F[k]); w += ' AND ' + map[k] + ' = ?' + A.length; } return [w, A]; };

// --- desktop price question: groups under five answers are held back, and so is whatever would give them away -------------
const small = n => n < MIN_CELL;
function hideOne(S, v, keys) { const h = keys.filter(k => S[k]); if (h.length !== 1 || keys.length < 2) return false; const o = keys.filter(k => !S[k]).sort((a, b) => v[a] - v[b])[0]; S[o] = true; return true; } // a single gap in a known sum is no secret
function survey(rows, sample, filtered) {
  const P = DESIRED, v = {}, tot = {}, all = Object.fromEntries(PRICES.map(k => [k, 0])); for (const p of P) { v[p] = Object.fromEntries(PRICES.map(k => [k, 0])); tot[p] = 0; } for (const r of rows) { if (!r.price || !v[r.want]) continue; v[r.want][r.price] += r.n; tot[r.want] += r.n; all[r.price] += r.n; }
  const valid = PRICES.reduce((a, k) => a + all[k], 0), paid = PAID.reduce((a, k) => a + all[k], 0), H = Object.fromEntries(PRICES.map(k => [k, false])), gone = filtered && small(valid);
  if (filtered) { for (const k of PRICES) H[k] = gone || small(all[k]); if (!gone) { hideOne(H, all, PAID); hideOne(H, all, ['free_only', 'undecided']); } }
  const T = Object.fromEntries(P.map(p => [p, small(tot[p])])), C = Object.fromEntries(P.map(p => [p, Object.fromEntries(PRICES.map(k => [k, T[p] || H[k] || small(v[p][k])]))])), col = k => P.map(p => p); for (let go = true; go;) { go = hideOne(T, tot, P); for (const p of P) { if (T[p]) { for (const k of PRICES) C[p][k] = true; } else if (hideOne(C[p], v[p], PRICES)) go = true; } for (const k of PRICES) { const S = Object.fromEntries(P.map(p => [p, C[p][k]])); if (hideOne(S, Object.fromEntries(P.map(p => [p, v[p][k]])), col(k))) { for (const p of P) C[p][k] = S[p]; go = true; } } }
  const show = (S, o) => Object.fromEntries(PRICES.map(k => [k, S[k] ? null : o[k]])), hideW = filtered && (small(paid) || small(valid - paid)), hideU = hideW || H.undecided, frac = (h, a, b) => h ? { numerator: null, denominator: null, ratio: null, suppressed: true } : { numerator: a, denominator: b, ratio: ratio(a, b), suppressed: false };
  return { note: 'Survey only: not an order, not a price promise. The web version stays free.', basis: 'deduplicated_sample', sample_count: sample, valid_answers: gone ? null : valid, skipped_answers: gone ? null : sample - valid, price_tiers: show(H, all), suppressed: Object.values(H).some(Boolean),
    willing_to_pay: { ...frac(hideW, paid, valid), numerator_is: 'answers naming 2.99, 4.99, 9.99 or 14.99_plus', denominator_is: 'valid answers: every answer except skipped, undecided included' }, willing_to_pay_of_decided: { ...frac(hideU, paid, valid - all.undecided), numerator_is: 'the same', denominator_is: 'valid answers without undecided' },
    by_desired_platform: { minimum_cell_size: MIN_CELL, note: 'null means held back: under five answers, zero included, or a figure that would reveal one', rows: P.filter(p => !filtered || !filtered.desired_platform || p === filtered.desired_platform).map(p => ({ desired_platform: p, valid_answers: T[p] ? null : tot[p], price_tiers: show(C[p], v[p]), suppressed: T[p] || PRICES.some(k => C[p][k]) })) } };
}

// --- summary: counts only. No column that holds an IP, an ID, a nickname or free text is read here ----------------------
const sums = (L, f) => L.map((v, i) => 'COALESCE(SUM(' + f(v) + '), 0) AS ' + i).join();
const marks = (rows, n) => rows.reduce((o, r) => { for (const k of DIAG_KEYS) if (r[k] !== null) { o[k] = o[k] || {}; o[k][r[k]] = (o[k][r[k]] || 0) + r.n; } o.records += r.n; return o; }, { records: 0 });
async function summary(env, now, F) {
  const top = await sql(env, 'SELECT COALESCE((SELECT MAX(id) FROM feedback), 0) AS f, COALESCE((SELECT MAX(id) FROM browsers), 0) AS b, COALESCE((SELECT MAX(id) FROM sessions), 0) AS s').first(), guess = Math.min(200 + top.f * 8 + top.b * 3 + top.s * 40, FREE.reads * 0.25); await reserve(env, now, guess, 10, true); // the most it can cost; put right below
  const today = utcDay(now), [w, A] = where(F, { day: 'day', version: 'version', actual_platform: 'actual_platform', desired_platform: 'desired_platform' }), [ws, As] = where(F, { day: 's.day', version: 's.version', actual_platform: 's.platform' }), [wb, Ab] = where(F, { day: 'first_day', version: 'first_version', actual_platform: 'first_platform' });
  const cut = dayMs(F.to) + DAY, last = '(superseded_at IS NULL OR superseded_at >= ' + cut + ')', reason = "CASE WHEN s.exit_reason IS NOT NULL THEN s.exit_reason WHEN s.last_at >= " + (now - OPEN_MS) + " THEN 'in_progress' ELSE 'unknown_interrupt' END", c = [];
  const add = (group, name, cond) => { c.push([group, name, cond]); }; add('n', 'all', '1'); add('n', 'sample', last); add('n', 'with_id', 'browser_id IS NOT NULL'); for (const k of RATES) for (let i = 1; i <= 5; i++) add('r_' + k, i, 'rate_' + k + ' = ' + i + ' AND ' + last); for (const k of HARD) add('hard', k, "difficulty = '" + k + "' AND " + last); for (const k of TOPICS) add('topic', k, "category = '" + k + "'"); for (const k of ACTUAL) add('actual', k, "actual_platform = '" + k + "' AND " + last); for (const k of DESIRED) add('want', k, "desired_platform = '" + k + "' AND " + last);
  const diag = DIAG_KEYS.map(k => 'd_' + k + ' AS ' + k).join(), R = await db(env).batch([...purge(env, now, 25),
    sql(env, 'SELECT ' + c.map((q, i) => 'COALESCE(SUM(' + q[2] + '), 0) AS c' + i).join() + ' FROM feedback WHERE ' + w, ...A), sql(env, 'SELECT desired_platform AS want, price, COUNT(*) AS n FROM feedback WHERE ' + w + ' AND price IS NOT NULL AND ' + last + ' GROUP BY 1, 2', ...A), sql(env, 'SELECT ' + diag + ', COUNT(*) AS n FROM feedback WHERE ' + w + ' AND d_browser IS NOT NULL GROUP BY 1, 2, 3, 4, 5, 6', ...A),
    sql(env, 'SELECT s.platform AS platform, COUNT(*) AS n, SUM(s.active_s) AS active, SUM(s.active_s > 0) AS played FROM sessions s WHERE ' + ws + ' GROUP BY 1', ...As), sql(env, 'SELECT s.exit_stage AS stage, ' + reason + ' AS reason, COUNT(*) AS n FROM sessions s WHERE ' + ws + ' AND s.is_first = 1 GROUP BY 1, 2', ...As),
    sql(env, 'SELECT p.mode AS mode, p.map AS map, SUM(p.starts) AS starts, SUM(p.active_s) AS active FROM sessions s JOIN plays p ON p.session = s.id WHERE ' + ws + ' GROUP BY 1, 2', ...As), sql(env, 'SELECT ' + diag + ', COUNT(*) AS n FROM sessions s WHERE ' + ws + ' AND d_browser IS NOT NULL GROUP BY 1, 2, 3, 4, 5, 6', ...As),
    sql(env, 'SELECT first_day AS day, COUNT(*) AS n, SUM(d1) AS d1, SUM(d7) AS d7, SUM(first_play_at IS NOT NULL) AS played FROM browsers WHERE ' + wb + ' GROUP BY 1 ORDER BY 1', ...Ab), sql(env, 'SELECT day FROM usage_daily WHERE degraded = 1 AND day BETWEEN ?1 AND ?2 ORDER BY 1', F.from, F.to)]);
  await settle(env, now, R, guess, 10, true); const [f0, fp, fd, sp, sx, pl, sd, co, dg] = R.slice(4).map(r => r.results), G = {}; c.forEach((q, i) => { (G[q[0]] = G[q[0]] || {})[q[1]] = f0[0]['c' + i]; });
  const rating = k => { const d = G['r_' + k], n = [1, 2, 3, 4, 5].reduce((a, i) => a + d[i], 0); return { answers: n, mean: n ? round([1, 2, 3, 4, 5].reduce((a, i) => a + i * d[i], 0) / n, 2) : null, distribution: d }; }, sum = (L, k) => L.reduce((a, r) => a + r[k], 0), S = sum(sp, 'n'), act = sum(sp, 'active'), played = sum(sp, 'played'), total = sum(pl, 'active');
  const place = r => ({ starts: r.starts, active_seconds: r.active, active_share: ratio(r.active, total) }), first = sum(sx, 'n'), by = k => sum(sx.filter(r => r.reason === k), 'n'), keep = (k, days) => { const ripe = co.filter(r => addDays(r.day, days + 1) <= today), n = sum(ripe, 'n'); return n ? { eligible_browsers: n, returned: sum(ripe, k), rate: ratio(sum(ripe, k), n) } : null; };
  return { schema_version: '1.0', generated_at: new Date(now).toISOString(), range: { from: F.from, to: F.to, timezone: 'UTC' }, filters: { version: F.version, actual_platform: F.actual_platform, desired_platform: F.desired_platform },
    feedback: { feedback_count: G.n.all, deduplicated_sample_count: G.n.sample, superseded_count: G.n.all - G.n.sample, records_with_live_browser_id: G.n.with_id, basis: 'ratings, difficulty and platforms: deduplicated sample; issues: every record', ratings: Object.fromEntries(RATES.map(k => [k, rating(k)])), difficulty: G.hard, issues: G.topic, actual_platform: G.actual, desired_platform: G.want, diagnostics: marks(fd) },
    desktop_survey: survey(fp, G.n.sample, F.actual_platform || F.desired_platform ? F : null),
    telemetry: { filters_not_applied: F.desired_platform ? ['desired_platform'] : [], consenting_browsers: sum(co, 'n'), browsers_that_entered_play: sum(co, 'played'), session_starts: S, sessions_with_play: played, active_seconds_total: act, average_active_seconds_per_session: S ? round(act / S, 1) : null, average_active_seconds_per_played_session: played ? round(act / played, 1) : null,
      modes: Object.fromEntries(['campaign', 'defence', 'practice'].map(m => { const L = pl.filter(r => r.mode === m); return [m, place({ starts: sum(L, 'starts'), active: sum(L, 'active') })]; })), maps: Object.keys(MAPS).map(m => { const r = pl.find(q => q.map === m); return { map: m, mode: MAPS[m], ...place(r || { starts: 0, active: 0 }) }; }),
      platforms: Object.fromEntries(PLATFORMS.map(p => [p, sum(sp.filter(r => r.platform === p), 'n')])), first_session: { sessions: first, still_open: by('in_progress'), exit_reasons: Object.fromEntries(REASONS.map(k => [k, by(k)])), exit_stages: [...new Set(sx.map(r => r.stage))].sort().map(st => ({ stage: st, ...Object.fromEntries([...REASONS, 'in_progress'].map(k => [k === 'in_progress' ? 'still_open' : k, sum(sx.filter(r => r.stage === st && r.reason === k), 'n')])) })) },
      retention: { definition: 'share of browsers first seen on a UTC day that started a session exactly 1 or 7 UTC days later', d1: keep('d1', 1), d7: keep('d7', 7), cohorts: co.map(r => ({ date: r.day, browsers: r.n, d1: addDays(r.day, 2) <= today ? { returned: r.d1, rate: ratio(r.d1, r.n) } : null, d7: addDays(r.day, 8) <= today ? { returned: r.d7, rate: ratio(r.d7, r.n) } : null })) }, diagnostics: marks(sd) },
    coverage: { degraded_days: dg.map(r => r.day), caveats: ['Everything here was volunteered. People who send feedback or turn statistics on are not a random sample of players.', 'Statistics cover only browsers whose player turned them on, only while online. Offline play is never recorded or sent later.', 'A browser ID is random, lasts at most 30 days and belongs to one browser. One person can count more than once, and a new ID counts as a new browser.', 'Feedback without a browser ID cannot be matched, so the deduplicated sample can still hold repeats.', 'null means no data, not yet complete, or held back. It never means zero.', 'Withdrawn records are deleted, so earlier figures can change.', 'On degraded days some feedback and statistics were turned away, so counts and returns are too low.', 'The price answers are stated interest from volunteers, not a sales forecast.'] } };
}

// --- owner ------------------------------------------------------------------------------------------------------
async function adminList(url, env, now) { // '+day' keeps the day index out of it, so the newest rows are walked by id and reading stops at a full page
  const F = filters(url, now, ['category', 'before', 'limit']), q = url.searchParams, n = q.get('limit') ? +q.get('limit') : 25, before = q.get('before') ? +q.get('before') : 9e15; if (!Number.isInteger(n) || n < 1 || n > 50) throw new Stop(400, 'bad_request', 'limit'); if (!Number.isInteger(before) || before < 1) throw new Stop(400, 'bad_request', 'before'); let [w, A] = where(F, { day: '+day', version: 'version', actual_platform: 'actual_platform', desired_platform: 'desired_platform' }); if (q.get('category')) { if (!TOPICS.includes(q.get('category'))) throw new Stop(400, 'bad_request', 'category'); A.push(q.get('category')); w += ' AND category = ?' + A.length; } A.push(before, n + 1);
  await reserve(env, now, 500, 6, true); const R = await db(env).batch([...purge(env, now, 25), sql(env, 'SELECT id, created_at, version, lang, nickname, rate_overall, rate_visuals, rate_audio, rate_controls, difficulty, category, details, suggestions, actual_platform, desired_platform, price, d_browser, d_os, d_resolution, d_quality, d_fps, d_input, browser_id IS NOT NULL AS has_browser_id, browser_id_expires, superseded_at, ip, ip_expires FROM feedback WHERE ' + w + ' AND id < ?' + (A.length - 1) + ' ORDER BY id DESC LIMIT ?' + A.length, ...A)]); await settle(env, now, R, 500, 6); const L = R[4].results, more = L.length > n, iso = v => v ? new Date(v).toISOString() : null;
  const items = L.slice(0, n).map(r => ({ id: r.id, created_at: iso(r.created_at), version: r.version, lang: r.lang, nickname: r.nickname, ratings: Object.fromEntries(RATES.map(k => [k, r['rate_' + k]])), difficulty: r.difficulty, category: r.category, details: r.details, suggestions: r.suggestions, actual_platform: r.actual_platform, desired_platform: r.desired_platform, price: r.price || 'skipped', diagnostics: r.d_browser ? Object.fromEntries(DIAG_KEYS.map(k => [k, r['d_' + k]])) : null, browser_id: { present: !!r.has_browser_id, expires_at: iso(r.browser_id_expires) }, superseded: !!r.superseded_at, ip: r.ip && r.ip_expires > now ? { address: r.ip, expires_at: iso(r.ip_expires) } : null })); return reply({ ok: true, items, next_before: more ? items[items.length - 1].id : null });
}
async function adminDelete(req, env, now) { const b = only(await readJson(req, 4096), ['ids'], ''); if (!Array.isArray(b.ids) || !b.ids.length || b.ids.length > 50) throw bad('ids'); b.ids.forEach(i => whole(i, 1, 9e15, 'ids')); const L = [...new Set(b.ids)], est = 10 + L.length * 7; await reserve(env, now, est, est, true); const R = await db(env).batch([sql(env, 'DELETE FROM feedback WHERE id IN (' + L.map((q, i) => '?' + (i + 1)).join() + ')', ...L)]); await settle(env, now, R, est, est); return reply({ ok: true, deleted: changed(R[0]) }); }
const LEFT = env => 'SELECT (SELECT COUNT(*) FROM feedback WHERE ip_expires IS NOT NULL) AS ip_live, (SELECT COUNT(*) FROM feedback WHERE ip_expires IS NOT NULL AND ip_expires <= ?1) AS ip_due, (SELECT COUNT(*) FROM feedback WHERE browser_id_expires IS NOT NULL) AS fid_live, (SELECT COUNT(*) FROM feedback WHERE browser_id_expires IS NOT NULL AND browser_id_expires <= ?1) AS fid_due, (SELECT COUNT(*) FROM browsers WHERE expires IS NOT NULL) AS bid_live, (SELECT COUNT(*) FROM browsers WHERE expires IS NOT NULL AND expires <= ?1) AS bid_due';
const leftOf = r => ({ ip: { stored: r.ip_live, expired: r.ip_due }, feedback_browser_id: { stored: r.fid_live, expired: r.fid_due }, statistics_browser_id: { stored: r.bid_live, expired: r.bid_due } });
async function clean(env, now) { // up to ten rounds; "complete" is false when there is more, and calling again carries on
  await reserve(env, now, 2000, 500, true); const done = [0, 0, 0, 0]; let R, all = []; for (let i = 0; i < 10; i++) { R = await db(env).batch(purge(env, now, 100)); all = all.concat(R); R.forEach((r, k) => { done[k] += changed(r); }); if (!R.some(changed)) break; } const q = await db(env).batch([sql(env, LEFT(env), now)]), L = leftOf(q[0].results[0]); await settle(env, now, all.concat(q), 2000, 500); return { cleared: { ip: done[0], feedback_browser_id: done[1], statistics_browser_id: done[3], sessions_unlinked: done[2] }, remaining: L, complete: !L.ip.expired && !L.feedback_browser_id.expired && !L.statistics_browser_id.expired };
}
async function adminStatus(env, now) { await reserve(env, now, 500, 3, true); const R = await db(env).batch([sql(env, LEFT(env), now), sql(env, 'SELECT requests, rows_read, rows_written, degraded FROM usage_daily WHERE day = ?1', utcDay(now))]); await settle(env, now, R, 500, 3); const u = R[1].results[0] || {}; return reply({ ok: true, now: new Date(now).toISOString(), stored: leftOf(R[0].results[0]), usage_today: { requests: u.requests || 0, rows_read: u.rows_read || 0, rows_written: u.rows_written || 0, turned_away: !!u.degraded }, public_budget: { requests: cap(env, 'DAILY_REQUEST_BUDGET', 'requests', PUBLIC_SHARE), rows_read: cap(env, 'DAILY_READ_BUDGET', 'reads', PUBLIC_SHARE), rows_written: cap(env, 'DAILY_WRITE_BUDGET', 'writes', PUBLIC_SHARE) }, settings: { troubleshooting_ip: ipOn(env), turnstile: siteCheck(env), agent_token: typeof env.AGENT_TOKEN === 'string' && env.AGENT_TOKEN.length >= 24 && env.AGENT_TOKEN !== env.ADMIN_TOKEN } }); }

// --- routes ----------------------------------------------------------------------------------------------------
const ROUTES = {
  '/api/v1/config': { GET: (req, env) => config(env) },
  '/api/v1/feedback': { POST: sendFeedback }, '/api/v1/feedback/delete': { POST: dropFeedback }, '/api/v1/feedback/forget': { POST: forgetFeedbackId },
  '/api/v1/telemetry': { POST: telemetry }, '/api/v1/telemetry/forget': { POST: forgetPlay },
  '/api/v1/admin/feedback': { GET: (req, env, now, url) => adminList(url, env, now) }, '/api/v1/admin/feedback/delete': { POST: adminDelete }, '/api/v1/admin/status': { GET: (req, env, now) => adminStatus(env, now) },
  '/api/v1/admin/cleanup': { POST: async (req, env, now) => reply({ ok: true, ...await clean(env, now) }) }, '/api/v1/admin/summary': { GET: async (req, env, now, url) => reply(await summary(env, now, filters(url, now))) },
  '/api/v1/agent/summary': { GET: async (req, env, now, url) => reply(await summary(env, now, filters(url, now))) },
};
async function api(req, env, url) {
  const now = Date.now(), p = url.pathname, owner = p.startsWith('/api/v1/admin/'), agent = p.startsWith('/api/v1/agent/'); try {
    if (owner) await access(req, env, 'ADMIN_TOKEN', now); else if (agent) await access(req, env, 'AGENT_TOKEN', now); // before anything else, so an unknown path says nothing to a stranger
    const r = Object.prototype.hasOwnProperty.call(ROUTES, p) && ROUTES[p]; if (!r) throw new Stop(404, 'not_found'); const f = Object.prototype.hasOwnProperty.call(r, req.method) && r[req.method]; if (!f) throw new Stop(405, 'method'); if (req.method === 'POST') sameSite(req, url); if (p === '/api/v1/config') await limit(req, 'conf', 60, now); return await f(req, env, now, url);
  } catch (e) { return refuse(e instanceof Stop ? e : new Stop(503, 'unavailable')); } // database trouble, Cloudflare's own daily limit included, ends here without a trace
}
export default {
  async fetch(request, env) { const url = new URL(request.url); return url.pathname === '/api' || url.pathname.startsWith('/api/') ? api(request, env, url) : env.ASSETS.fetch(request); },
  async scheduled(event, env) { try { await clean(env, Date.now()); } catch (e) { /* the next run, or the next request, tries again */ } }, // Pages itself has no timer: see README.md
};
