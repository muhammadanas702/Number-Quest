// Arcade Odyssey. One scene is active at a time. Only Dash and Echo use a clock.
const arcade = (() => {
  const R=ArcadeRules, ids=R.modes, names={
    raid:"Dragon Raid",dash:"Comet Dash",link:"Gem Link",echo:"Echo Flip",mix:"Daily Mix",vs:"Versus"
  };
  const tips={
    raid:"Match the target with 2 or 3 cards. Red swords hit harder. Blue shields block 5 each. A knockout stops the counterattack.",
    dash:"Tap a lane or use ← → to fly through the right number. Catch gold rings for +35. Five correct gates charge a shield.",
    link:"Drag across matching numbers, even diagonally. Release to fuse. Link 5 or more to blast a row and column. You can also tap gems, then Fuse.",
    echo:"Watch the glowing keys, then copy the order. Every third wave goes backwards. Two mistakes end the run.",
    mix:"Three short rounds. Everyone gets today’s same starting challenges. Score 650 for a 75-coin bonus once today.",
    vs:"Two players, one device. Pick a game and pass it over after your turn. Both players get the same challenge. Highest score wins."
  };
  const ru={
    raid:"2 ya 3 cards mila ke target banao. Talwar se zyada damage hota hai, shield 5 damage rokti hai.",
    dash:"Sahi number wali lane pe tap karo. Gold rings se 35 points aur 5 sahi gates se shield milti hai.",
    link:"Same numbers ko drag karke joro. Diagonal bhi chalta hai! 5 ya zyada joro to row aur column clear honge.",
    echo:"Lights ka order yaad karo aur repeat karo. Har teesri wave mein ulta order chahiye.",
    mix:"Roz 3 short games milti hain. 650 points par din mein aik dafa 75 bonus coins milte hain.",
    vs:"Aik phone par 2 players baari baari same challenge khelo. Zyada score wala jeetay ga."
  };
  function guide(q,roman) {
    const patterns={raid:/dragon|raid/i,dash:/comet|dash/i,link:/gem/i,echo:/echo/i,mix:/mix/i,vs:/versus/i};
    const k=Object.keys(patterns).find(id=>patterns[id].test(q));
    if(k) return names[k]+" — "+(roman?ru:tips)[k];
    return roman?"Home pe Arcade mein Dragon Raid, Comet Dash, Gem Link, Echo Flip, Daily Mix aur Versus hain. Purane modes ke liye cards swipe karo. Kisi bhi game ka naam likh ke tips lo!":
      "Try Dragon Raid for battles, Comet Dash for speed, Gem Link for chains or Echo Flip for memory. Daily Mix changes every day. Play Versus with a friend on one device. Swipe the cards for the other modes. Ask me about any game!";
  }
  const panel=$("acPanel"), stage=$("acStage"), menu=$("acMenu"), play=$("acPlay"), note=$("acNotice");
  const art=k=>'<i aria-hidden="true" class="sprite ac-art ac-'+k+'"></i>';
  const fighter=k=>'<i aria-hidden="true" class="sprite ac-foe ac-'+k+'"></i>';
  const button=(id,title,style="btn-teal")=>'<button type="button" class="btn '+style+'" data-act="'+id+'">'+title+'</button>';
  const medal=(k,score)=>{
    const n=R.stars(k,score);
    return '<span class="ac-stars" aria-label="'+n+' of 3 stars">'+"★".repeat(n)+'<span>'+"★".repeat(3-n)+'</span></span>';
  };
  const goals=(k,score)=>{
    const next=R.medals[k].find(n=>n>score);
    return medal(k,score)+'<small>'+(next?'Next star at '+next.toLocaleString():'All stars earned!')+'</small>';
  };
  function cabinet(){
    const a=R.read(player.arcade);
    $("acCabinet").innerHTML='<h3>Arcade stars <span>'+R.trophyCount(a)+' / 15</span></h3><p>'+(R.trophyCount(a)>=5?'Prism engines unlocked in Comet Dash!':'Earn 5 stars for prism engines in Comet Dash.')+'</p>'+
      Object.keys(a.best).map(k=>'<button data-arcade="'+k+'">'+art(k)+'<b>'+names[k]+'</b>'+medal(k,a.best[k])+'<span>'+a.best[k]+' ›</span></button>').join("");
  }
  function dateKey(){
    const d=new Date();
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
  }
  function home(){
    const a=R.read(player.arcade);
    for(const el of $("arcadeDeck").querySelectorAll("[data-arcade]")){
      const k=el.dataset.arcade;
      let badge=el.querySelector(".ac-pin");
      if(!badge){badge=document.createElement("span");badge.className="ac-pin";el.appendChild(badge);}
      const count=k==="vs"?0:R.stars(k,a.best[k]);
      badge.textContent=k==="mix"&&(a.date!==dateKey()||a.daily<650)?"+75":k==="vs"?"2P":"★".repeat(count);
      badge.hidden=!badge.textContent;
    }
  }
  let kind,mode,phase="off",seed,sessionDate,queue,round,total,state,results,seat,first,summary;
  let frame=0,elapsed=0,stamp=0,wait=0,after=null,drag=null,busy=false;
  function stop(){
    cancelAnimationFrame(frame);frame=0;stamp=0;drag=null;
  }
  function leave(){
    stop();phase="off";state=null;after=null;home();
    menu.innerHTML="";stage.innerHTML="";
  }
  function title(main,tag){
    $("acName").textContent=main;
    $("acTag").textContent=tag;
  }
  function show(type,html) {
    stop();phase=type;
    play.hidden=true;menu.hidden=false;
    $("acPause").style.visibility="hidden";
    menu.innerHTML=html+(["ready","between","draft","pass"].includes(type)?'<button class="btn btn-outline" id="acQuit" data-act="home" hidden>Quit run</button>':"");
    menu.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  function showGame(){
    phase="play";play.hidden=false;menu.hidden=true;
    $("acPause").style.visibility="visible";
    window.scrollTo(0,0);
    if(after||mode==="dash"||mode==="echo") resumeClock();
  }
  let stageLevel=0;
  function campaignFight(lv){
    stageLevel=lv;
    const trial=R.trial(lv);
    kind=trial?"trial":"boss";mode=trial?trial.mode:"raid";queue=[mode];
    showScreen("arcade");
    panel.dataset.game=mode;
    if(trial){
      title(names[mode],"Level "+lv+" · Trial");
      show("intro",art(mode)+'<h3>Score '+trial.target+' points</h3><p>'+tips[mode]+'</p><strong>'+trial.gold+' points for 3 stars</strong>'+
        button("begin","Start trial")+button("map","Back to Map","btn-outline"));
      return;
    }
    const index=R.worldBoss(lv);
    title(R.foes[index].name,"Level "+lv+" · World boss");
    show("intro",fighter("foe"+index)+'<h3>Defend the island!</h3><p>'+tips.raid+'</p><strong>Win with 8+ HP for 3 stars</strong>'+
      button("begin","Battle")+button("map","Back to Map","btn-outline"));
  }
  function finishCampaign(){
    const trial=R.trial(stageLevel);
    const count=trial?R.clearTrial(campaign,stageLevel,state.score):R.clearBoss(campaign,stageLevel,state.hp);
    title("Level "+stageLevel,trial?names[mode]:"World boss");
    const coins=count?20+Math.min(50,stageLevel)*2:0;
    if(count){
      player.coins+=coins;addXP(20+stageLevel);checkAch();updateHUD();
      dayMark();renderLevels();renderHome();persist();
      questEvent({won:true,mode:"campaign",used:trial?undefined:state.turn});
      celebrate(true);
    }else{beep(170,.22);buzz(85);}
    const last=stageLevel===R.limit;
    const text=count?(last?"Campaign complete!":trial?"Trial cleared!":"Island saved!"):trial?"So close!":"Try another hand";
    const info=trial?(state.score+" / "+trial.target+" pts"+(count?" · +"+coins+" coins":" · Try the same course again")):count?("+"+coins+" coins · +"+(20+stageLevel)+" XP · "+state.hp+" HP left"):"Use a blue shield card before a big attack.";
    show("results",(trial?art(mode):fighter(count?"hero":"foe"+state.boss))+'<h3>'+text+'</h3><p>'+info+'</p>'+
      '<span class="ac-stars">'+"★".repeat(count)+'<span>'+"★".repeat(3-count)+'</span></span>'+
      (count&&!last?button("next","Level "+(stageLevel+1)):"")+button("replay",count?"Play again":"Retry",count&&!last?"btn-outline":"btn-teal")+
      button("map","Map","btn-outline"));
  }
  function intro(k){
    showScreen("arcade");
    kind=k;mode=k;seat=0;first=0;round=0;total=0;results=[];
    sessionDate=dateKey();
    queue=k==="mix"?R.daily(sessionDate):[k];
    panel.dataset.game=k;
    const a=R.read(player.arcade), best=a.best[k];
    title(names[k],"Arcade");
    if(k==="vs") {
      show("intro",art(k)+'<h3>Pass &amp; play</h3><p>'+tips.vs+'</p><div class="ac-picks">'+
        ids.map(id=>'<button data-versus="'+id+'">'+art(id)+names[id]+'</button>').join("")+'</div>');
      return;
    }
    const lineup=queue.map(id=>'<div>'+art(id)+'<small>'+names[id]+'</small></div>').join("");
    const todayScore=a.date===sessionDate?a.daily:0;
    const detail=k==="mix"?(todayScore>=650?"Bonus claimed · ":"")+"Today’s best · "+todayScore:"Personal best · "+best;
    const hook={raid:"Slay three bosses",dash:"Survive 24 gates",link:"15 moves. Go big!",echo:"Remember 10 waves",mix:"Today’s challenge"}[k];
    show("intro",(k==="mix"?'<div class="ac-lineup">'+lineup+'</div>':art(k))+'<h3>'+hook+'</h3><p>'+tips[k]+'</p>'+
      '<div class="ac-record"><b>'+detail+'</b>'+goals(k,best)+'</div>'+
      button("begin",k==="mix"?"Play Daily Mix":"Start game")+button("home","Back to Arcade","btn-outline"));
  }
  function announce(){
    mode=queue[round];
    const label=kind==="vs"?"Player "+(seat+1):"Stage "+(round+1)+" of 3";
    title(names[kind],label);
    panel.dataset.game=mode;
    show("ready",art(mode)+'<h3>'+names[mode]+'</h3><p>'+tips[mode]+'</p><strong>'+
      ({echo:"4 waves",dash:"9 gates",link:"6 moves",raid:"Defeat Frostbite"})[mode]+'</strong>'+
      button("start",label+" · Play"));
  }
  function begin(){
    if(kind==="mix" && sessionDate!==dateKey()){intro("mix");return;}
    seed=kind==="trial"?R.trial(stageLevel).seed:kind==="mix"?sessionDate:Date.now()+"-"+Math.random();
    round=0;total=0;results=[];seat=0;first=0;
    if(kind==="mix"||kind==="vs") announce();
    else start();
  }
  function start(){
    mode=queue[round];panel.dataset.game=mode;
    if(kind==="trial")title(names[mode],"Lv "+stageLevel+" · Goal "+R.trial(stageLevel).target);
    else if(kind!=="boss")title(names[mode],kind==="vs"?"Player "+(seat+1):kind==="mix"?"Daily Mix · "+(round+1)+" / 3":"Arcade");
    if(kind==="boss"){
      title(R.foes[R.worldBoss(stageLevel)].name,"Level "+stageLevel+" · World boss");
      state=R.raid(seed,true,R.worldBoss(stageLevel));
    }else state=R[mode](seed+"/"+mode,mode!==kind);
    elapsed=0;wait=0;after=null;busy=false;drag=null;
    note.textContent="";
    menu.innerHTML="";stage.innerHTML="";
    showGame();
    ({raid:drawRaid,link:drawLink,dash:drawDash,echo:drawEcho})[mode]();
    beep(660,.07,"triangle");
  }
  function pause(){
    if(phase!=="play")return;
    show("paused",art(mode)+'<h3>Paused</h3><p>'+tips[mode]+'</p>'+button("resume","Resume")+button("home","Quit run","btn-outline"));
  }
  function back(){
    if(phase==="play") pause();
    else if(phase==="paused") showGame();
    else if(phase==="ready"||phase==="between"||phase==="draft"||phase==="pass"){
      $("acQuit").hidden=!$("acQuit").hidden;
    } else showScreen("home");
  }
  function stats(a,b,c,d) {
    $("acStats").innerHTML='<div>'+a+'<b>'+b+'</b></div><div>Score<b>'+state.score+'</b></div><div>'+c+'<b>'+d+'</b></div>';
  }
  function say(msg,ok=true) {
    note.textContent=msg;
    note.classList.toggle("bad",!ok);
  }
  function pop(el) {
    if(!settings.anim||!el)return;
    el.classList.remove("ac-pop");void el.offsetWidth;el.classList.add("ac-pop");
  }
  function report() {
    const s=state;
    if(mode==="raid")return s.hp<=0?R.foes[s.boss].name+" won this time":s.kills+(s.kills===1?" boss":" bosses")+" down · "+s.hp+" HP left";
    if(mode==="dash")return s.hits+(s.hits===1?" gate":" gates")+" cleared · "+s.rings+(s.rings===1?" ring":" rings")+" · "+s.peak+" streak";
    if(mode==="echo")return s.cleared+" waves cleared"+(s.hp===0?" · Out of hearts":s.hp===2?" · Flawless finish!":" · All clear!");
    return "Longest link · "+s.peak+" gems";
  }
  function endRound(){
    if(phase!=="play")return;
    stop();
    if(kind==="boss"||kind==="trial")return finishCampaign();
    const score=state.score;
    total+=score;
    results.push({mode,score});
    if(kind==="vs"){
      if(!seat) {
        first=score;seat=1;
        title("Versus","Half-time");
        show("pass",art("vs")+'<h3>Pass the device</h3><p>Player 1 scored '+first+'. Player 2 gets the same starting board.</p>'+button("pass","Ready, Player 2?"));
        return;
      }
      title("Versus","Final scores");
      show("results",art("vs")+'<h3>'+(first===score?"It’s a tie!":"Player "+(first>score?1:2)+" wins!")+'</h3>'+
        '<div class="ac-duel"><b>Player 1<br>'+first+'</b><span>vs</span><b>Player 2<br>'+score+'</b></div>'+
        button("replay","Rematch")+button("choose","Change game","btn-outline")+button("home","Back to Arcade","btn-outline"));
      celebrate(true);return;
    }
    if(kind==="mix"&&round<2) {
      round++;
      show("between",art(mode)+'<h3>+'+score+' points</h3><p>'+report()+'</p><strong>'+total+' total · Next up, '+names[queue[round]]+'</strong>'+button("continue","Next stage"));
      return;
    }
    const reward=R.award(player.arcade,kind,total,sessionDate);
    player.arcade=reward.data;
    player.coins+=reward.coins;addXP(reward.xp);
    if(total>0){
      questEvent({mode:kind,arcade:true,points:total,won:total>=R.medals[kind][0]});
      if(total>=R.medals[kind][0]) dayMark();
      checkAch();updateHUD();
    }
    persist();
    const line=kind==="mix"?results.map(r=>names[r.mode]+" "+r.score).join(" · "):report();
    summary="Number Quest · "+names[kind]+(kind==="mix"?" ("+sessionDate+")":"")+" — "+total+" points! Can you beat it?";
    title(names[kind],kind==="mix"?"Daily results":"Run complete");
    const medals=R.trophyCount(player.arcade);
    if(medals>=5 && medals-reward.earned<5)toast("Prism engines unlocked in Comet Dash!");
    const extra=reward.bonus?'<strong>Includes today’s +75 bonus!</strong>':reward.earned?'<strong>+'+reward.earned+' new arcade star'+(reward.earned>1?'s':'')+'!</strong>':'';
    show("results",art(kind)+'<h3>'+(reward.record?"New best! ":"")+total+' pts</h3><p>'+line+'</p>'+
      '<div class="ac-record">'+goals(kind,total)+'<b>+'+reward.coins+' coins &nbsp; +'+reward.xp+' XP</b>'+extra+'</div>'+
      button("replay","Play again")+'<div class="ac-choices">'+button("share","Share","btn-outline")+button("home","Arcade","btn-outline")+'</div>');
    celebrate(reward.record||reward.earned);
  }
  function celebrate(big){
    if(big&&settings.anim&&settings.confetti)launchConfetti();
    if(big)winJingle();else beep(640,.1);
    buzz(65);
  }
  async function share(){
    try{
      if(navigator.share) await navigator.share({text:summary});
      else if(navigator.clipboard){await navigator.clipboard.writeText(summary);toast("Score copied!");}
      else window.prompt("Copy your score",summary);
    }catch(e){if(e.name!=="AbortError") window.prompt("Copy your score",summary);}
  }

  // Raid. A valid hand previews outgoing damage AND the cost of ending this turn.
  function drawRaid() {
    const s=state, foe=R.foes[s.boss];
    stats("Your HP",s.hp+"/"+s.maxHp,"Incoming",s.incoming);
    stage.innerHTML='<div class="ac-arena"><div>'+fighter("hero")+'<b>You</b></div><div class="ac-target"><small>MAKE</small><b>'+s.target+'</b></div><div>'+
      fighter("foe"+s.boss)+'<b>'+foe.name+'</b></div></div>'+
      '<div class="ac-bossbar"><i style="transform:scaleX('+s.enemy/foe.hp+')"></i><span>'+foe.name+' · '+s.enemy+' / '+foe.hp+' HP</span></div>'+
      '<div id="acCalc" aria-live="polite"></div><div class="ac-cards">'+s.cards.map((c,i)=>
        '<button data-card="'+i+'" class="'+(c.guard?"guard":"blade")+'" aria-label="'+c.n+(c.guard?" shield":" sword")+'">'+fighter(c.guard?"shield":"sword")+'<b>'+c.n+'</b></button>').join("")+
      '</div><button id="acStrike" class="btn btn-teal" data-act="strike">Strike</button>';
    calc();
    say("Red attacks · Blue blocks 5 · Match exactly");
  }
  function calc(){
    const s=state,p=R.preview(s);
    stage.querySelectorAll("[data-card]").forEach((b,i)=>b.setAttribute("aria-pressed",s.pick.includes(i)));
    const sum=s.pick.map(i=>s.cards[i].n).join(" + ");
    $("acCalc").textContent=p.exact?sum+" = "+s.target+" ✓":s.pick.length?sum+" = "+p.total+" / "+s.target:"Pick cards to make "+s.target;
    $("acCalc").classList.toggle("match",p.exact);
    $("acStrike").disabled=!p.exact;
    $("acStrike").textContent=p.exact?"Strike "+p.hit+" · Take "+p.hurt:
      p.total>s.target||s.pick.length===3?"Tap a card to undo":"Strike";
  }
  function chooseCard(i){
    if(busy)return;
    say("Red attacks · Blue blocks 5 · Match exactly");
    R.select(state,i);calc();
    beep(360+state.pick.length*100,.06);
    if(state.pick.length===3&&!R.preview(state).exact)say("Tap a selected card to take it back.",false);
  }
  function attack(){
    if(busy)return;
    const foe=R.foes[state.boss];
    const a=R.strike(state);
    if(!a)return;
    busy=true;
    stage.querySelector(".ac-arena").classList.add("strike");
    $("acStrike").disabled=true;
    setBar(stage.querySelector(".ac-bossbar i"),state.enemy/foe.hp);
    stage.querySelector(".ac-bossbar span").textContent=state.enemy?foe.name+" · "+state.enemy+" HP":foe.name+" defeated!";
    say("−"+a.hit+" to "+foe.name+(a.hurt?" · You took "+a.hurt:" · No damage taken!"));
    beep(145,.11,"triangle");buzz(40);
    laterScene(530,()=>{
      busy=false;
      if(state.done)return endRound();
      if(state.draft){
        show("draft",fighter("hero")+'<h3>'+foe.name+' defeated!</h3><p>'+state.hp+' HP left · Choose an upgrade before '+R.foes[state.boss+1].name+'.</p>'+
          button("power","Flame · +3 damage","btn-amber")+button("armor","Armor · Block 2 each turn","btn-teal")+
          (state.hp<20?button("heal","Potion · Restore up to 9 HP","btn-outline"):""));
      } else {
        drawRaid();
        say("Dealt "+a.hit+" · Took "+a.hurt+" · Next attack "+state.incoming);
      }
    });
  }

  // Gem Link. A short tap builds the same path that a continuous drag does.
  function drawLink(effect){
    const s=state;
    stats("Moves",s.left,"Best link",s.peak);
    stage.innerHTML='<div class="ac-board" id="acGems">'+s.cells.map((v,i)=>
      '<button class="ac-gem gem-'+v+'" data-gem="'+i+'" style="--drop:'+(-(effect?.drops[i]||0)*105)+'%" aria-label="Gem '+v+', row '+(1+Math.floor(i/5))+', column '+(1+i%5)+'">'+v+'</button>').join("")+
      '<svg viewBox="0 0 100 100" aria-hidden="true"><polyline id="acLine"/></svg></div>'+
      '<div class="ac-choices">'+button("reset","Clear","btn-outline")+button("fuse","Fuse")+'</div>';
    refreshPath();
    say(effect?(effect.blast?"Cross blast! ":"")+"+"+effect.gain+" points":"Link 2+ matching gems · 5+ blasts a cross");
  }
  function refreshPath(){
    const s=state,gain=R.linkValue(s),fuseBtn=stage.querySelector("[data-act=fuse]");
    fuseBtn.disabled=!gain;
    fuseBtn.textContent=gain?"Fuse +"+gain:"Fuse";
    $("acLine").setAttribute("points",s.path.map(i=>(i%5*20+10)+","+(Math.floor(i/5)*20+10)).join(" "));
    stage.querySelectorAll("[data-gem]").forEach((b,i)=>b.setAttribute("aria-pressed",s.path.includes(i)));
  }
  function addGem(i,tap){
    const s=state;
    if(tap&&s.path.length&&i===s.path[s.path.length-1]){
      if(s.path.length>1)return fuse();
      s.path=[];
    }else if(!R.extend(s,i)){
      if(!tap)return;
      s.path=[i];
    }
    beep(Math.min(1240,370+s.path.length*68),.06,"triangle");
    refreshPath();
    say(s.path.length>=5?"Cross blast armed!":s.path.length>1?"Release or tap Fuse · +"+R.linkValue(s):"Add a matching neighbor, even diagonally.");
  }
  function fuse(){
    const effect=R.fuse(state);
    if(!effect)return;
    drag=null;
    beep(effect.blast?1040:660,.13);buzz(effect.blast?65:20);
    if(state.done)return endRound();
    drawLink(effect);pop($("acStats").children[1]);
  }
  function trackGem(e){
    if(!drag||e.pointerId!==drag.id)return;
    const b=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-gem]");
    if(!b||drag.last===b)return;
    drag.last=b;drag.moved=true;
    addGem(Number(b.dataset.gem),false);
  }
  stage.addEventListener("pointermove",trackGem);
  stage.addEventListener("pointercancel",()=>{drag=null;});
  stage.addEventListener("pointerup",e=>{
    if(!drag||e.pointerId!==drag.id)return;
    if(drag.moved&&state.path.length>1) fuse();
    drag=null;
  });
  stage.addEventListener("pointerdown",e=>{
    if(phase!=="play"||!e.isPrimary||e.button!==0)return;
    const gem=e.target.closest("[data-gem]");
    if(gem){
      const old=state.left;
      addGem(+gem.dataset.gem,true);
      if(old===state.left){
        drag={id:e.pointerId,last:gem,moved:false};
        stage.setPointerCapture(e.pointerId);
      }
    }
    const lane=e.target.closest("[data-lane]");
    if(lane) steer(+lane.dataset.lane);
  });

  // Comet Dash. Lane switches are instantaneous for scoring, with a short visual lean.
  function drawDash() {
    stage.innerHTML='<div class="ac-flight">'+
      [0,1,2].map(i=>'<button data-lane="'+i+'"><span class="ac-gate"></span><small>'+(i+1)+'</small></button>').join("")+
      '<i class="ac-ring" aria-hidden="true"></i><div class="ac-ship">'+art("dash")+'</div></div>';
    stage.querySelector(".ac-flight").classList.toggle("prism",R.trophyCount(R.read(player.arcade))>=5||secret);
    steer(1);setGate();say("Tap a lane or use ← → · Catch gold rings");
  }
  function steer(i){
    state.lane=Math.max(0,Math.min(2,i));
    const el=stage.querySelector(".ac-flight");
    el.style.setProperty("--lane",state.lane);
    el.querySelectorAll("[data-lane]").forEach((b,j)=>b.setAttribute("aria-pressed",j===state.lane));
  }
  function setGate() {
    const s=state;
    stats("Lives","♥".repeat(s.hp)+(s.shield?" ◆":""),"Gate",(s.round+1)+"/"+s.limit);
    const fly=stage.querySelector(".ac-flight");
    fly.classList.toggle("shielded",s.shield);
    stage.querySelectorAll("[data-lane]").forEach((b,i)=>{
      b.firstElementChild.textContent=s.vals[i];
      b.setAttribute("aria-label","Lane "+(i+1)+" · "+s.vals[i]);
    });
    const ring=stage.querySelector(".ac-ring");
    ring.hidden=s.ring<0;
    ring.style.left=((s.ring+.5)*100/3)+"%";
    fly.style.setProperty("--fall",0);
    if(!$("acRule")) stage.insertAdjacentHTML("afterbegin",'<h3 id="acRule"></h3>');
    $("acRule").textContent=s.rule<4?"Pick "+s.label.toLowerCase():"Solve "+s.label;
  }
  function flyTick(){
    const s=state,progress=Math.min(1,elapsed/s.period);
    const flight=stage.querySelector(".ac-flight");
    flight.style.setProperty("--fall",progress.toFixed(4));
    if(s.ring>=0&&progress>=.48){
      if(progress<.64&&R.ring(s)){
        stage.querySelector(".ac-ring").hidden=true;say("Ring +35 · Get back to the gate!");
        beep(1120,.08);
      }else if(progress>=.64){s.ring=-1;stage.querySelector(".ac-ring").hidden=true;}
    }
    if(progress<1)return;
    elapsed=0;
    const r=R.pass(s);
    if(r.ok){
      say((s.streak%5===0?"Shield charged! ":"Perfect! ")+s.streak+" in a row");
      beep(550+s.streak*18,.11);
    }else{
      say((r.guard?"Shield saved you! ":"−1 life · ")+"Answer "+r.answer,false);
      beep(150,.16,"triangle");buzz(60);
    }
    if(s.done)return endRound();
    setGate();pop($("acStats").children[r.ok?1:0]);
  }

  // Echo Flip. A miss replays the same pattern. Visual pulses work with sound off.
  let shown,watching;
  const tones=[297,343,392,458,509,566,647,734,820];
  function drawEcho(){
    const s=state;
    stats("Lives","♥".repeat(s.hp),"Wave",s.wave+" / "+s.limit);
    stage.innerHTML='<div class="ac-tutor">'+art("echo")+'<div><h3 id="acRule">Watch!</h3><b>'+
      (s.reverse?"Remember in reverse":"Repeat in order")+'</b></div></div>'+
      '<div class="ac-pads">'+tones.map((_,i)=>'<button data-keypad="'+i+'" disabled>'+(i+1)+'</button>').join("")+'</div>'+
      '<div class="ac-dots">'+s.seq.map(()=>'<i></i>').join("")+'</div>';
    watching=true;shown=-1;elapsed=0;
    say(s.reverse?"Reverse wave! Last light goes first.":"Watch the pattern, then tap it back.");
  }
  function echoTick(){
    if(!watching)return;
    const s=state,t=elapsed-700;
    if(t<0)return;
    const idx=Math.floor(t/s.step);
    if(idx===shown)return;
    shown=idx;
    const keys=stage.querySelectorAll("[data-keypad]");
    keys.forEach(b=>b.classList.remove("lit"));
    if(idx>=s.seq.length){
      watching=false;
      $("acRule").textContent=s.reverse?"Now backwards!":"Your turn!";
      keys.forEach(b=>b.disabled=false);
      say(s.reverse?"Repeat from last to first.":"Repeat from first to last.");
      return;
    }
    const key=s.seq[idx];
    keys[key].classList.add("lit");
    beep(tones[key],.15,"triangle");
  }
  function tapEcho(i){
    if(watching||busy)return;
    const s=state,cursor=s.cursor, r=R.repeat(s,i);
    if(!r)return;
    const keys=stage.querySelectorAll("[data-keypad]");
    if(r.ok){
      stage.querySelector(".ac-dots").children[cursor].classList.add("filled");
      beep(tones[i],.1,"triangle");
      pop(keys[i]);
      if(!r.clear)return;
      say("Wave clear! +"+(100+s.cleared*20+(s.cleared%3===0?60:0)));
    } else {
      keys[i].classList.add("miss");
      keys[r.answer].classList.add("lit");
      beep(155,.17);buzz(50);
      say("Needed "+(r.answer+1)+(s.hp?" · Watch it again!":""),false);
    }
    busy=true;
    laterScene(r.ok?550:950,()=>{
      busy=false;
      if(s.done)endRound();else drawEcho();
    });
  }
  // Active time only. Capping a single frame prevents a suspended WebView
  // from skipping an entire gate or memory sequence during a long stall.
  function tick(now){
    frame=0;
    if(phase!=="play")return;
    const delta=stamp?Math.max(0,Math.min(100,now-stamp)):0;
    stamp=now;
    if(after){
      wait-=delta;
      if(wait<=0){const fn=after;after=null;fn();}
    }else{
      elapsed+=delta;
      if(mode==="dash")flyTick();
      if(mode==="echo")echoTick();
    }
    if(phase==="play" && (after||mode==="dash"||mode==="echo"&&watching))
      frame=requestAnimationFrame(tick);
  }
  function resumeClock(){if(!frame){stamp=0;frame=requestAnimationFrame(tick);}}
  function laterScene(ms,fn){wait=ms;after=fn;resumeClock();}
  let secret=false;
  let code="";
  const actions={
    begin,start,next:()=>startCampaign(stageLevel+1),map:()=>showScreen("levels"),home:()=>showScreen("home"),resume:showGame,pass:announce,continue:announce,
    replay:()=>kind==="mix"&&dateKey()!==sessionDate?intro("mix"):begin(),
    choose:()=>intro("vs"),share,strike:attack,fuse,
    reset:()=>{state.path=[];refreshPath();say("Pick a fresh chain.");}
  };
  document.addEventListener("click",e=>{
    const b=e.target.closest("[data-arcade]");
    if(b)intro(b.dataset.arcade);
  });
  panel.addEventListener("click",e=>{
    const b=e.target.closest("button");
    if(!b||b.disabled||b.closest("[hidden]"))return;
    const d=b.dataset;
    if(d.versus){queue=[d.versus];begin();return;}
    if(d.act){
      if(phase==="draft"&&["power","heal","armor"].includes(d.act)){
        R.upgrade(state,d.act);showGame();drawRaid();return;
      }
      if(Object.hasOwnProperty.call(actions,d.act))actions[d.act]();
      return;
    }
    if(phase!=="play")return;
    if(d.card!=null)chooseCard(+d.card);
    if(d.keypad!=null)tapEcho(+d.keypad);
    if(d.gem!=null && !e.detail)addGem(+d.gem,true);
    if(d.lane!=null && !e.detail)steer(+d.lane);
  });
  $("acHome").addEventListener("click",back);
  $("acPause").addEventListener("click",pause);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();});
  document.addEventListener("keydown",e=>{
    if(e.defaultPrevented||document.querySelector(".overlay.show")||e.altKey||e.metaKey||e.ctrlKey)return;
    if(phase==="off"){
      if($("screen-home").classList.contains("active") && /^[a-z]$/i.test(e.key)){
        code=(code+e.key.toUpperCase()).slice(-5);
        if(code==="ANASX"){secret=!secret;toast(secret?"Prism engines online! Try Comet Dash.":"Standard engines online");beep(985,.15);}
      }
      return;
    }
    if(e.key==="Escape"&&!e.repeat){e.preventDefault();back();return;}
    if(phase!=="play")return;
    const i=Number(e.key)-1;
    if(e.repeat && (i>=0||e.key==="Enter")){e.preventDefault();return;}
    if(e.key.toLowerCase()==="p"&&!e.repeat)pause();
    else if(mode==="dash"){
      if(e.key==="ArrowRight"||e.key==="ArrowLeft"){
        e.preventDefault();steer(state.lane+(e.key==="ArrowRight"?1:-1));
      }else if(i>=0&&i<3)steer(i);
    }else if(mode==="echo"&&i>=0&&i<9)tapEcho(i);
    else if(mode==="raid"){
      if(i>=0&&i<5)chooseCard(i);
      else if(e.key==="Enter"&&!e.target.closest("#acHome,#acPause")){e.preventDefault();attack();}
    }
  });
  home();
  return {leave,back,cabinet,guide,home,campaignFight};
})();
window.arcadeReady=true;
