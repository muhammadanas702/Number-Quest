// Deterministic rounds. The browser supplies the clock and actions, never the answers.
const ArcadeRules = (() => {
  const modes = ["raid","dash","link","echo"];
  const medals = {
    raid:[500,1100,1700], dash:[600,1450,2350],
    link:[800,1700,3000], echo:[400,950,1650], mix:[650,1450,2100]
  };
  const stars = (mode,score) => medals[mode].filter(n=>score>=n).length;
  const integer = n => Number.isSafeInteger(n) && n>0 ? Math.min(n,9999999) : 0;
  function read(data = {}) {
    const best={};
    for (const k of Object.keys(medals)) best[k]=integer(data?.best?.[k]);
    const date=typeof data?.date==="string" && /^\d{4}-\d{2}-\d{2}$/.test(data.date)?data.date:"";
    return {best,date,daily:date?integer(data.daily):0};
  }
  function merge(left,right) {
    const a=read(left), b=read(right);
    for (const k of Object.keys(medals)) a.best[k]=Math.max(a.best[k],b.best[k]);
    if (a.date<b.date) {a.date=b.date;a.daily=b.daily;}
    else if (a.date===b.date) a.daily=Math.max(a.daily,b.daily);
    return a;
  }
  const trophyCount = data => Object.keys(medals).reduce((n,k)=>n+stars(k,data.best[k]),0);
  // Both offline devices may earn a first-time bonus before either syncs.
  // Subtract only the new bonuses present in both branches since the common save.
  function overlap(left,right,base) {
    const l=read(left),r=read(right),b=read(base);
    const shared=Object.keys(medals).reduce((n,k)=>n+Math.max(0,
      stars(k,Math.min(l.best[k],r.best[k]))-stars(k,b.best[k])),0);
    const daily=l.date && l.date===r.date && Math.min(l.daily,r.daily)>=medals.mix[0]
      && (b.date!==l.date||b.daily<medals.mix[0]);
    return {coins:shared*10+(daily?75:0),xp:shared*5};
  }
  function award(data,kind,score,date) {
    const out=read(data), before=out.best[kind], previous=trophyCount(out);
    const points=integer(score);
    out.best[kind]=Math.max(before,points);
    let bonus=0;
    if (kind==="mix" && date>=out.date) {
      if (date!==out.date) {out.date=date;out.daily=0;}
      if (out.daily<medals.mix[0] && points>=medals.mix[0]) bonus=75;
      out.daily=Math.max(points,out.daily);
    }
    const earned=trophyCount(out)-previous;
    return {data:out,record:points>before,earned,bonus,
      coins:Math.min(55,Math.floor(points/54))+10*earned+bonus,
      xp:Math.min(70,Math.floor(points/39))+5*earned};
  }

  function random(seed) {
    let s=2166136261;
    for (const c of String(seed)) s=Math.imul(s^c.charCodeAt(0),16777619);
    return () => {
      s=(Math.imul(s,1664525)+1013904223)>>>0;
      return s/4294967296;
    };
  }
  function shuffle(a,rng) {
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(rng()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  function daily(date){return shuffle(modes.slice(),random(date)).slice(0,3);}

  // Every hand includes an all-out attack and a mixed attack/guard pair.
  const foes=[
    {name:"Grub",hp:18,attacks:[3,6,4]},
    {name:"Frostbite",hp:26,attacks:[5,8,4]},
    {name:"Inferno",hp:36,attacks:[6,10,7]}
  ];
  function deal(s) {
    s.pick=[];
    s.target=7+Math.floor(s.rng()*7);
    const options=shuffle(Array.from({length:9},(_,i)=>i+1)
      .filter(v=>s.target-v<=9 && v<s.target-v),s.rng);
    const [a,b]=options;
    s.cards=shuffle([a,s.target-a,b,s.target-b,1+Math.floor(s.rng()*Math.min(8,s.target-1))]
      .map((n,i)=>({n,guard:i===3||i===4})),s.rng);
    const attacks=foes[s.boss].attacks;
    s.incoming=attacks[s.turn%attacks.length];
  }
  function raid(seed,short=false,boss=short?1:0){
    const hp=short?(boss===2?17:12):20;
    const s={rng:random(seed),short,boss,hp,maxHp:hp,enemy:foes[boss].hp,
      turn:0,score:0,power:0,armor:0,done:false,draft:false,kills:0};
    deal(s);return s;
  }
  function select(s,i) {
    if (s.done||s.draft||!Number.isInteger(i)||!s.cards[i]) return;
    const j=s.pick.indexOf(i);
    if (j>=0) s.pick.splice(j,1);
    else if (s.pick.length<3) s.pick.push(i);
  }
  function preview(s) {
    const chosen=s.pick.map(i=>s.cards[i]);
    const total=chosen.reduce((n,c)=>n+c.n,0);
    const shields=chosen.filter(c=>c.guard).length, blades=chosen.length-shields;
    const exact=chosen.length>=2 && total===s.target;
    const hit=exact?4+blades*3+s.power:0;
    const block=shields*5+s.armor;
    return {total,exact,hit,block,hurt:hit>=s.enemy?0:Math.max(0,s.incoming-block)};
  }
  function strike(s) {
    if (s.done||s.draft) return;
    const action=preview(s);
    if (!action.exact) return;
    s.hp=Math.max(0,s.hp-action.hurt);
    const damage=Math.min(s.enemy,action.hit);
    s.enemy-=damage;
    s.score+=damage*14;
    s.turn++;
    if (s.enemy===0) {
      s.kills++;
      s.score+=120+Math.max(0,8-s.turn)*15;
      if (s.short||s.boss===2) {s.done=true;s.score+=s.hp*12;}
      else s.draft=true;
    } else if (s.hp<=0) s.done=true;
    else deal(s);
    return action;
  }
  function upgrade(s,option) {
    if (!s.draft||!["heal","power","armor"].includes(option)) return;
    if (option==="heal") s.hp=Math.min(20,s.hp+9);
    if (option==="power") s.power+=3;
    if (option==="armor") s.armor+=2;
    s.draft=false;
    s.boss++;
    s.enemy=foes[s.boss].hp;
    s.turn=0;
    deal(s);
  }

  // One correct lane. Extra rings can be collected before returning to the gate.
  function gate(s) {
    const keys=["Highest","Lowest","Odd","Even","Sum","Product"];
    let rule=Math.floor(s.rng()*(s.round<3?2:s.round<6?4:s.round<11?5:6));
    if (s.rule===rule) rule=(rule+1)%(s.round<3?2:s.round<6?4:s.round<11?5:6);
    s.rule=rule;
    const pool=shuffle(Array.from({length:s.round<8?9:18},(_,i)=>1+i),s.rng);
    let vals=pool.slice(0,3), correct;
    s.label=keys[rule];
    if (rule<2) correct=rule===0?Math.max(...vals):Math.min(...vals);
    else if(rule<4) {
      const odd=rule===2?1:0;
      correct=pool.find(n=>n%2===odd);
      vals=shuffle([correct,...pool.filter(n=>n%2!==odd).slice(0,2)],s.rng);
    } else {
      const a=2+Math.floor(s.rng()*8),b=2+Math.floor(s.rng()*7);
      s.label=a+(rule===4?" + ":" × ")+b;
      correct=rule===4?a+b:a*b;
      vals=shuffle([correct,correct-1-Math.floor(s.rng()*3),correct+1+Math.floor(s.rng()*4)],s.rng);
    }
    s.vals=vals;
    s.correct=vals.indexOf(correct);
    s.ring=s.round>=2 && s.round%3!==1?(s.correct+1+Math.floor(s.rng()*2))%3:-1;
    s.period=Math.max(1120,2410-s.round*66)+(rule>=4?420:0);
  }
  function dash(seed,short=false) {
    const s={rng:random(seed),round:0,score:0,hp:3,lane:1,streak:0,peak:0,limit:short?9:24,done:false,rings:0,shield:false,hits:0};
    gate(s);return s;
  }
  function ring(s){
    if (s.done||s.lane!==s.ring) return false;
    s.ring=-1;
    s.rings++;
    s.score+=35;
    return true;
  }
  function pass(s) {
    if (s.done) return;
    const ok=s.lane===s.correct,guard=!ok&&s.shield;
    if(ok) {
      s.hits++;
      s.streak++;
      s.peak=Math.max(s.peak,s.streak);
      if(s.streak%5===0) s.shield=true;
      s.score+=70+10*Math.min(s.streak,6);
    } else {
      if (guard) s.shield=false;
      else s.hp--;
      s.streak=0;
    }
    const answer=s.vals[s.correct];
    s.round++;
    if (s.round>=s.limit||s.hp<=0) s.done=true;
    else gate(s);
    return {ok,guard,answer};
  }

  const adjacent=(a,b)=>a!==b && Math.abs(a%5-b%5)<=1 && Math.abs(Math.floor(a/5)-Math.floor(b/5))<=1;
  const gem=rng=>[2,2,4,4,8,16][Math.floor(rng()*6)];
  function hasMove(cells){
    return cells.some((v,i)=>cells.some((other,j)=>v===other && adjacent(i,j)));
  }
  function playable(s) {
    if (s.left>0&&!hasMove(s.cells)) s.cells[1]=s.cells[0];
  }
  function link(seed,short=false) {
    const rng=random(seed);
    const s={rng,cells:Array.from({length:25},()=>gem(rng)),path:[],left:short?6:15,score:0,peak:0,done:false};
    playable(s);return s;
  }
  function extend(s,i){
    if (s.done||!Number.isInteger(i)||i<0||i>=25) return false;
    const p=s.path, n=p.length;
    if (n>1 && p[n-2]===i) {p.pop();return true;}
    if (n && (!adjacent(p[n-1],i)||s.cells[p[0]]!==s.cells[i]||p.includes(i))) return false;
    p.push(i);return true;
  }
  function linkValue(s) {
    const n=s.path.length, v=s.cells[s.path[0]];
    return n<2?0:Math.round(8*n*n+v*n*1.5);
  }
  function fuse(s) {
    const gain=linkValue(s);
    if (!gain||s.done) return;
    const p=s.path, end=p[p.length-1], v=s.cells[end];
    const gone=new Set(p);
    if (p.length>=5) for(let i=0;i<25;i++) if(Math.floor(i/5)===Math.floor(end/5)||i%5===end%5) gone.add(i);
    const drops=Array(25).fill(0);
    for (let c=0;c<5;c++) {
      let to=c+20;
      for(let i=to;i>=0;i-=5){
        if (gone.has(i)&&i!==end) continue;
        s.cells[to]=i===end?Math.min(256,v*2):s.cells[i];
        drops[to]=(to-i)/5;
        to-=5;
      }
      const count=1+Math.floor(to/5);
      for(;to>=0;to-=5){s.cells[to]=gem(s.rng);drops[to]=count;}
    }
    s.score+=gain;
    s.peak=Math.max(s.peak,p.length);
    s.left--;
    s.done=s.left===0;
    s.path=[];
    playable(s);
    return {gain,blast:p.length>=5,drops};
  }

  function song(s) {
    s.seq=[];
    s.cursor=0;
    s.reverse=s.wave%3===0;
    s.step=Math.max(385,680-s.wave*30);
    const count=3+Math.floor(s.wave/2);
    for(let i=0;i<count;i++){
      let n=Math.floor(s.rng()*9);
      if(n===s.seq[i-1]) n=(n+1)%9;
      s.seq.push(n);
    }
  }
  function echo(seed,short=false) {
    const s={rng:random(seed),hp:2,wave:1,cleared:0,limit:short?4:10,score:0,done:false};
    song(s);return s;
  }
  function repeat(s,i) {
    if (s.done||!Number.isInteger(i)||i<0||i>8) return;
    const answer=s.seq[s.reverse?s.seq.length-1-s.cursor:s.cursor];
    if(i!==answer){
      s.cursor=0;
      s.hp--;
      if(!s.hp) s.done=true;
      return {ok:false,answer};
    }
    s.cursor++;
    if(s.cursor===s.seq.length){
      s.score+=100+s.wave*20+(s.reverse?60:0);
      s.cleared++;
      if(s.wave===s.limit) s.done=true;
      else {s.wave++;song(s);}
      return {ok:true,clear:true};
    }
    return {ok:true};
  }

  // The original three chapter boundaries are also save-file checkpoints.
  const worlds=[
    ["Windmill Vale",7,0,150],["Frostpeak",14,1,300],["Ember Crater",20,2,500],
    ["Treasure Bay",30,3,550],["Glowcap Grove",40,4,600],["Sun Temple",50,5,650],
    ["Amber Woods",60,6,700],["Sugar Springs",70,7,750],["Jade Summit",80,8,800],
    ["Cloud Citadel",90,9,900],["Starlight Keep",100,11,1000]
  ].map(([name,to,art,coins],i,rows)=>({name,to,art,coins,n:i+1,from:i?rows[i-1][1]+1:1}));
  const limit=worlds[worlds.length-1].to;
  const worldOf=level=>worlds.find(w=>level>=w.from&&level<=w.to);
  function worldBoss(level){
    const w=worldOf(level);
    return w&&w.to===level?(level===limit?2:(w.n-1)%3):-1;
  }
  function trial(level){
    const slot=[2,5,8].indexOf(level%10);
    if(level<=20||level>limit||slot<0)return null;
    const tier=Math.floor(level/10)-2;
    const mode=["link","dash","echo"][(slot+tier)%3];
    const target={link:240+tier*20,dash:340+tier*50,echo:tier<3?260:480}[mode];
    const gold={link:620+tier*25,dash:900+tier*15,echo:660}[mode];
    return {mode,target,gold,seed:"islands-"+level};
  }
  function levelConfig(level){
    const sizes=[30,40,50,60,75,90,100,120,150,180,200,250,300,400,500,600,750,1000,1500,2000];
    const tier=Math.floor(level/10)-2,step=level%10;
    const size=level<=20?sizes[level-1]:[1,120,1,240,90,1,450,320,1,750][step]*(tier+2);
    const min=level<=20?1:1+(level*137)%Math.min(2400,10000-size);
    const fair=Math.floor(Math.log2(size))+1;
    const tries=level<=20?Math.max(fair,size<=100?8:size<=300?9:10):fair+(step===9?0:step===1?2:1);
    return {min,max:min+size-1,tries};
  }
  function unlocked(value,stars){
    const n=Math.min(limit,Math.max(1,Math.floor(+value)||1));
    return n===20&&stars[20]?21:n;
  }
  function advance(campaign,level,count){
    if(!Number.isInteger(level)||!worldOf(level)||level>campaign.unlocked||!(count>0))return 0;
    campaign.stars[level]=Math.max(count,campaign.stars[level]||0);
    if(campaign.unlocked===level&&level<limit)campaign.unlocked++;
    return count;
  }
  function clearBoss(campaign,level,hp){
    if(worldBoss(level)<0||!(hp>0))return 0;
    return advance(campaign,level,hp>=8?3:hp>=4?2:1);
  }
  function clearTrial(campaign,level,score){
    const t=trial(level);
    if(!t||!(score>=t.target))return 0;
    return advance(campaign,level,score>=t.gold?3:score>t.target?2:1);
  }
  return {worlds,limit,worldOf,levelConfig,unlocked,trial,clearTrial,advance,worldBoss,clearBoss,modes,medals,stars,read,merge,trophyCount,award,overlap,daily,
    foes,raid,select,preview,strike,upgrade,dash,ring,pass,link,hasMove,extend,linkValue,fuse,echo,repeat};
})();
if (typeof module!=="undefined" && module.exports) module.exports=ArcadeRules;
