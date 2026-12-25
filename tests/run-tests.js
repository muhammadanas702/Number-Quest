// Number Quest automated tests. Run: node tests/run-tests.js
// No dependencies. Checks the game file, version consistency and core logic.
const fs = require("fs"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "web/index.html"), "utf8");
let passed = 0;
function check(name, fn) { fn(); passed++; console.log("ok - " + name); }

// 1. Inline game script parses as valid JavaScript
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
check("game script parses", () => { assert(scripts.length >= 1); scripts.forEach(s => new Function(s)); });

// 2. All 10 modes + daily + campaign exist
check("all modes present", () => {
  for (const m of ["classic","timed","zen","duel","reverse","survival","hotcold","detective","bomb","code","daily","campaign"])
    assert(html.includes(m + ':{name:'), "missing mode " + m);
});

// 3. Achievements: 20, unique ids, new-mode achievements wired to win flags
check("20 achievements, unique ids, new modes covered", () => {
  const ids = [...html.matchAll(/\{id:"([a-z0-9]+)",icon:/g)].map(m => m[1]);
  assert.strictEqual(ids.length, 20, "expected 20 achievements, got " + ids.length);
  assert.strictEqual(new Set(ids).size, ids.length, "duplicate achievement ids");
  for (const f of ["hotcoldWin","detectiveWin","bombWin","codeWin"]) {
    assert(html.includes("player." + f + "=true"), f + " never set on win");
    assert(html.includes(f + ":!!p." + f), f + " not restored from save");
  }
});

// 4. First-time tutorial present and shown once
check("tutorial present", () => {
  for (const id of ["tutOverlay","tutNextBtn","tutSkipBtn"]) assert(html.includes('id="' + id + '"'), id);
  assert(html.includes("meta.tutorial"), "tutorial seen-flag missing");
});

// 5. Code Breaker scoring logic (extracted and run for real)
check("code breaker scoring", () => {
  const src = html.match(/function cbValid[\s\S]*?function cbFeedback/)[0];
  const G = { secret: 4271 };
  const cbValid = eval("(" + src.match(/function cbValid[\s\S]*?\n/)[0].replace("function cbValid","function") + ")");
  const cbScore = eval("(function(G){ return " + src.match(/function cbScore[\s\S]*?\n/)[0].replace("function cbScore","function") + "; })")(G);
  assert.strictEqual(cbValid(4271), true);
  assert.strictEqual(cbValid(4221), false);
  assert.strictEqual(cbValid(123), false);
  assert.deepStrictEqual(cbScore(4271), [4, 0]);
  assert.deepStrictEqual(cbScore(1234), [1, 2]);
  assert.deepStrictEqual(cbScore(5678), [1, 0]);
});

// 6. Binary-search guess counts quoted in the Guide are correct
check("need() maths", () => {
  const need = eval("(" + html.match(/function need\(n\)\{[^}]+\}/)[0].replace("function need","function") + ")");
  assert.strictEqual(need(50), 6); assert.strictEqual(need(100), 7); assert.strictEqual(need(1000), 10);
});

// 7. Version is consistent everywhere a release bumps it
check("version consistency", () => {
  const gradle = fs.readFileSync(path.join(root, "android/app/build.gradle"), "utf8");
  const v = gradle.match(/versionName '([^']+)'/)[1];
  for (const f of ["README.md", "CHANGELOG.md", "docs/PROJECT.md", "web/assets/manifest.webmanifest"])
    assert(fs.readFileSync(path.join(root, f), "utf8").includes(v), f + " not at " + v);
});

// 8. Guide Worker prompt knows every mode
check("worker prompt covers all modes", () => {
  const w = fs.readFileSync(path.join(root, "server/ai-worker.js"), "utf8");
  new Function(w.replace("export default", "const _default =")); // syntax check
  for (const m of ["Hot & Cold","Detective","Bomb","Code Breaker","Daily Spin","Weekly Leaderboard","Shop"])
    assert(w.includes(m), "worker prompt missing " + m);
});

// 9. No secrets committed (keystore / API key shapes)
check("no secrets in repo text files", () => {
  // Firebase web config in index.html is public by design; private keys never are.
  for (const f of ["web/index.html","server/ai-worker.js","README.md"])
    assert(!/BEGIN (RSA )?PRIVATE KEY/.test(fs.readFileSync(path.join(root,f),"utf8")), f);
  assert(!/AIza[0-9A-Za-z_-]{20,}/.test(fs.readFileSync(path.join(root,"server/ai-worker.js"),"utf8")), "Gemini key in worker");
});

console.log("\nAll " + passed + " tests passed.");
