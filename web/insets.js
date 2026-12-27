// The top row may use the space beside a cutout only if both groups of
// controls fit. Keep sheets and centered titles below the entire notch.
function headerFit(width,height,top,left,right,start,end,visibleTop){
  if(width>550 || width<300 || height<=width || left || right || visibleTop ||
     !top || top>52 || end<=start || start<0 || end>width)return null;
  const gap=7;
  const before=start-gap,after=width-end-gap;
  // Each side includes the outside margin, the button group and its shadow.
  if(before>=132 && after>=137)return {before,after,offsetLeft:0,offsetRight:0};
  if(after>=278)return {before:0,after:0,offsetLeft:end+gap,offsetRight:0};
  if(before>=278)return {before:0,after:0,offsetLeft:0,offsetRight:width-start+gap};
  return null;
}
if(typeof module!=="undefined")module.exports=headerFit;
if(typeof window!=="undefined"){
  (()=>{
    const root=document.documentElement;
    let current;
    function px(name,n){root.style.setProperty(name,n+"px");}
    function arrange(){
      if(!current)return;
      const [top,bottom,left,right,start,end,visibleTop]=current;
      px("--sat",top);px("--sab",bottom);px("--sal",left);px("--sar",right);
      const fit=headerFit(innerWidth,innerHeight,top,left,right,start,end,visibleTop);
      root.toggleAttribute("data-camera",!!fit);
      root.toggleAttribute("data-split",!!fit?.before);
      px("--camera-before",fit?.before||0);
      px("--camera-after",fit?.after||0);
      px("--camera-left",fit?.offsetLeft||0);
      px("--camera-right",fit?.offsetRight||0);
    }
    window.nqInsets=(...values)=>{
      current=values;
      arrange();
    };
    window.addEventListener("resize",arrange);
  })();
}
