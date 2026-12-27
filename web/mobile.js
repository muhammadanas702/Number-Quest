// Keep one copy of every control. Swapping parents preserves listeners, costs,
// cooldowns, and disabled states through resizing and Android split screen.
(()=>{
  const compact=matchMedia("(max-width:859px), (max-height:560px)");
  const placements=[
    [document.querySelector(".bounties"),$("dailyActions")],[$("evStrip"),$("dailyActions")],
    [$("coachBox"),$("toolActions")],[$("powersRow"),$("toolActions")]
  ].map(([el,host])=>{
    const anchor=document.createComment("wide screen position");
    el.before(anchor);
    return {el,host,anchor};
  });
  function arrange(){
    for(const {el,host,anchor} of placements){
      if(compact.matches)host.append(el);
      else anchor.after(el);
    }
    if(!compact.matches){
      $("dailyHub").classList.remove("show");
      $("toolHub").classList.remove("show");
    }
  }
  arrange();
  compact.addListener(arrange);
  $("openDaily").onclick=()=>$("dailyHub").classList.add("show");
  $("toolsBtn").onclick=()=>$("toolHub").classList.add("show");
  for(const el of document.querySelectorAll("[data-open],[data-dismiss]")){
    el.onclick=()=>{
      const sheet=el.closest(".overlay");
      if(sheet)sheet.classList.remove("show");
      if(el.dataset.open)$(el.dataset.open).click();
    };
  }
  for(const host of [$("dailyActions"),$("toolActions")]){
    host.addEventListener("click",e=>{
      if(e.target.closest("button"))host.closest(".overlay").classList.remove("show");
    },true);
  }
  // A countdown may finish while the hint panel is open.
  new MutationObserver(()=>{
    if($("resultOverlay").classList.contains("show"))$("toolHub").classList.remove("show");
  }).observe($("resultOverlay"),{attributes:true,attributeFilter:["class"]});
})();
