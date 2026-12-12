// Number Quest AI Coach proxy (Cloudflare Worker, free plan).
// The Gemini key lives here as a secret, never inside the app.
// Only signed-in players with a verified email can use it, with a small daily limit each.
//
// Settings > Variables and Secrets:  GEMINI_KEY (secret)   FIREBASE_PROJECT (text) = number-quest-f8615
// Optional: KV namespace binding named RATE (per-player daily limit). Without it a lighter in-memory limit is used.

const DAILY_LIMIT = 15;
// Order = fastest first. "Thinking" is switched off (it made answers slow and cut them short).
const MODELS = ["gemini-2.5-flash-lite", "gemini-2.5-flash", "gemini-2.0-flash"];
const JWKS_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });

let jwksCache = { keys: null, at: 0 };
const memCount = new Map();

function b64urlToBytes(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
const b64urlToJson = (s) => JSON.parse(new TextDecoder().decode(b64urlToBytes(s)));

async function getJwks() {
  if (jwksCache.keys && Date.now() - jwksCache.at < 3600e3) return jwksCache.keys;
  const r = await fetch(JWKS_URL);
  const j = await r.json();
  jwksCache = { keys: j.keys, at: Date.now() };
  return j.keys;
}

// Returns the verified Firebase token claims, or throws.
async function verifyFirebaseToken(token, projectId) {
  const [h, p, sig] = token.split(".");
  if (!h || !p || !sig) throw new Error("bad token");
  const header = b64urlToJson(h), claims = b64urlToJson(p);
  if (header.alg !== "RS256") throw new Error("bad alg");
  const jwk = (await getJwks()).find((k) => k.kid === header.kid);
  if (!jwk) throw new Error("unknown key");
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlToBytes(sig), new TextEncoder().encode(h + "." + p));
  const now = Math.floor(Date.now() / 1000);
  if (!ok || claims.exp < now || claims.iat > now + 300) throw new Error("invalid");
  if (claims.aud !== projectId || claims.iss !== "https://securetoken.google.com/" + projectId) throw new Error("wrong project");
  if (!claims.sub || claims.email_verified !== true) throw new Error("not verified");
  return claims;
}

async function underLimit(env, uid) {
  const day = new Date().toISOString().slice(0, 10), key = "u:" + uid + ":" + day;
  if (env.RATE) {
    const n = parseInt((await env.RATE.get(key)) || "0", 10);
    if (n >= DAILY_LIMIT) return false;
    await env.RATE.put(key, String(n + 1), { expirationTtl: 172800 });
    return true;
  }
  const n = memCount.get(key) || 0;
  if (n >= DAILY_LIMIT) return false;
  memCount.set(key, n + 1);
  if (memCount.size > 5000) memCount.clear();
  return true;
}

function cleanInfo(x) {
  const num = (v) => (Number.isInteger(v) ? v : NaN);
  const min = num(x.min), max = num(x.max), secret = num(x.secret);
  if (!(min >= 0 && max > min && max <= 100000 && secret >= min && secret <= max)) return null;
  if (!Array.isArray(x.guesses) || !x.guesses.length || x.guesses.length > 60) return null;
  const guesses = x.guesses.map(num);
  if (guesses.some((g) => !(g >= min && g <= max))) return null;
  return { min, max, secret, guesses, won: guesses[guesses.length - 1] === secret };
}

// The prompt is built here, so players cannot send their own prompts through your key.
// All numbers are worked out in code so the AI only has to word them nicely (it is not trusted with maths).
function buildPrompt(info) {
  let lo = info.min, hi = info.max, worst = null;
  const best = Math.ceil(Math.log(info.max - info.min + 1) / Math.log(2)), lines = [];
  info.guesses.forEach((g, i) => {
    const mid = Math.floor((lo + hi) / 2), size = hi - lo + 1;
    const res = g === info.secret ? "correct" : g > info.secret ? "too high" : "too low";
    lines.push(`${i + 1}. guessed ${g} (range ${lo}-${hi}, ideal ${mid}) -> ${res}`);
    if (g !== info.secret) {
      const off = size > 2 ? Math.abs(g - mid) / size : 0;
      if (!worst || off > worst.off) worst = { i: i + 1, g, mid, lo, hi, off };
    }
    if (g < info.secret) lo = Math.max(lo, g + 1);
    if (g > info.secret) hi = Math.min(hi, g - 1);
  });
  const n = info.guesses.length;
  const mistake = worst && worst.off > 0.15
    ? `Biggest mistake: guess #${worst.i} (${worst.g}) when the range was ${worst.lo}-${worst.hi}; the ideal guess was ${worst.mid}.`
    : "No big mistakes: every guess was close to the middle of the range.";
  return `You coach a number guessing game (guess the secret, get "too high" or "too low"). Facts, all correct, do not recalculate or change them:\n- Range ${info.min}-${info.max}, secret ${info.secret}.\n- Player ${info.won ? "found it" : "did not find it"} in ${n} guesses; the best possible worst case is ${best}.\n- ${mistake}\nGuesses:\n${lines.join("\n")}\nWrite exactly 3 short bullets starting with "- ": (1) one thing they did well, (2) the biggest mistake using the fact above, (3) one tip for next time (split the remaining range in half). Under 60 words, simple English, no headings, no emojis. Talk only about this game.`;
}

async function askGemini(env, prompt) {
  let lastErr = "no model";
  for (const m of MODELS) {
    const gc = { temperature: 0.4, maxOutputTokens: 260 };
    if (m.startsWith("gemini-2.5")) gc.thinkingConfig = { thinkingBudget: 0 };
    let r;
    try {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
        method: "POST",
        signal: AbortSignal.timeout(9000),
        headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_KEY },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: gc }),
      });
    } catch (e) { lastErr = "timeout"; continue; }
    if (r.status === 404 || r.status === 429 || r.status >= 500) { lastErr = "gemini " + r.status; continue; }
    if (!r.ok) throw new Error("gemini " + r.status);
    const j = await r.json();
    const t = ((((j.candidates || [])[0] || {}).content || {}).parts || []).map((p) => p.text || "").join("").trim();
    if (!t) { lastErr = "empty"; continue; }
    return t;
  }
  throw new Error(lastErr);
}

export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (req.method !== "POST") return json({ error: "POST only" }, 405);
    const auth = req.headers.get("Authorization") || "";
    let claims;
    try { claims = await verifyFirebaseToken(auth.replace(/^Bearer\s+/i, ""), env.FIREBASE_PROJECT); }
    catch (e) { return json({ error: "Sign in again" }, 401); }
    let info;
    try { info = cleanInfo(await req.json()); } catch (e) { info = null; }
    if (!info) return json({ error: "Bad request" }, 400);
    if (!(await underLimit(env, claims.sub))) return json({ error: "Daily limit reached" }, 429);
    try { return json({ text: await askGemini(env, buildPrompt(info)) }); }
    catch (e) { return json({ error: "AI unavailable" }, 502); }
  },
};
