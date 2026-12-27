// Give each contact a single owner from the first press until lift or cancellation.
// A slide between directions switches immediately; sliding off the controls stops.
(() => {
  'use strict';
  const keys = {
    KeyA:[0,0],KeyD:[0,1],KeyW:[0,2],KeyS:[0,3],
    ArrowLeft:[1,0],ArrowRight:[1,1],ArrowUp:[1,2],ArrowDown:[1,3],
    Space:[0,2],KeyJ:[0,3],Enter:[1,2],KeyL:[1,3],
    KeyF:[0,4],Slash:[1,4],Numpad0:[1,4]
  };
  function mount({buttons,canvas,press,release,stop,enabled,player,canvasPress,escape,enter}) {
    const contacts=new Map();
    const nativeTouch=('ontouchstart' in window && 'TouchEvent' in window);
    const slots=new Map();
    const live={capture:true,passive:false};
    function unroute(id) {
      if(!contacts.has(id))return;
      const old=contacts.get(id);
      contacts.delete(id);
      if(old.key!==null)release(id);
    }
    function cancel() {
      contacts.clear();
      stop();
    }
    function hitAt(x,y,owner) {
      const el=document.elementFromPoint?.(x,y);
      const button=el?.closest?.('.pad button');
      if(slots.get(button)?.role===owner&&!button.disabled)return button;
      return null;
    }
    function slide(id,x,y) {
      const entry=contacts.get(id);
      if(!entry||entry.area==='canvas')return;
      let next=hitAt(x,y,entry.owner);
      if(next===entry.key)return;
      // Only the small seam between the two direction buttons has hysteresis.
      if(!next&&entry.key&&slots.get(entry.key).j<2){
        const b=entry.key.getBoundingClientRect();
        if(x>=b.left-3&&x<=b.right+3&&y>=b.top-4&&y<=b.bottom+4)return;
      }
      if(entry.key)release(id);
      if(!contacts.has(id))return;
      entry.key=next;
      if(next)press(id,player(entry.owner),slots.get(next).j,next);
    }
    function begin(id,el,x,y) {
      if(!enabled())return;
      unroute(id);
      if(el===canvas){
        contacts.set(id,{area:'canvas',key:canvas,origin:canvas});
        canvasPress(id,x,y);
      }else if(slots.has(el)&&!el.disabled){
        const slot=slots.get(el);
        contacts.set(id,{area:'pad',key:el,owner:slot.role,origin:el});
        press(id,player(slot.role),slot.j,el);
      }
    }
    function attach(el) {
      el.addEventListener('pointerdown',e=>{
        if(e.pointerType==='touch'&&nativeTouch)return;
        if(e.button!=null&&e.button!==0)return;
        e.preventDefault();
        try{el.setPointerCapture?.(e.pointerId)}catch{}
        begin('p'+e.pointerId,el,e.clientX,e.clientY);
      },{passive:false});
      el.addEventListener('lostpointercapture',e=>unroute('p'+e.pointerId));
      el.addEventListener('contextmenu',e=>{e.preventDefault();cancel()});
      if(nativeTouch){
        el.addEventListener('touchstart',e=>{
          if(e.cancelable)e.preventDefault();
          for(const finger of e.changedTouches){
            if(finger.target!==el&&!el.contains(finger.target))continue;
            begin('t'+finger.identifier,el,finger.clientX,finger.clientY);
          }
        },{passive:false});
      }
    }
    buttons.forEach((row,role)=>row.forEach((button,j)=>{
      slots.set(button,{role,j});attach(button);
    }));
    attach(canvas);
    addEventListener('pointermove',e=>{
      const id='p'+e.pointerId;
      if(!contacts.has(id))return;
      if(e.buttons===0)unroute(id);
      else slide(id,e.clientX,e.clientY);
    },live);
    for(const type of ['pointerup','pointercancel']){
      addEventListener(type,e=>{
        unroute('p'+e.pointerId);
        if(nativeTouch&&type==='pointercancel'&&e.pointerType==='touch'){
          // Some system gestures cancel the pointer stream without a final
          // TouchEvent. Revoke only contacts that began on the same key.
          for(const [id,v] of [...contacts])if(id.startsWith('t')&&v.origin===e.target)unroute(id);
        }
      },true);
    }
    if(nativeTouch){
      function reconcileTouches(e){
        const liveTouches=new Set();
        let owns=false;
        for(const f of e.touches)liveTouches.add('t'+f.identifier);
        for(const id of [...contacts.keys()]){
          if(!id.startsWith('t'))continue;
          if(!liveTouches.has(id))unroute(id);
          owns=true;
        }
        for(const f of e.changedTouches){
          const id='t'+f.identifier;
          if(!contacts.has(id))continue;
          if(e.type==='touchmove')slide(id,f.clientX,f.clientY);
          if(e.type==='touchcancel'||e.type==='touchend')unroute(id);
        }
        if(owns&&e.cancelable&&e.type==='touchmove')e.preventDefault();
      }
      for(const type of ['touchstart','touchmove','touchend','touchcancel']){
        addEventListener(type,reconcileTouches,live);
      }
    }
    // Keep iOS photo callouts and the text loupe off the play surface.
    for(const type of ['selectstart','dragstart','contextmenu','gesturestart']){
      document.getElementById('play').addEventListener(type,e=>{
        if(!e.target?.closest?.('input,textarea,.code'))e.preventDefault();
      },live);
    }
    addEventListener('keydown',e=>{
      if(e.key==='Escape'){if(!e.repeat)escape();return}
      if(e.code==='Enter'&&enter()){e.preventDefault();return}
      if(e.ctrlKey||e.metaKey||e.altKey||!enabled())return;
      const k=keys[e.code];
      if(!k)return;
      e.preventDefault();
      if(!e.repeat)press(e.code,player(k[0]),k[1]);
    });
    addEventListener('keyup',e=>release(e.code),true);
    for(const type of ['blur','pagehide','orientationchange','pageshow']){
      addEventListener(type,cancel,true);
    }
    document.addEventListener('visibilitychange',cancel,true);
    document.addEventListener('freeze',cancel,true);
    window.screen?.orientation?.addEventListener?.('change',cancel);
    return {cancel,clear:()=>contacts.clear()};
  }
  window.InputDeck={mount};
})();
