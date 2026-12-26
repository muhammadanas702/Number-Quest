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

// 4. Optional tutorial available from How to Play
check("tutorial present", () => {
  for (const id of ["tourBtn","tutOverlay","tutNextBtn","tutSkipBtn"]) assert(html.includes('id="' + id + '"'), id);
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

// 8. Check the deployed Guide Worker topics (Sky Run is handled locally)
check("worker prompt covers original modes", () => {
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

// 13-16. Exercise the same board rules the WebView uses.
const sky = require("../web/sky-run.js");
check("Sky Run size changes and inclusive endpoints", () => {
  assert.strictEqual(sky.duration, 45000);
  const run = sky.start();
  for (const [cleared,side] of [[0,3],[1,3],[2,4],[4,4],[5,5],[50,5]]) {
    run.cleared = cleared;
    sky.deal(run, () => 0);
    assert.deepStrictEqual([run.side,run.secret,run.low,run.high],[side,1,1,side*side]);
    sky.deal(run, () => 1-Number.EPSILON);
    assert.strictEqual(run.secret,side*side);
  }
});
check("Sky Run hints keep every possible star reachable", () => {
  for (const [cleared,size] of [[0,9],[2,16],[5,25]]) {
    for (let target=1; target<=size; target++) {
      const run = sky.start();
      run.cleared = cleared;
      sky.deal(run, () => (target-.5)/size);
      for (let i=0; i<5 && run.ready; i++) {
        assert(run.low<=target && target<=run.high);
        const n = Math.floor((run.low+run.high)/2);
        const hint = sky.pick(run,n);
        assert.strictEqual(hint,n===target?"hit":n<target?"higher":"lower");
        if (hint==="higher") assert.strictEqual(run.low,n+1);
        if (hint==="lower") assert.strictEqual(run.high,n-1);
      }
      assert.strictEqual(run.cleared,cleared+1);
      assert(!run.ready);
    }
  }
});
check("Sky Run ignores invalid numbers, eliminated tiles and double taps", () => {
  const run = sky.start();
  sky.deal(run, () => .5);
  sky.pick(run,4);
  sky.pick(run,6);
  for (const n of [0,1,4,6,9,10,4.5,"5",NaN]) assert.strictEqual(sky.pick(run,n),undefined);
  assert.strictEqual(run.moves,2);
  assert.strictEqual(sky.pick(run,5),"hit");
  assert.strictEqual(sky.pick(run,5),undefined);
  assert.deepStrictEqual([run.score,run.cleared,run.chain],[80,1,2]);
});
check("Sky Run multiplier, reset and reward caps", () => {
  const run = sky.start();
  assert.deepStrictEqual(sky.rewards(run),{coins:0,xp:0});
  for (const points of [100,200,300,400,400]) {
    sky.deal(run, () => 0);
    sky.pick(run,1);
    assert.strictEqual(run.lastGain,points);
  }
  sky.deal(run, () => 0);
  for (const n of [4,3,2,1]) sky.pick(run,n);
  assert.deepStrictEqual([run.chain,run.peak,run.lastGain,run.score],[1,4,70,1470]);
  assert.deepStrictEqual(sky.rewards(run),{coins:18,xp:24});
  assert.deepStrictEqual(sky.rewards({cleared:100}),{coins:60,xp:80});
});

// 17. Run the production import, canonicalisation and merge on an older save.
check("old saves retain campaign progress and Sky Run records merge by maximum", () => {
  const line = name => html.match(new RegExp("function "+name+"\\([^\\n]+"))[0];
  const block = (a,b) => html.slice(html.indexOf("function "+a+"("),html.indexOf("function "+b+"("));
  const {canon,mergeSaves} = new Function([
    "var player,settings,campaign,scores,meta;",
    line("newMeta"),line("today"),line("saveData"),block("num","addScore"),
    block("canon","baseKey"),"return {canon,mergeSaves};"
  ].join("\n"))();
  const base = canon({app:"number-quest",version:2,player:{coins:300,level:2,xp:14,streak:7},
    campaign:{unlocked:4,stars:{1:3,2:2,3:1}}});
  assert.strictEqual(base.player.bestSky,0);
  const local = canon(base), cloud = canon(base);
  Object.assign(local.player,{bestSky:540,coins:318,xp:38});
  cloud.player.bestSky = 370;
  for (const result of [mergeSaves(local,cloud,base),mergeSaves(cloud,local,base)]) {
    assert.deepStrictEqual(result.campaign,base.campaign);
    assert.deepStrictEqual([result.player.bestSky,result.player.coins,result.player.xp,result.player.streak],[540,318,38,7]);
  }
});

// 18. Android bundles the web folder as-is. A missing path would also break offline play.
check("Sky Islands art, scripts, stylesheet and guide are wired locally", () => {
  const css = fs.readFileSync(path.join(root,"web/sky.css"),"utf8");
  const imagePaths = new Set([...((css+html).match(/assets\/sky\/[\w-]+\.webp/g)||[])]);
  assert(imagePaths.size>=7);
  for (const img of imagePaths) {
    const bytes = fs.readFileSync(path.join(root,"web",img));
    assert.strictEqual(bytes.toString("ascii",8,12),"WEBP",img);
  }
  for (const pattern of ['href="sky.css"','src="sky-run.js"','id="skyBtn"','id="screen-sky"','id="skyBoard"','data-q="Sky Run"','id="rangePick"'])
    assert(html.includes(pattern),pattern);
  assert(!fs.readFileSync(path.join(root,"web/sky-run.js"),"utf8").includes(".style.width"));
});

console.log("\nAll " + passed + " tests passed.");
