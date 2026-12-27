// Shared, frame-counted power-ups. Time is always the simulation clock, never
// the wall clock, so room replays and the two players see the same transformations.
(() => {
  'use strict';
  const definitions = {
    pig: {name:'呼噜变身', seconds:10, icon:1, color:'#ff91ad', good:false,
      note:'变成粉红小猪，跑过时留下蹄印。每隔两秒闻到一次附近的信，搭档得分能让你提前变回来。'},
    bubble: {name:'珍珠泡泡', seconds:8, icon:2, color:'#72dfed', good:true,
      note:'泡泡能挡一次尖刺、列车或潮水。接力时可以挡住一次变身。掉进深谷仍会回到存档旗。'},
    tiny: {name:'迷你蘑菇', seconds:8, icon:3, color:'#cb8aff', good:false,
      note:'身体缩小，取件要靠得更近。跳跃和按键方向不变，搭档收信能缩短时间。'},
    magnet: {name:'爱心磁铁', seconds:7, icon:4, color:'#ffd46e', good:true,
      note:'大幅扩大收信和接物的范围，远一点的同色信封也能收到。'},
    ice: {name:'冰糖外壳', seconds:6, icon:5, color:'#82ceff', good:false,
      note:'薄冰会缩短取件距离。轻点两次跳跃，震碎它就能得到短暂磁力。'},
    firefly: {name:'引路萤火', seconds:9, icon:6, color:'#b5fa86', good:true,
      note:'萤火绕着你飞，双方都能接到稍远的信。碰到时还会帮搭档消掉负面效果。'}
  };
  const items = Object.keys(definitions);
  const image = typeof Image === 'undefined' ? null : new Image();
  if (image) image.src = window.artURL ? window.artURL('art/charms.webp') : 'art/charms.webp';
  const current = (s,r) => s?.magic?.[r];
  const active = (s,r) => current(s,r)?.type || null;
  function update(s) {
    if (!s.magic) s.magic = [null,null];
    s.magic.forEach((effect,r) => {
      if (effect && (s.frames >= effect.until || s.superRoles?.[r])) s.magic[r] = null;
    });
  }
  function hit(s,r,type) {
    if (!Object.hasOwn(definitions,type) || s.superRoles?.[r]) return false;
    update(s);
    const old=current(s,r);
    if (old && !definitions[type].good) {
      if (old.type==='bubble') { protect(s,r); return false; }
      if (old.type==='pig' || s.frames-old.start<80) return false;
    }
    if (type==='firefly') {
      const peer=current(s,1-r);
      if(peer && !definitions[peer.type].good)s.magic[1-r]=null;
    }
    s.magic[r]={type,start:s.frames,until:s.frames+definitions[type].seconds*60,cracks:0};
    return true;
  }
  function protect(s,r) {
    if (active(s,r)!=='bubble') return false;
    s.magic[r]=null;
    return true;
  }
  function help(s,r){
    const partner=current(s,1-r);
    if(!partner || definitions[partner.type].good)return;
    partner.until=Math.max(s.frames+1,partner.until-60);
  }
  function press(s,r) {
    const effect=current(s,r);
    if(effect?.type==='ice' && ++effect.cracks===2){
      hit(s,r,'magnet');
      s.magic[r].until=s.frames+210;
    }
  }
  function reach(s,r) {
    const effect=current(s,r);
    let amount=active(s,1-r)==='firefly'?25:0;
    if(!effect)return amount;
    switch(effect.type) {
      case 'magnet': return amount+78;
      case 'firefly': return amount+36;
      case 'pig': return amount+((s.frames-effect.start)%120<42?36:0);
      case 'ice': return amount-7+effect.cracks*3;
      case 'tiny': return amount-9;
      default: return amount;
    }
  }
  function type(seed,j,r) {
    return items[Math.abs(Math.imul(seed,17)+j*7+r*5+Math.floor(j/3))%items.length];
  }
  function sprite(c,index,x,y,size) {
    if(!image?.naturalWidth)return;
    c.drawImage(image,160*(index%3)+1,160*Math.floor(index/3)+1,158,158,x-size/2,y-size/2,size,size);
  }
  function icon(c,key,x,y,size,t) {
    const item=definitions[key]||definitions.pig;
    c.save();c.translate(x,y);c.imageSmoothingEnabled=false;
    const radius=size*.41;
    if (!item.good) {
      c.beginPath();
      for(let i=0;i<24;i++){
        const a=t*.58+i*Math.PI/12, length=(i%2?.75:1.22)*radius;
        c.lineTo(Math.cos(a)*length,Math.sin(a)*length);
      }
      c.closePath();c.strokeStyle='#351936';c.lineWidth=5;c.stroke();
      c.fillStyle='#ec5169';c.fill();
    }
    c.beginPath();c.arc(0,0,radius*.84,0,Math.PI*2);
    c.fillStyle='#332454';c.fill();c.lineWidth=3;c.strokeStyle=item.color;c.stroke();
    sprite(c,item.icon,0,0,size*.70);
    if(item.good){
      const spark=t*1.9;
      const sx=radius*Math.cos(spark),sy=radius*Math.sin(spark);
      c.fillStyle='#fff9cf';c.fillRect(sx-4,sy-1,9,3);c.fillRect(sx-1,sy-4,3,9);
    }
    c.restore();
  }
  function overlay(c,s,r,x,y,h,t) {
    const effect=current(s,r);
    if(!effect)return;
    const key=effect.type,def=definitions[key],cy=y-h*.47;
    c.save();
    if(key==='bubble'){
      c.globalAlpha=.28;sprite(c,2,x,cy,h*1.65);c.globalAlpha=1;
      c.strokeStyle='#c7faff';c.lineWidth=2.3;c.beginPath();c.arc(x,cy,h*.63,0,Math.PI*2);c.stroke();
    }
    if(key==='ice'){
      for(let j=0;j<3-effect.cracks;j++)sprite(c,5,x+(j-1)*h*.29,y-10+(j%2)*5,h*.33);
    }
    if(key==='magnet'||key==='firefly'||key==='pig'){
      const isPig=key==='pig';
      if(!isPig||(s.frames-effect.start)%120<42){
        const k=key==='magnet'?4:isPig?1:6;
        sprite(c,k,x+Math.cos(t*4)*h*.55,cy+Math.sin(t*4)*h*.40,h*.28);
      }
    }
    const sec=Math.ceil((effect.until-s.frames)/60);
    c.fillStyle='#211939e6';c.fillRect(x-24,y-h-42,48,23);
    sprite(c,def.icon,x-12,y-h-31,20);
    c.fillStyle=def.color;c.font='bold 17px sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.fillText(sec+'s',x+10,y-h-30);c.restore();
  }
  window.Magic={definitions,type,active,hit,protect,press,update,help,reach,icon,sprite,overlay};
})();
