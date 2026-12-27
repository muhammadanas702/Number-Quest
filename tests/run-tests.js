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
  const {canon,mergeSaves} = new Function("ArcadeRules",[
    "var player,settings,campaign,scores,meta;",
    line("newMeta"),line("today"),line("saveData"),block("num","addScore"),
    block("canon","baseKey"),"return {canon,mergeSaves};"
  ].join("\n"))(require("../web/arcade-rules.js"));
  const base = canon({app:"number-quest",version:2,player:{coins:300,level:2,xp:14,streak:7},
    campaign:{unlocked:4,stars:{1:3,2:2,3:1}}});
  const old=canon({...base,campaign:{unlocked:20,stars:{19:3}}});
  assert.strictEqual(old.campaign.unlocked,20);
  old.campaign.stars[20]=1;
  assert.strictEqual(canon(old).campaign.unlocked,21);
  const end=canon({...base,campaign:{unlocked:100,stars:{99:3,100:2,101:1}},meta:{chests:{11:true}}});
  const merged=mergeSaves(end,canon(old),base);
  assert.deepStrictEqual(merged.campaign,{unlocked:100,stars:{19:3,20:1,99:3,100:2}});
  assert(merged.meta.chests[11]);
  const a=canon(base),b=canon(base);
  for(const remote of [a,b]){remote.meta.chests[1]=true;remote.player.coins+=150;}
  assert.strictEqual(mergeSaves(a,b,base).player.coins,base.player.coins+150);
  assert.strictEqual(mergeSaves(a,b,a).player.coins,a.player.coins);
  assert.strictEqual(base.player.bestSky,0);
  assert.strictEqual(base.player.arcade.best.raid,0);
  const local = canon(base), cloud = canon(base);
  local.player.arcade.best.raid=1750;cloud.player.arcade.best.link=900;
  const x=canon(base), y=canon(base);
  for (const snapshot of [x,y]) {
    Object.assign(snapshot.player,{coins:397,xp:35});
    snapshot.player.arcade={best:{mix:650},date:"2026-12-27",daily:650};
  }
  const synced=mergeSaves(x,y,base);
  assert.strictEqual(synced.player.coins,409); // two regular payouts, one star and one daily bonus
  assert.strictEqual(synced.player.xp,51);
  Object.assign(local.player,{bestSky:540,coins:318,xp:38});
  cloud.player.bestSky = 370;
  for (const result of [mergeSaves(local,cloud,base),mergeSaves(cloud,local,base)]) {
    assert.deepStrictEqual(result.campaign,base.campaign);
    assert.strictEqual(result.player.arcade.best.raid,1750);
    assert.strictEqual(result.player.arcade.best.link,900);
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

// Arcade Odyssey. Exercise the shipped rules with repeatable seeds.
const A=require("../web/arcade-rules.js");
function choosePair(s,guard){
  for(let i=0;i<5;i++)for(let j=i+1;j<5;j++){
    const a=s.cards[i],b=s.cards[j];
    if(a.n+b.n===s.target && +a.guard + +b.guard===guard) return [i,j];
  }
  assert.fail("No valid pair");
}
check("every raid hand has an attack pair and a shield pair",()=>{
  for(let n=0;n<1000;n++){
    const s=A.raid(n);
    assert(s.target>=7&&s.target<=13);
    for(const guard of [0,1]){
      s.pick=choosePair(s,guard);
      const p=A.preview(s);
      assert.strictEqual(p.hit,guard?7:10);
      assert.strictEqual(p.hurt,guard?0:3);
    }
  }
});
check("invalid hands do nothing and a knockout prevents retaliation",()=>{
  const s=A.raid("battle");
  A.select(s,0);
  assert.strictEqual(A.strike(s),undefined);
  assert.strictEqual(s.hp,20);
  A.select(s,0);assert.deepStrictEqual(s.pick,[]);
  s.pick=choosePair(s,0);
  A.strike(s);assert.strictEqual(s.hp,17);
  s.pick=choosePair(s,0);
  assert.strictEqual(A.strike(s).hurt,0);
  assert(s.draft);
  assert.strictEqual(A.strike(s),undefined);
  A.upgrade(s,"power");A.upgrade(s,"power");
  assert.strictEqual(s.power,3);
  assert.strictEqual(s.boss,1);
});
check("three bosses, two upgrade decisions and no post-finish score",()=>{
  const s=A.raid(100);
  for(let i=0;i<24&&!s.done;i++){
    if(s.draft)A.upgrade(s,s.boss===0?"power":"armor");
    s.pick=choosePair(s,s.enemy<=10+s.power?0:1);
    A.strike(s);
  }
  assert(s.done && s.kills===3 && s.hp>0 && s.armor===2);
  const final=s.score;A.strike(s);assert.strictEqual(s.score,final);
});
check("campaign bosses unlock only on victory and preserve stars",()=>{
  const c={stars:{1:3},unlocked:7};
  assert.strictEqual(A.clearBoss(c,14,10),0);
  assert.strictEqual(A.clearBoss(c,7,0),0);
  for(const [i,lv] of [7,14,20].entries()){
    c.unlocked=lv;
    const s=A.raid(13,true,A.worldBoss(lv));
    assert.strictEqual(s.boss,i);
    while(!s.done){s.pick=choosePair(s,s.enemy<=10?0:1);A.strike(s);}
    assert.strictEqual(A.clearBoss(c,lv,s.hp),3);
    assert.strictEqual(c.unlocked,Math.min(A.limit,lv+1));
    A.clearBoss(c,lv,2);assert.strictEqual(c.stars[lv],3);
  }
  assert.strictEqual(c.stars[1],3);
});
check("all flight rules have one correct gate, every stage can finish",()=>{
  const rules=new Set();
  for(let i=0;i<100;i++){
    const s=A.dash(i);
    while(!s.done){
      const v=s.vals,nums=s.label.match(/\d+/g)?.map(Number);
      const answer=nums?(s.label.includes("+")?nums[0]+nums[1]:nums[0]*nums[1]):
        s.label==="Highest"?Math.max(...v):s.label==="Lowest"?Math.min(...v):
        v.find(n=>n%2===(s.label==="Odd"?1:0));
      if(s.rule===2||s.rule===3)assert.strictEqual(v.filter(n=>n%2===answer%2).length,1);
      rules.add(s.rule);
      assert.strictEqual(new Set(v).size,3);
      s.lane=v.indexOf(answer);assert(A.pass(s).ok);
    }
    assert.strictEqual(s.hits,24);
  }
  assert.strictEqual(rules.size,6);
});
check("rings pay once, shields absorb one miss, zero lives ends flight",()=>{
  const s=A.dash("a");
  for(let i=0;i<5;i++){
    if(s.ring>=0){
      s.lane=s.ring;assert(A.ring(s));assert(!A.ring(s));
    }
    s.lane=s.correct;A.pass(s);
  }
  assert(s.rings>0&&s.shield);
  for(let i=0;i<4;i++){
    s.lane=(s.correct+1)%3;A.pass(s);assert.strictEqual(s.hp,3-i);
  }
  assert(s.done&&!A.pass(s));
});
check("gem paths reject jumps, allow undo and blast on five",()=>{
  const s=A.link(1);
  s.cells.fill(2);
  assert(A.extend(s,0));assert(!A.extend(s,24));assert(A.extend(s,6));
  assert(A.extend(s,0));assert.deepStrictEqual(s.path,[0]);assert(!A.fuse(s));
  for(const v of [6,12,18,24])assert(A.extend(s,v));
  const r=A.fuse(s);
  assert(r.blast&&r.gain===215);
  assert.strictEqual(s.cells[24],4);
  assert.strictEqual(s.left,14);
  assert.deepStrictEqual(s.path,[]);
});
check("gravity and refill preserve a legal move until the last turn",()=>{
  for(let i=0;i<100;i++){
    const s=A.link(i);
    for(let turn=0;turn<15;turn++){
      assert(A.hasMove(s.cells));
      let found=false;
      for(let k=0;k<25&&!found;k++){
        s.path=[k];
        for(let j=0;j<25;j++)if(A.extend(s,j)){found=true;break;}
      }
      assert(found&&A.fuse(s));
      assert(s.cells.every(n=>Number.isInteger(Math.log2(n))&&n>=2&&n<=256));
    }
    assert(s.done&&!A.extend(s,0));
  }
});
check("Echo Flip reverses every third wave and repeats missed patterns",()=>{
  const s=A.echo("bat"),seq=s.seq.slice();
  assert(!A.repeat(s,(seq[0]+1)%9).ok);
  assert.deepStrictEqual(seq,s.seq);assert.strictEqual(s.hp,1);
  for(let wave=1;wave<=10;wave++){
    const order=s.seq.slice();
    if(wave%3===0)order.reverse();
    for(const i of order)assert(A.repeat(s,i).ok);
  }
  assert(s.done&&s.cleared===10&&s.score===2280);
});
check("same daily and Versus seeds give matching short games",()=>{
  const days=new Set();
  for(let day=1;day<=28;day++){
    const key="2026-12-"+String(day).padStart(2,"0"),mix=A.daily(key);
    assert.deepStrictEqual(mix,A.daily(key));assert.strictEqual(new Set(mix).size,3);
    days.add(mix.join());
    for(const k of A.modes)assert.strictEqual(JSON.stringify(A[k](key,true)),JSON.stringify(A[k](key,true)));
  }
  assert(days.size>6);
});
check("daily and star bonuses pay once, bests merge by maximum",()=>{
  const date="2026-12-27",a=A.award(null,"mix",649,date);
  assert.strictEqual(a.bonus,0);
  const b=A.award(a.data,"mix",650,date);assert.strictEqual(b.bonus,75);
  const c=A.award(b.data,"mix",950,date);assert.strictEqual(c.bonus+c.earned,0);
  const d=A.award(c.data,"mix",700,"2026-12-28");assert.strictEqual(d.bonus,75);
  const e=A.award({}, "dash",3000,date);assert.strictEqual(e.earned,3);
  const merged=A.merge(e.data,d.data);
  assert.deepStrictEqual(merged,A.merge(d.data,e.data));
  assert.strictEqual(merged.best.dash,3000);assert.strictEqual(merged.best.mix,950);
  assert.strictEqual(merged.daily,700);assert.strictEqual(merged.date,"2026-12-28");
  assert.strictEqual(A.read({best:{link:-10}}).best.link,0);
  assert.deepStrictEqual(A.overlap(b.data,c.data,a.data),{coins:85,xp:5});
  assert.deepStrictEqual(A.overlap(c.data,d.data,b.data),{coins:0,xp:0});
  assert.deepStrictEqual(A.overlap(e.data,e.data,{}),{coins:30,xp:15});
});
check("arcade controller parses, art is bundled and integrations are connected",()=>{
  const js=fs.readFileSync(path.join(root,"web/arcade.js"),"utf8");
  const css=fs.readFileSync(path.join(root,"web/arcade.css"),"utf8");
  new Function(js);
  for(const k of [...A.modes,"mix","vs"])assert(html.includes('data-arcade="'+k+'"'));
  for(const f of ["icons.webp","raid.webp"]){
    const file="assets/arcade/"+f;
    assert(css.includes(file));
    assert.strictEqual(fs.readFileSync(path.join(root,"web",file)).toString("ascii",8,12),"WEBP");
  }
  for(const token of ["arcade-rules.js","arcade.js","arcade.css","G.rushStep<3","choosePath(true)","arcade.campaignFight(lv)"])assert(html.includes(token));
  assert(css.includes("prefers-reduced-motion:reduce")&&js.includes("visibilitychange"));
});

check("100 playable levels, no skips, 11 bosses and 24 trials",()=>{
  const c={stars:{},unlocked:1};
  assert.deepStrictEqual(A.worlds.map(w=>w.to),[7,14,20,30,40,50,60,70,80,90,100]);
  const modes={link:0,dash:0,echo:0};
  for(let level=1;level<=100;level++){
    assert.strictEqual(c.unlocked,level);
    assert.strictEqual(A.advance(c,level+1,3),0);
    assert.strictEqual(A.advance(c,level,0),0);
    const t=A.trial(level),w=A.worldOf(level);
    assert(w.from<=level && level<=w.to);
    assert.strictEqual(w.to===level,A.worldBoss(level)>=0);
    if(w.to===level){
      assert(!t);
      const s=A.raid(level,true,A.worldBoss(level));
      while(!s.done){s.pick=choosePair(s,s.enemy<=10?0:1);A.strike(s);}
      assert.strictEqual(A.clearBoss(c,level,s.hp),3);
    }else if(t){
      modes[t.mode]++;
      assert.strictEqual(A.clearTrial(c,level,t.target-1),0);
      assert.strictEqual(c.unlocked,level);
      assert.strictEqual(A.clearTrial(c,level,t.target),1);
      assert.strictEqual(A.clearTrial(c,level,t.gold),3);
    }else{
      const {min,max,tries}=A.levelConfig(level);
      assert(min>=1 && max>min && max<10000 && 2**tries>max-min+1);
      assert.strictEqual(A.advance(c,level,3),3);
    }
    A.advance(c,level,1);
    assert.strictEqual(c.stars[level],3);
  }
  assert.strictEqual(c.unlocked,100);
  assert.strictEqual(Object.keys(c.stars).length,100);
  assert.deepStrictEqual(modes,{link:8,dash:8,echo:8});
});
check("every seeded trial offers a route to three stars",()=>{
  for(let n=21;n<=100;n++){
    const t=A.trial(n);
    if(!t)continue;
    const s=A[t.mode](t.seed+"/"+t.mode,true);
    while(!s.done){
      if(t.mode==="dash"){s.lane=s.correct;A.pass(s);}
      if(t.mode==="echo")A.repeat(s,s.seq[s.reverse?s.seq.length-1-s.cursor:s.cursor]);
      if(t.mode==="link"){
        let best=[],max=0;
        function visit(){
          const score=A.linkValue(s);
          if(score>max){max=score;best=s.path.slice();}
          if(s.path.length>=5)return;
          for(let i=0;i<25;i++){
            if(s.path.includes(i)||!A.extend(s,i))continue;
            visit();s.path.pop();
          }
        }
        visit();s.path=best;assert(A.fuse(s));
      }
    }
    assert(s.score>=t.gold,"unattainable target at "+n);
  }
});
check("Android scaling, safe areas and mobile controls are wired",()=>{
  const activity=fs.readFileSync(path.join(root,"android/app/src/main/java/ai/muse/numberquest/twa/MainActivity.java"),"utf8");
  for(const key of ["SupportZoom","BuiltInZoomControls","DisplayZoomControls","LoadWithOverviewMode"])assert(activity.includes("set"+key+"(false)"));
  assert(activity.includes("window.nqInsets") && activity.includes("getBoundingRects()"));
  assert(!activity.includes("getMandatorySystemGestureInsets()"));
  assert(activity.includes("getInsets(WindowInsets.Type.systemBars())"));
  const bridge=fs.readFileSync(path.join(root,"web/insets.js"),"utf8");
  for(const key of ["--sat","--sab","--sal","--sar"])assert(bridge.includes(key));
  assert(html.includes("maximum-scale=1, user-scalable=no"));
  for(const file of ["mobile.css","mobile.js","worlds.js","insets.js"]){
    assert(html.includes('"'+file+'"'));
    const src=fs.readFileSync(path.join(root,"web",file),"utf8");
    if(file.endsWith(".js"))new Function(src);
  }
  for(const name of ["meadows","dreams","heights"]){
    const data=fs.readFileSync(path.join(root,"web/assets/worlds",name+".webp"));
    assert.strictEqual(data.toString("ascii",8,12),"WEBP");
  }
  assert.strictEqual(new Set([...html.matchAll(/class="pad-btn[^"]*" data-key="(.*?)"/g)].map(m=>m[1])).size,12);
});

const fit=require("../web/insets.js");
check("center and corner camera layouts leave two usable control groups",()=>{
  const centered=fit(390,867,40,0,0,180,210,0);
  assert.deepStrictEqual(centered,{before:173,after:173,offsetLeft:0,offsetRight:0});
  const corner=fit(360,800,37,0,0,10,40,0);
  assert.strictEqual(corner.offsetLeft,47);
  for(const width of [320,360,384,390,393,412,430,480,540]){
    for(let a=0;a<width;a+=3){
      const b=Math.min(width,a+31);
      const plan=fit(width,width*2,38,0,0,a,b,0);
      if(!plan)continue;
      if(plan.before){
        assert(plan.before<=a-7&&plan.before>=132);
        assert(width-plan.after>=b+7&&plan.after>=137);
      }else{
        assert(plan.offsetLeft>=b+7||width-plan.offsetRight<=a-7);
        assert(width-plan.offsetLeft-plan.offsetRight>=278);
      }
    }
  }
});
check("wide notches, rotation, incomplete data and visible bars keep their safe inset",()=>{
  for(const inputs of [[360,800,40,0,0,119,241,0],[390,867,40,0,0,0,0,0],
    [800,360,40,0,0,376,425,0],[390,867,40,0,0,180,210,25],
    [390,867,40,12,0,180,210,0],[390,867,60,0,0,180,210,0]])assert.strictEqual(fit(...inputs),null);
});
check("inset changes clear prior cutouts and restore edge-to-edge when bars hide",()=>{
  const vm=require("vm"),style={},attrs=new Set(),listeners={};
  const ctx={innerWidth:390,innerHeight:867,window:{addEventListener:(k,f)=>listeners[k]=f},
    document:{documentElement:{style:{setProperty:(k,v)=>style[k]=v},
      toggleAttribute:(name,on)=>on?attrs.add(name):attrs.delete(name)}}};
  vm.runInNewContext(fs.readFileSync(path.join(root,"web/insets.js"),"utf8"),ctx);
  ctx.window.nqInsets(40,0,0,0,180,210,0);
  assert(attrs.has("data-split"));
  ctx.innerWidth=867;ctx.innerHeight=390;listeners.resize();
  assert(!attrs.has("data-camera"));
  ctx.window.nqInsets(0,0,40,0,0,0,0);
  assert.strictEqual(style["--sal"],"40px");
  ctx.innerWidth=390;ctx.innerHeight=867;
  ctx.window.nqInsets(40,48,0,0,180,210,24);
  assert.strictEqual(style["--sab"],"48px");assert(!attrs.has("data-split"));
  ctx.window.nqInsets(40,0,0,0,180,210,0);
  assert.strictEqual(style["--sab"],"0px");assert(attrs.has("data-split"));
  ctx.window.nqInsets(0,0,0,0,0,0,0);
  assert(!attrs.has("data-camera"));assert.strictEqual(style["--camera-before"],"0px");
});
check("reset clears a resumable campaign without clearing a different mode",()=>{
  const close=html.slice(html.indexOf("function endCampaignSession("),html.indexOf("function renderHome("));
  const reset=new Function("G","campaign",close+";endCampaignSession();");
  const game={mode:"campaign",lastMode:"campaign",over:false,guesses:[3],input:"4"},c={level:19};
  reset(game,c);assert(game.over);assert.strictEqual(game.lastMode,null);assert.strictEqual(c.level,null);
  const duel={mode:"duel",over:false,guesses:[1]};
  reset(duel,c);assert.deepStrictEqual(duel,{mode:"duel",over:false,guesses:[1]});
});

check("keypad distinguishes Delete and Clear and ignores input during the AI turn",()=>{
  const game={mode:"classic",input:""};
  const src=html.slice(html.indexOf("function addKey("),html.indexOf("function proxOf("));
  const key=new Function("G","settings","cfg","setInput","beep",src+";return addKey;")(
    game,{anim:false},()=>({max:1000}),v=>game.input=v,()=>{});
  for(const digit of "12345")key(digit);
  assert.strictEqual(game.input,"1234");
  key("back");assert.strictEqual(game.input,"123");
  key("clear");assert.strictEqual(game.input,"");
  game.mode="reverse";game.revPhase="guess";key("5");assert.strictEqual(game.input,"");
  game.revPhase="set";key("6");assert.strictEqual(game.input,"6");
  game.paused=true;key("back");assert.strictEqual(game.input,"6");
});

console.log("\nAll " + passed + " tests passed.");
