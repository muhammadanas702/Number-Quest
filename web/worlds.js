// A single playable island is mounted at a time, including when a save changes.
const {worlds,levelConfig}=ArcadeRules;
function worldOf(n){return ArcadeRules.worldOf(n).n;}
let chapter=1;
function scenery(w){
  const sheet=["meadows","dreams","heights"][Math.floor(w.art/4)];
  return '--scene:url(assets/worlds/'+sheet+'.webp);--sx:'+(w.art%2?99:1)+'%;--sy:'+(w.art%4>=2?99:1)+'%';
}
function islandStats(w){
  let stars=0,cleared=0;
  for(let n=w.from;n<=w.to;n++){
    if(campaign.stars[n])cleared++;
    stars+=campaign.stars[n]||0;
  }
  return {stars,cleared,complete:cleared===w.to-w.from+1};
}
function claimChest(){
  const w=worlds[chapter-1];
  if(meta.chests[chapter])return;
  if(!islandStats(w).complete){toast("Clear every level here to open the chest");return;}
  meta.chests[chapter]=true;
  player.coins+=w.coins;checkAch();updateHUD();renderLevels();persist();
  toast("Chest opened! +"+w.coins+" coins");beep(880,.15);
  if(settings.anim)launchConfetti();
}
function browseWorlds(){
  $("islandList").innerHTML=worlds.map(w=>{
    const s=islandStats(w);
    const label=campaign.unlocked<w.from?"Locked":s.complete&&!meta.chests[w.n]?"Claim chest":s.stars+" ★";
    return '<button data-world="'+w.n+'" aria-pressed="'+(chapter===w.n)+'"><i style="'+scenery(w)+'"></i>'+
      '<span>'+w.name+'<small>Levels '+w.from+' – '+w.to+'</small></span><em>'+label+'</em></button>';
  }).join("");
  $("islandsOverlay").classList.add("show");
  $("islandList").querySelector('[aria-pressed=true]').scrollIntoView({block:"nearest"});
}
function renderLevels(jump){
  if(jump===true)chapter=worldOf(campaign.unlocked);
  const w=worlds[chapter-1],s=islandStats(w),count=w.to-w.from+1;
  const cur=campaign.unlocked,locked=w.from>cur;
  $("levelProgress").textContent="World "+chapter+" / "+worlds.length+" · "+s.stars+" ★";
  $("worldName").textContent=w.name;
  $("worldPrev").disabled=chapter===1;
  $("worldNext").disabled=chapter===worlds.length;
  const field=$("levelWrap");
  field.style.cssText=scenery(w);
  const points=[],nodes=[];
  const x=[25,57,79,50,21,48,78,57,25,52];
  // On the short map, steps in the middle column need at least 44px between centers.
  const y=[89,85,75,68,58,49,39,30,20,11];
  for(let i=0;i<count;i++){
    const n=w.from+i,stars=campaign.stars[n]||0,boss=n===w.to,trial=ArcadeRules.trial(n);
    const status=n>cur?"locked":stars?"done":"here";
    const px=boss?(count===7?70:52):x[i],py=count===10?y[i]:89-i*77/(count-1);
    points.push([px,py]);
    const special=boss?"World boss":trial?({dash:"Comet Dash",link:"Gem Link",echo:"Echo Flip"})[trial.mode]:"";
    const icon=boss?'<i class="sprite ac-foe ac-foe'+ArcadeRules.worldBoss(n)+'"></i>':
      trial?'<i class="sprite ac-art ac-'+trial.mode+'"></i>':n>cur?'<svg class="art"><use href="#a-lock"/></svg>':"";
    nodes.push('<button class="step '+status+(boss?" final-step":"")+'" data-level="'+n+'" style="left:'+px+'%;top:'+py+'%" aria-label="Level '+n+' '+special+' '+(stars?stars+' stars':status)+'">'+
      icon+n+(stars?'<small>'+"★".repeat(stars)+'</small>':"")+'</button>');
  }
  function path(parts){
    return parts.map(([a,b],i)=>{
      if(!i)return 'M'+a+' '+b;
      const [last,prev]=parts[i-1],mid=(a+last)/2;
      return ' C'+mid+' '+prev+' '+mid+' '+b+' '+a+' '+b;
    }).join("");
  }
  const trail=path(points),opened=path(points.slice(0,Math.max(0,cur-w.from+1)));
  field.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="'+trail+'"/><path d="'+trail+'"/><path d="'+opened+'"/><path d="'+trail+'"/></svg>'+nodes.join("");
  const next=locked?cur:Math.min(cur,w.to);
  const t=ArcadeRules.trial(next);
  $("lvGo").dataset.level=next;
  $("lvGo").innerHTML=(locked?"Return to level ":s.complete?"Replay level ":"Play level ")+next+
    '<small>'+(locked?worlds[worldOf(cur)-1].name:next===w.to?"Boss battle":t?({dash:"Comet Dash",echo:"Echo Flip",link:"Gem Link"})[t.mode]:s.cleared+" / "+count+" cleared")+'</small>';
  $("claimIsland").disabled=!!meta.chests[chapter];
  $("claimIsland").classList.toggle("ready",s.complete&&!meta.chests[chapter]);
  $("islandPrize").textContent=meta.chests[chapter]?"Claimed":s.complete?"Claim "+w.coins:"+"+w.coins;
  renderRestore();
}
document.getElementById("screen-levels").addEventListener("click",e=>{
  const b=e.target.closest("button");
  if(!b)return;
  if(b.dataset.level){
    const n=+b.dataset.level;
    if(n>campaign.unlocked){toast("Clear level "+(n-1)+" first");beep(180,.12);return;}
    if(b.id==="lvGo"&&chapter>worldOf(n)){renderLevels(true);return;}
    startCampaign(n);return;
  }
  if(b.id==="allWorlds")browseWorlds();
  if(b.id==="claimIsland")claimChest();
  if(b.id==="worldNext"||b.id==="worldPrev"){
    chapter+=b.id==="worldNext"?1:-1;
    renderLevels();beep(440,.05);
  }
});
document.getElementById("islandList").addEventListener("click",e=>{
  const b=e.target.closest("[data-world]");
  if(!b)return;
  chapter=+b.dataset.world;renderLevels();$("islandsOverlay").classList.remove("show");
});
