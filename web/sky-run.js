// The rules have no DOM or clock dependencies. A board gets one secret per round.
const SkyRules = {
  duration: 45000,
  start() {
    return {score:0, cleared:0, moves:0, chain:1, peak:1, lastGain:0, ready:false};
  },
  deal(run, random = Math.random) {
    run.side = run.cleared < 2 ? 3 : run.cleared < 5 ? 4 : 5;
    run.low = 1;
    run.high = run.side * run.side;
    run.secret = 1 + Math.floor(random() * run.high);
    run.moves = 0;
    run.ready = true;
  },
  pick(run, tile) {
    if (!run.ready || !Number.isInteger(tile) || tile < run.low || tile > run.high) return;
    run.moves++;
    if (tile < run.secret) {
      run.low = tile + 1;
      return "higher";
    }
    if (tile > run.secret) {
      run.high = tile - 1;
      return "lower";
    }
    run.ready = false;
    run.cleared++;
    const quick = run.moves <= 3;
    if (!quick) run.chain = 1;
    run.lastGain = Math.max(20, 110 - 10 * run.moves) * run.chain;
    run.score += run.lastGain;
    run.peak = Math.max(run.peak, run.chain);
    if (quick) run.chain = Math.min(4, run.chain + 1);
    return "hit";
  },
  rewards(run) {
    return {coins:Math.min(run.cleared * 3, 60), xp:Math.min(run.cleared * 4, 80)};
  }
};

if (typeof module !== "undefined" && module.exports) module.exports = SkyRules;

