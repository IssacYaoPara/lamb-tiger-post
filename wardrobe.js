// Original pixel puppets. Body, ears, tail, outfit layers and feet have their
// own pivots; artwork and simulation never share mutable animation state.
(() => {
  'use strict';
  const {sin,cos,PI,min,max,abs,round}=Math;
  const ink='#321c3d',ivory='#fff3d5';
  const names=['小老虎','小羊','小牛','大象','小狐狸','Astra 6.3'];
  const palette=[
    ['#ff9a3c','#d46431','#fff1de','#7a3a2a'],
    ['#fff3d7','#e6baac','#fffaf0','#944458'],
    ['#fff6dc','#d8b6a7','#fff9eb','#533550'],
    ['#c2bee9','#8788bb','#eddded','#76629e'],
    ['#ff8735','#ca5430','#fff2dc','#4a2840'],
    ['#86e9ec','#447baf','#dbfffc','#5869a0']
  ];
  const presetNames=['原味搭档','莓果圣诞','福满新春','南瓜夜游','海盐水手','星际快递','山野探险',
    '蜂蜜汽水','樱花野餐','霓虹乐队','暖心主厨','雾都侦探','星光王国'];
  const labels={
    hat:['不戴帽','圣诞帽','如意金冠','星星巫师帽','船长帽','天线盔','探险帽','蜜蜂触角','樱花环','星星耳机','厨师帽','格纹猎帽','蓝宝石冠'],
    top:['原装','红绒大衣','盘扣唐装','南瓜斗篷','水手衫','宇航服','童子军装','蜜蜂毛衣','花朵开衫','闪电夹克','主厨制服','侦探风衣','王子礼服'],
    pants:['原装','雪绒裤','如意裤','蝙蝠裤','海军裤','太空裤','工装裤','可可短裤','樱花灯笼裤','摇滚链裤','红格厨裤','背带裤','皇家蓝裤'],
    accessory:['无配饰','圆眼镜','爱心贴','小墨镜','小胡子','星星贴'],
    trail:['无尾迹','雪花','小烟花','紫星','海泡','流星','叶子','桃心']
  };
  const hats=[0,1,2,3,4,5,6,7,8,9,10,11,12];
  const trails=[0,1,2,3,4,5,6,2,7,3,1,6,5];
  const trailColors=['','#cfffff','#ffbc63','#d9b1ff','#8eeff8','#ffed8f','#c3fc88','#ff9fbc'];
  function preset(id,hero) {
    return {hero,hat:hats[id],top:id,pants:id,trail:trails[id],accessory:id===11?1:0};
  }
  const fields=['hero','hat','top','pants','accessory','trail'],sizes=[6,13,13,13,6,8];
  const limit=sizes.reduce((a,b)=>a*b,1);
  const outfits=[preset(0,0),preset(0,1)];
  const storageKey=window.StarProfile?.key('star-post.outfits')||'star-post.outfits';
  let canUseRobot=false,playerLooks=outfits.map(v=>({...v}));
  let selectedSlot=0;
  function encode(look){
    let n=0;
    for(let i=fields.length-1;i>=0;i--)n=n*sizes[i]+look[fields[i]];
    return n;
  }
  function decode(id){
    if(!Number.isInteger(id)||id<0||id>=limit)return null;
    const look={};
    fields.forEach((key,i)=>{look[key]=id%sizes[i];id=Math.floor(id/sizes[i])});
    return look;
  }
  function load(unlocked) {
    canUseRobot=!!unlocked;
    try{
      const stored=JSON.parse(localStorage.getItem(storageKey));
      for(let r=0;r<2;r++){
        const look=decode(stored?.[r]);
        if(look&&(look.hero!==5||canUseRobot))outfits[r]=look;
      }
    }catch{}
    reset();
  }
  function reset(){playerLooks=outfits.map(v=>({...v}))}
  function set(r,look,persist=false){
    if(r!==0&&r!==1)return;
    const item=decode(typeof look==='number'?look:encode(look));
    if(!item||(persist&&item.hero===5&&!canUseRobot))return;
    playerLooks[r]=item;
    if(persist){
      outfits[r]={...item};
      let ok=true;
      try{localStorage.setItem(storageKey,JSON.stringify(outfits.map(encode)))}catch{ok=false}
      window.SaveVault?.mark('outfit',ok);
    }
  }
  function pic(path) {
    if(typeof Image==='undefined')return null;
    const im=new Image();im.src=window.artURL?window.artURL(path):path;return im;
  }
  const heads=pic('art/heads.webp'),gear=pic('art/gear.webp');
  const cache=[];
  // Local coordinates of small separate rigid parts cut at the ear roots.
  const joints=[
    [],
    [[64,128,1,[[0,137],[41,137],[62,122],[64,153],[51,186],[43,207],[0,209]]],
     [179,139,-1,[[176,129],[194,153],[217,150],[225,131],[255,135],[255,219],[207,211],[192,193],[180,171]]]],
    [[74,114,1,[[0,92],[50,79],[61,101],[75,108],[71,135],[52,162],[0,162]]],
     [180,111,-1,[[181,115],[201,81],[255,88],[255,159],[205,147]]]],
    [[83,114,1,[[0,46],[94,48],[116,73],[89,103],[81,138],[88,166],[101,191],[82,219],[0,218]]],
     [205,124,-1,[[150,42],[255,41],[255,113],[229,118],[213,137],[203,106],[183,78]]]],
    [],[]
  ];
  function headParts(id){
    if(cache[id])return cache[id];
    if(!heads?.naturalWidth||typeof document==='undefined')return;
    const x=id%3*256,y=id<3?0:256;
    function canvas(){
      const p=document.createElement('canvas');p.width=p.height=256;
      p.getContext('2d').drawImage(heads,x,y,256,256,0,0,256,256);return p;
    }
    const face=canvas(),c=face.getContext('2d');
    if(id===0)c.clearRect(247,0,9,256);
    if(id===4)c.clearRect(0,0,8,256);
    if(id===1)c.clearRect(252,0,4,256);
    const ears=joints[id].map(([u,v,sign,poly])=>{
      const piece=canvas(),p=piece.getContext('2d');
      for(const [brush,method] of [[c,'destination-out'],[p,'destination-in']]){
        brush.globalCompositeOperation=method;brush.beginPath();
        for(const [a,b] of poly)brush.lineTo(a,b);
        brush.closePath();brush.fillStyle='#000';brush.fill();
        brush.globalCompositeOperation='source-over';
      }
      return {u,v,sign,piece};
    });
    let dome;
    if(id===5){
      dome=canvas();
      const brush=dome.getContext('2d');
      brush.clearRect(63,0,113,66);
      brush.fillStyle=ink;
      brush.beginPath();brush.moveTo(62,76);
      brush.quadraticCurveTo(126,49,180,72);brush.lineTo(174,87);
      brush.lineTo(63,87);brush.fill();
      brush.fillStyle='#ccfff9';brush.beginPath();brush.moveTo(61,84);
      brush.quadraticCurveTo(120,59,178,79);
      brush.lineTo(176,92);brush.lineTo(63,92);brush.fill();
      brush.fillStyle='#bce6e7';brush.fillRect(92,88,63,10);
      brush.fillStyle='#f4ffff';brush.fillRect(92,89,9,5);
    }
    let bare;
    if(id===5){
      bare=document.createElement('canvas');bare.width=bare.height=256;
      const shell=bare.getContext('2d');
      // The shell continues behind the removable ear pods. Rebuild its
      // side rails once so helmets and headphones can use the same sockets.
      shell.drawImage(dome,0,0);
      shell.clearRect(0,104,71,100);
      shell.clearRect(201,104,55,100);
      for(const right of [false,true]){
        shell.save();
        if(right){shell.translate(270,0);shell.scale(-1,1)}
        for(const [color,gap] of [[ink,0],['#91bcc9',6],['#bce6e7',11]]){
          shell.fillStyle=color;
          shell.fillRect(49+gap,102,22-gap,99);
          shell.fillRect(45+gap,108,26-gap,86);
          shell.fillRect(53+gap,100,18-gap,105);
        }
        shell.restore();
      }
      shell.drawImage(dome,71,111,130,87,71,111,130,87);
    }
    return cache[id]={face,ears,dome,bare};
  }
  function block(c,x,y,w,h,color){
    c.fillStyle=color;c.fillRect(round(x),round(y),w,h);
  }
  function pill(c,x,y,w,h,color,edge=ink){
    c.fillStyle=edge;c.beginPath();c.ellipse(x,y,w,h,0,0,PI*2);c.fill();
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,max(.1,w-2.1),max(.1,h-2.1),0,0,PI*2);c.fill();
  }
  function layer(c,row,id,x,y,w,h){
    if(!id||!gear?.naturalWidth)return;
    const n=id-1+12*row;
    c.drawImage(gear,n%4*128,Math.floor(n/4)*128,128,128,x-w/2,y-h,w,h);
  }
  function tail(c,id,t,stride,air){
    const [fur,dark,paw,tip]=palette[id];
    if(id===5)return;
    c.save();c.translate(-12,-21);
    const wag=(id===4?.35:.22)*sin(t*5+stride)+(air?.24:0);
    c.rotate(wag);
    if(id===4){
      const path=[[-1,4],[-17,5],[-33,-2],[-44,-17],[-48,-32],[-32,-30],[-15,-24],[-7,-13]];
      c.beginPath();for(const p of path)c.lineTo(...p);c.closePath();c.fillStyle=fur;c.fill();
      c.lineJoin='round';c.strokeStyle=ink;c.lineWidth=3;c.stroke();
      c.fillStyle=paw;c.beginPath();c.moveTo(-46,-30);c.lineTo(-26,-26);c.lineTo(-34,-22);
      c.lineTo(-26,-16);c.lineTo(-34,-15);c.lineTo(-36,-9);c.closePath();c.fill();
    }else if(id===0){
      c.lineCap='round';
      for(const [color,width] of [[ink,13],[fur,8]]){
        c.beginPath();c.moveTo(1,2);c.bezierCurveTo(-28,5,-23,-25,-34,-11);
        c.strokeStyle=color;c.lineWidth=width;c.stroke();
      }
      for(const [x,y] of [[-14,-2],[-23,-13],[-36,-14]])block(c,x,y,5,6,tip);
    }else if(id===1){
      pill(c,-8,-2,10,9,paw);
    }else{
      for(const [color,width] of [[ink,6],[fur,3]]){
        c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(1,-9);
        c.quadraticCurveTo(-19,-16,-19,2);c.stroke();
      }
      pill(c,-19,1,5,6,dark,tip);
    }
    c.restore();
  }
  const eyeMarks=[
    [124,149,196,144],[81,159,148,161],[113,151,177,140],
    [133,137,188,127],[103,149,174,146],[103,149,153,149]
  ];
  function sticker(c,id,x,y) {
    if(id===2){
      for(let i=0;i<3;i++)block(c,x-12+i*4,y+i*5,24-i*8,6,'#ec3462');
      block(c,x-10,y-5,8,6,'#ec3462');block(c,x+3,y-5,8,6,'#ec3462');
    }else{
      block(c,x-4,y-16,8,32,'#ffe779');block(c,x-14,y-4,28,8,'#ffe779');block(c,x-5,y-6,10,12,ivory);
    }
  }
  function accessory(c,id,kind) {
    if(!kind)return;
    const [x,y,u,v]=eyeMarks[id],mid=(x+u)/2;
    if(kind===2||kind===5){sticker(c,kind,x-29,y+26);return}
    if(kind===4){
      for(const d of [-1,1]){
        c.fillStyle='#532740';c.beginPath();c.ellipse(mid+13*d,(y+v)/2+22,19,9,d*.3,0,PI*2);c.fill();
      }
      return;
    }
    c.strokeStyle=ink;c.lineWidth=5;
    c.beginPath();c.moveTo(x-25,y-4);c.lineTo(u+25,v-4);c.stroke();
    for(const [a,b] of [[x,y],[u,v]]){
      c.fillStyle=kind===1?'#b5ffff25':'#281b4b';
      c.beginPath();c.ellipse(a,b,24,21,0,0,PI*2);c.fill();c.stroke();
      block(c,a-14,b-12,12,5,'#fff5ef');
    }
  }
  // Brim position in the head atlas, independent of ear and antenna height.
  // The registration point is the underside at the centre of each accessory.
  const brimRow=[0,116,109,116,116,94,111,113,101,58,118,113,117];
  const hatWidths=[0,169,156,186,166,216,177,154,180,228,163,162,144];
  const hatHeights=[0,143,122,132,147,163,152,139,157,175,143,139,130];
  const brow=[83,72,80,78,92,91];
  function fitHat(c,id,hat,x){
    const fox=id===4,metal=id===5;
    if(!gear?.naturalWidth)return;
    if(hat===9){
      // The headband spans the skull. Ear cups fit at the temples and
      // keep their own width, independent of the arc and the eye spacing.
      const [brim,left,right,cup,band]=[
        [108,43,237,56,267],[99,31,215,62,258],[101,33,220,63,261],
        [96,48,229,59,253],[111,37,225,66,261],[119,37,225,66,261]
      ][id];
      c.drawImage(gear,0,288,128,44,(left+right-band)/2,brim-64,band,64);
      c.drawImage(gear,0,332,52,52,left-cup/2,brim-2,cup,72);
      c.drawImage(gear,76,332,52,52,right-cup/2,brim-2,cup,72);
      return;
    }
    let w=hatWidths[hat],h=hatHeights[hat];
    let seat=brow[id];
    if(fox){
      w=[0,155,139,182,147,201,165,140,165,242,150,151,137][hat];
      if(hat!==5)h*=.94;
    }
    if(metal){
      w=[0,201,180,215,186,214,199,187,199,253,194,187,164][hat];
      if(hat===5){seat=97;w=222;h=177}
      x+=1;
    }
    if(hat===1)x+=w*.068; // counterbalance the pompom
    if(hat===12)seat-=3;
    const y=seat+(128-brimRow[hat])*h/128;
    layer(c,0,hat,x,y,w,h);
  }
  function head(c,look,t,run,air,vy,angle){
    const id=look.hero,rig=headParts(id);
    if(!rig)return;
    const dims=[[130,224,.329],[122,225,.318],[122,226,.32],[130,215,.329],[128,217,.328],[128,215,.315]][id];
    const [cx,base,d]=dims;
    c.save();
    c.translate(1,-42);
    c.rotate(angle);c.scale(d,d);c.translate(-cx,-base);
    const speed=run?12:3.5;
    for(const ear of rig.ears){
      const {u,v,sign,piece}=ear;
      c.save();c.translate(u,v);
      const spread=air?(vy<0?.66:.28)+.17*cos(17*t):.02+(run?.16:.07)*sin(t*speed+sign*.3);
      c.rotate(sign*spread*(id===1?1:.43));c.drawImage(piece,-u+sign*4,-v-1);c.restore();
    }
    const shell=look.hat===9||look.hat===5?rig.bare:rig.dome;
    c.drawImage(id===5&&look.hat?shell:rig.face,0,0);
    if(id===5&&!look.hat){
      const pulse=1.5+sin(t*6);
      c.fillStyle='#fff9a4';c.fillRect(109-pulse,35,7+pulse*2,4);
    }
    accessory(c,id,look.accessory);
    if(look.hat)fitHat(c,id,look.hat,cx);
    c.restore();
  }
  function body(c,look,t,stride,air) {
    const id=look.hero,[fur,dark,paw,tip]=palette[id];
    const swing=sin(stride);
    for(const sign of [-1,1]){
      const x=sign*11+sign*swing*8;
      const y=-6-(air?(sign===1?7:1):max(0,sign*cos(stride))*4*(stride?1:0));
      pill(c,x,y-5,8.8,12,fur);
      pill(c,x+1,y,9.2,6.9,id===0?paw:id===1||id===2?tip:dark);
    }
    pill(c,0,-29,21,23,fur);
    pill(c,2,-27,13,14,paw,fur);
    if(look.pants)layer(c,2,look.pants,0,-8,42,31);
    if(look.top)layer(c,1,look.top,0,-20,57,40);
    else if(id===0){
      block(c,-21,-45,43,11,ink);block(c,-20,-43,40,8,'#228f8e');
      block(c,-15,-37,8,15,'#126c77');block(c,-11,-34,3,8,'#45bdaf');
      for(const a of [-1,1]){block(c,a*13-3,-24,6,3,tip);block(c,a*15-2,-17,5,3,tip)}
    }else if(id===5){
      pill(c,0,-31,17,14,'#326586');block(c,-7,-34,14,6,'#94fff2');
    }else if(id===1){
      c.strokeStyle='#994563';c.lineWidth=3;c.beginPath();c.moveTo(-14,-45);c.lineTo(15,-18);c.stroke();
      pill(c,14,-20,9,8,'#e55569');
    }else{
      block(c,-15,-43,31,5,['','','#4b9a6b','#de5a66','#5974b4'][id]);
      pill(c,0,-38,5,5,'#ffd562');
    }
    for(const sign of [-1,1]){
      const armX=sign*(21+(air?7:0))+swing*sign*3;
      const armY=-26+(air?-10:sign*swing*6);
      c.lineCap='round';
      for(const [col,w] of [[ink,13],[fur,9]]){
        c.strokeStyle=col;c.lineWidth=w;c.beginPath();
        c.moveTo(sign*16,-36);c.lineTo(armX,armY);c.stroke();
      }
      pill(c,armX,armY,7.3,8.8,id===0||id===1?paw:id===4?tip:fur);
    }
  }
  function sparkle(c,x,y,r,col){
    block(c,x-r,y-1,2*r+1,3,col);block(c,x-1,y-r,3,2*r+1,col);block(c,x-1,y-1,3,3,ivory);
  }
  function animate(c,look,t,air,active) {
    if(look.trail&&active)for(let k=0;k<5;k++){
      const q=(t*1.4+k/5)%1,x=-21-50*q,y=-10-22*q+6*sin(t*5+k*4);
      c.save();c.globalAlpha*=1-q;
      if(look.trail===7)sticker(c,2,x,y);
      else sparkle(c,x,y,2+round(3*(1-q)),trailColors[look.trail]);
      c.restore();
    }
    if(look.hero===5){
      for(let i=0;i<7;i++){
        const q=(t*3+i/7)%1;
        const xx=(i%2?10:-10)+4*sin(t*11+i);
        const yy=-3+q*(air?32:14);
        block(c,xx,yy,3+(1-q)*3,5, i%3===0?'#fdf5ad':'#6cfff5');
      }
    }
  }
  function draw(c,r,pose,x,y,h,face=1,opts={}){
    const look=opts.look||playerLooks[r],t=opts.t??performance.now()/1000;
    const run=opts.run??(pose>=2),air=!!opts.air;
    const scale=h/104,angle=run?.039*sin(t*12):.018*sin(t*3);
    const step=run?t*14:0;
    c.save();c.imageSmoothingEnabled=false;c.translate(x,y);c.scale(scale*(face<0?-1:1),scale);
    if(opts.pig){
      Magic.sprite(c,0,0,-46+3*sin(t*9),97);
      if(run)for(let i=0;i<3;i++){
        const q=(i/3+t*2)%1;c.globalAlpha=1-q;
        block(c,-38-q*38,-6,4,5,'#ffd0c7');block(c,-31-q*38,-6,4,5,'#ffd0c7');
      }
      c.restore();return;
    }
    if(opts.tiny)c.scale(.67,.67);
    const hit=opts.land||0;
    const bob=air?0:(run?abs(sin(step))*4:(1+sin(t*3+r))*1.2);
    c.translate(0,-bob-(look.hero===5?4+2*sin(t*4):0));
    if(hit)c.scale(1+hit*.09,1-hit*.12);
    animate(c,look,t,air,run||air||opts.demo);
    tail(c,look.hero,t,run?sin(step):0,air);
    body(c,look,t,step,air);
    head(c,look,t,run,air,opts.vy||0,angle+(air?-.055:0));
    if(look.hero===2&&(run||air)){
      const swing=sin(t*12)*6;
      pill(c,swing,-35,5.5,5,'#ffcc56');
    }
    if(look.hero===3&&hit){
      for(const d of [-1,1])for(let j=0;j<3;j++){
        block(c,d*(18+42*(1-hit)+j*10),-2-sin(PI*hit)*13-j*3,6,5,'#ffeab3');
      }
    }
    c.restore();
  }
  function thumb(canvas,look,kind='hero',size=1,t=0,options={}){
    const c=canvas.getContext('2d');const w=canvas.width,h=canvas.height;
    c.clearRect(0,0,w,h);c.imageSmoothingEnabled=false;
    if(kind==='hero'||kind==='preset'||kind==='accessory'){
      const center=look.hero===4?.545:.5;
      const fit=look.hero===5?.747:look.hero===1?.748:.76;
      draw(c,0,0,w*center,h*(look.hero===5?.902:.925),min(w*1.03,h*fit)*size,1,{look,t,...options});
    }else if(kind==='trail'){
      if(!look.trail)return;
      for(let j=0;j<5;j++)sparkle(c,w*(.2+j*.15),h*(.53+.18*sin(j*2)),w*(.041+.022*(j%3)),trailColors[look.trail]);
    }else{
      const k=['hat','top','pants'].indexOf(kind);
      layer(c,k,look[kind],w/2,h*.8,w*.86,h*.82);
    }
  }
  function name(r){return names[playerLooks[r].hero]}
  // Keep near-coincident faces visible in their true left/right order. This
  // changes only the display, never the location of a foot or a switch.
  function spacedX(x,y,bx,by,r,height,left=17,right=1423,arenaWidth=0){
    const dy=abs(y-by);
    if(arenaWidth){
      const rim=Math.ceil(.65*height)+3;
      left=max(left,rim);right=min(right,arenaWidth-rim);
    }
    const gap=height*(arenaWidth?.71:.66)*min(1,max(0,((arenaWidth?.81:.64)*height-dy)/(.30*height)));
    const clamp=u=>max(left,min(right,u));
    if(abs(clamp(x)-clamp(bx))>=gap)return clamp(x);
    const start=min(right-gap,max(left,(x+bx-gap)/2));
    return x<bx||x===bx&&r===0?start:start+gap;
  }
  function get(r){return {...playerLooks[r]}}
  function saved(r){return {...outfits[r]}}
  function list(){return names.slice(0,canUseRobot?6:5)}
  function unlock(){canUseRobot=true}
  function pair(){return get(0).hero+get(1).hero===1}
  function powered(){return playerLooks.map(look=>look.hero===5)}
  function unlockable(){return canUseRobot}
  function whenReady(fn){
    for(const im of [heads,gear])if(im&&!im.naturalWidth)im.addEventListener?.('load',fn,{once:true});
  }
  window.Wardrobe={draw,thumb,preset,presetNames,labels,load,get,saved,set,reset,name,list,pair,
    powered,encode,decode,unlock,unlockable,whenReady,spacedX,slot:()=>selectedSlot,select:r=>selectedSlot=r};
})();
