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


// 10. Two-player online Bomb simulation (replaces physical two-phone test, issue #42)
// Extracts the real pure online-rules functions from web/index.html and plays
// a full two-player Bomb match through them, mirroring onGuess()'s Bomb branch.
check("two-player online bomb simulation", () => {
  const start = html.indexOf("function aliveList");
  const end = html.indexOf("/* ---- actions ---- */");
  assert(start > 0 && end > start, "online rules block not found");
  const rules = eval("(() => { " + html.slice(start, end) +
    "; return {aliveList,nextSeat,firstSeat,endGame,fresh,startMatch,advance,rangeOf}; })()");
  const s = {n:1,mode:"bomb",max:50,tries:9,status:"lobby",secret:0,first:0,round:0,rd:0,
             setter:0,turn:-1,last:-1,names:["player_one","player_two"],g:[[],[]],rm:[false,false],
             res:[null,null],tot:[0,0],left:[false,false],winners:[],why:"",feed:[],loser:-1,lo:1,hi:50};
  rules.startMatch(s, 0);
  assert.strictEqual(s.status, "play");
  assert.strictEqual(s.lo, 1); assert.strictEqual(s.hi, 50);
  assert([0,1].includes(s.turn), "a player must be on turn");
  s.secret = 37; // deterministic bomb for the simulation
  // Both players pick safe numbers, alternating turns, range must shrink.
  function pick(m, n) {
    assert.strictEqual(s.turn, m, "turn order broken");
    const rg = rules.rangeOf(s, m);
    assert(n >= rg[0] && n <= rg[1], "pick outside range");
    s.last = m; s.g[m].push([n, 5]);
    if (n === s.secret) {
      s.loser = m; s.feed.push([m, n, 0]);
      rules.endGame(s, rules.aliveList(s).filter(i => i !== m), "bomb");
    } else {
      const dir = n < s.secret ? 1 : -1;
      if (dir === 1) s.lo = n + 1; else s.hi = n - 1;
      s.feed.push([m, n, dir]); if (s.feed.length > 10) s.feed.shift();
      s.turn = rules.nextSeat(s, m, () => true);
      rules.advance(s, m);
    }
    s.n++;
  }
  const first = s.turn, second = 1 - first;
  pick(first, 25);  assert.strictEqual(s.lo, 26); assert.strictEqual(s.turn, second);
  pick(second, 45); assert.strictEqual(s.hi, 44); assert.strictEqual(s.turn, first);
  pick(first, 30);  assert.strictEqual(s.lo, 31);
  // Second player picks the bomb and loses; first player is sole winner.
  pick(second, 37);
  assert.strictEqual(s.status, "done");
  assert.strictEqual(s.loser, second);
  assert.deepStrictEqual(s.winners, [first]);
  assert.strictEqual(s.why, "bomb");
  assert.strictEqual(s.turn, -1);
  // Serialised room state stays within the Firestore rules size limit (<12000).
  assert(JSON.stringify(s).length < 12000, "room state too large for rules");
});

// 11. Weekly leaderboard row validation (mirrors firestore.rules lb block)
check("leaderboard row validation simulation", () => {
  const rules = fs.readFileSync(path.join(root, "firestore.rules"), "utf8");
  assert(rules.includes("match /lb/{week}/scores/{uid}"), "lb rules missing");
  // weekKey() extracted and run for real: must be a Monday, YYYY-MM-DD.
  const weekKey = eval("(" + html.match(/function weekKey\(\)\{[^}]+\}/)[0].replace("function weekKey","function") + ")");
  const wk = weekKey();
  assert(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(wk), "week key format");
  assert.strictEqual(new Date(wk + "T00:00:00Z").getUTCDay(), 1, "week key must be Monday");
  // Simulate two players' leaderboard rows as lbPush() writes them, then the
  // rules' validation: only name/score/wins/updatedAt, score/wins in range,
  // score can only go up, sorted descending like lbOpen()'s query.
  function rowOk(row, prev) {
    const keys = Object.keys(row).sort();
    if (JSON.stringify(keys) !== JSON.stringify(["name","score","updatedAt","wins"])) return false;
    if (typeof row.name !== "string") return false;
    if (!Number.isInteger(row.score) || row.score < 0 || row.score >= 200000) return false;
    if (!Number.isInteger(row.wins) || row.wins < 0 || row.wins >= 5000) return false;
    if (!Number.isInteger(row.updatedAt)) return false;
    if (prev && row.score < prev.score) return false;
    return true;
  }
  const p1 = {name:"player_one", score:120, wins:2, updatedAt:Date.now()};
  const p2 = {name:"player_two", score:200, wins:3, updatedAt:Date.now()};
  assert(rowOk(p1) && rowOk(p2));
  assert(rowOk({...p1, score:150}, p1), "score increase must be allowed");
  assert(!rowOk({...p1, score:50}, p1), "score decrease must be rejected");
  assert(!rowOk({...p1, extra:1}), "extra field must be rejected");
  assert(!rowOk({...p1, score:200000}), "out-of-range score must be rejected");
  const board = [p1, p2].sort((a,b) => b.score - a.score);
  assert.deepStrictEqual(board.map(x => x.name), ["player_two","player_one"]);
});

// 12. Speed / responsive / motion guards (v2.23.0 UI pass)
check("responsive, motion and perf guards", () => {
  // Bars animate via transform, never width/left layout animation
  assert(!html.includes(".style.width"), "width-animated bar crept back in");
  assert(html.includes("function setBar"), "setBar helper missing");
  assert(html.includes("scaleX("), "scaleX bars missing");
  // Saves coalesced instead of a localStorage write per HUD update
  assert(html.includes("function flushPersist"), "coalesced persist missing");
  assert(html.includes('"pagehide"'), "persist flush on pagehide missing");
  // Responsive: landscape phones, small phones, tablet widths
  assert(html.includes("orientation:landscape"), "landscape layout missing");
  assert(html.includes("max-width:340px"), "small-phone layout missing");
  assert(html.includes("min-width:600px"), "tablet layout missing");
  // Motion: entrances + press feedback, all honouring reduced motion / setting
  assert(html.includes("@keyframes riseIn"), "entrance animation missing");
  assert(html.includes("prefers-reduced-motion:reduce"), "reduced-motion support missing");
  assert(html.includes("body.no-anim"), "in-app animations-off support missing");
  // Screenshot-check fixes (v2.23.1): no bar may carry an inline width (it
  // overrides the scaleX width:100% rule and makes the bar invisible), and
  // the Daily Spin button keeps a 44px touch target.
  assert(!/class="fill"[^>]*style="width/.test(html), "inline-width bar would be invisible");
  assert(html.includes(".spin-btn{min-height:44px}"), "spin button touch target missing");
});


// 13. Clean interface guards (v2.24.0 redesign)
check("clean design system", () => {
  assert(html.includes("v2.24.0 clean interface"), "clean design layer missing");
  // Mode tiles are white cards; colour lives in the icon chip only
  assert(html.includes(".mode-card{background:var(--surface)"), "mode tiles not clean white cards");
  assert(html.includes("background:var(--chip"), "mode icon chips missing");
  // One primary action colour, flat Guess button (no gradient/3D edge)
  assert(html.includes("#guessBtn{background:var(--primary)"), "Guess button not flat primary");
  // Game shows ONE bar: proximity meter hidden except no-direction modes
  assert(html.includes("body:not(.nodir) .meter-track{display:none}"), "double-bar game screen crept back");
  // Quiet section labels on Home
  assert(html.includes(">Game modes<") && html.includes(">More<"), "home section labels missing");
});

console.log("\nAll " + passed + " tests passed.");