const skyRun = typeof document !== "undefined" && (function() {
  const panel = $("skyPrompt"), board = $("skyBoard");
  let run, phase = "off", remaining, deadline, nextDeal, frame;
  function prompt(title, detail, action) {
    $("skyPause").disabled = true;
    $("skyHeadline").textContent = title;
    $("skyDetail").textContent = detail;
    $("skyBest").textContent = "Personal best · "+(player.bestSky || 0);
    $("skyStart").textContent = action;
    $("skyExit").textContent = phase === "paused" ? "Quit run" : "Back home";
    board.parentElement.classList.add("prompting");
    panel.hidden = false;
    $("skyStart").focus({preventScroll:true});
  }
  function status() {
    $("skyScore").textContent = run.score;
    $("skyChain").textContent = "×"+run.chain;
    $("skyCall").textContent = "Find star "+(run.cleared+1);
    $("skyNote").textContent = "Tap a number between "+run.low+" and "+run.high+".";
  }
  function deal() {
    SkyRules.deal(run);
    status();
    board.style.setProperty("--side",run.side);
    const tiles = document.createDocumentFragment();
    for (let n=1; n<=run.high; n++) {
      const tile = document.createElement("button");
      tile.textContent = n;
      tile.dataset.tile = n;
      tile.style.setProperty("--delay", (n%run.side + Math.floor((n-1)/run.side))*13+"ms");
      tiles.appendChild(tile);
    }
    board.replaceChildren(tiles);
    focusMiddle();
  }
  function focusMiddle() {
    if ($("screen-sky").matches(":focus-within") || document.activeElement===document.body)
      board.children[Math.floor((run.low+run.high)/2)-1].focus({preventScroll:true});
  }
  function clock() {
    const seconds = Math.ceil(remaining/1000);
    const time = $("skyTime");
    if (time.textContent !== seconds+"s") {
      time.textContent = seconds+"s";
      time.classList.toggle("urgent",seconds<=8);
    }
    setBar($("skyBar"),remaining/SkyRules.duration);
  }
  function tick() {
    if (phase !== "running") return;
    const now = performance.now();
    remaining = Math.max(0,deadline-now);
    clock();
    if (!remaining) return finish();
    if (!run.ready && now>=nextDeal) deal();
    frame = requestAnimationFrame(tick);
  }
  function begin() {
    if (phase==="running" || phase==="off") return;
    if (phase!=="paused") {
      run = SkyRules.start();
      remaining = SkyRules.duration;
      deal();
    } else if (!run.ready) deal();
    phase="running";
    board.parentElement.classList.remove("prompting");
    panel.hidden=true;
    $("skyPause").disabled=false;
    deadline=performance.now()+remaining;
    beep(800,.09);
    focusMiddle();
    tick();
  }
  function pause() {
    if (phase!=="running") return;
    remaining=Math.max(0,deadline-performance.now());
    if (!remaining) return finish();
    phase="paused";
    cancelAnimationFrame(frame);
    prompt("Paused",run.score+" points · "+Math.ceil(remaining/1000)+" seconds left. Your board is waiting.","Resume");
  }
  function finish() {
    if (phase!=="running") return;
    phase="over";
    cancelAnimationFrame(frame);
    const best=run.score>(player.bestSky||0);
    const prize=SkyRules.rewards(run);
    if (run.cleared) {
      if (best) player.bestSky=run.score;
      player.coins+=prize.coins;
      addXP(prize.xp);
      if (settings.anim && settings.confetti) launchConfetti();
      winJingle();
    }
    prompt(best?"New best!":run.score+" points",
      run.cleared ? run.score+" points · "+run.cleared+(run.cleared===1?" star":" stars")+" · Best chain ×"+run.peak+
        "\n+"+prize.coins+" coins   +"+prize.xp+" XP" : "Try the middle tile first. It rules out half the board.",
      "Run again");
  }
  function pick(tile) {
    if (phase!=="running" || !run.ready) return;
    if (performance.now()>=deadline) return finish();
    const n=Number(tile.dataset.tile), result=SkyRules.pick(run,n);
    if (!result) return;
    if (result==="hit") {
      nextDeal=performance.now()+430;
      tile.classList.add("hit");
      tile.innerHTML='<i class="sprite comet"></i>';
      $("skyScore").textContent=run.score;
      $("skyChain").textContent="×"+run.chain;
      $("skyCall").textContent="+"+run.lastGain+" points!";
      $("skyNote").textContent=run.moves<=3?"Chain charged · ×"+run.chain:"Star found in "+run.moves+" taps";
      buzz(45);beep(980,.14,"triangle");
    } else {
      for (const cell of board.children) {
        const value=Number(cell.dataset.tile);
        if (value<run.low || value>run.high) cell.disabled=true;
      }
      $("skyCall").textContent=(result==="higher"?"↑ Higher than ":"↓ Lower than ")+n;
      $("skyNote").textContent=run.low===run.high?"One tile left!":"Choose from "+run.low+" to "+run.high+".";
      focusMiddle();
      beep(result==="higher"?560:370,.07);
    }
  }
  board.addEventListener("click",function(e) {
    const tile=e.target.closest("[data-tile]");
    if (tile) pick(tile);
  });
  function back() {
    if (phase==="running") pause();
    else showScreen("home");
  }
  $("skyPause").addEventListener("click",pause);
  $("skyHome").addEventListener("click",back);
  $("skyExit").addEventListener("click",()=>showScreen("home"));
  $("skyStart").addEventListener("click",begin);
  document.addEventListener("visibilitychange",()=>{if (document.hidden) pause();});
  document.addEventListener("keydown",function(e) {
    if (e.defaultPrevented || phase==="off" || document.querySelector(".overlay.show")) return;
    if (e.repeat && (e.key==="Enter" || e.key==="Escape")) {e.preventDefault();return;}
    if (e.key==="Escape") {e.preventDefault();back();return;}
    if (phase!=="running" || !run.ready) return;
    const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-run.side,ArrowDown:run.side}[e.key];
    if (step && e.target.dataset.tile) {
      e.preventDefault();
      const target=Math.min(run.high,Math.max(run.low,+e.target.dataset.tile+step));
      board.children[target-1].focus();
    }
  });
  return {
    open() {
      phase="intro";
      run=SkyRules.start();
      remaining=SkyRules.duration;
      board.replaceChildren();
      clock();status();
      prompt("Sky Run","Find as many hidden stars as you can in 45 seconds. Follow higher or lower hints. Solve in 3 taps or less to build a chain up to ×4.","Start run");
    },
    leave(){cancelAnimationFrame(frame);phase="off";},
    back
  };
})();
