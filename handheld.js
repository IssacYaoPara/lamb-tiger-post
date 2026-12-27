// The visible viewport can change while Safari's chrome animates. No gesture
// or Fullscreen API is required: rotation alone selects the compact stage.
(() => {
  'use strict';
  const play=document.getElementById('play'),controls=document.getElementById('controls');
  const canvas=document.getElementById('game'),bar=document.getElementById('bar');
  const touch=()=>window.matchMedia?.('(pointer:coarse)')?.matches||navigator.maxTouchPoints>0||
    /iP(hone|ad|od)|Android/i.test(navigator.userAgent||'');
  let wide=false,last=[],cache,requested;
  function size(){
    const vv=window.visualViewport;
    const width=window.innerWidth,height=window.innerHeight;
    wide=!!(width>height&&(height<=555||touch()));
    play.classList.toggle('widePlay',wide);
    if(wide&&vv&&vv.height&&Math.abs(vv.scale-1)<.03){
      play.style.height=Math.round(vv.height)+'px';
    }else play.style.removeProperty('height');
    invalidate();
  }
  function invalidate(){last=[]}
  function later(){
    cancelAnimationFrame(requested);requested=requestAnimationFrame(size);
  }
  function metrics(rect,w,h){
    if(!wide)return null;
    const sig=[rect.width,rect.height,w,h,play.className];
    if(sig.every((n,i)=>n===last[i]))return cache;
    last=sig;
    const ratio=w/rect.width;
    const cover=controls.getBoundingClientRect(),a=bar.getBoundingClientRect();
    const bottom=cover.height?cover.top-rect.top:rect.height;
    const x1=Math.max(0,(a.left-rect.left)*ratio),x2=Math.min(w,(a.right-rect.left)*ratio);
    const floor=Math.min(h-5,Math.round(bottom*ratio)-5);
    const top=Math.min(floor*.21,(a.bottom-rect.top+2)*ratio);
    return cache={left:x1,right:x2,floor,top,ratio,edge:Math.max(0,x1,w-x2)};
  }
  function point(x,y){
    const rect=canvas.getBoundingClientRect();
    return {x:(x-rect.left)/rect.width,y:(y-rect.top)/rect.height};
  }
  function guard(){
    if(!play.hidden)size();
  }
  size();addEventListener('resize',later);addEventListener('orientationchange',later);
  addEventListener('pageshow',later);
  window.visualViewport?.addEventListener?.('resize',later);
  window.screen?.orientation?.addEventListener?.('change',later);
  if(typeof ResizeObserver==='function'){
    const observer=new ResizeObserver(invalidate);observer.observe(controls);observer.observe(canvas);
  }
  window.Handheld={metrics,point,refresh:guard,invalidate,wide:()=>wide};
})();
