// Opening and end reels for the seven chapters. Every shot can be scrubbed:
// the same time and wardrobe give the same frame, with no external timers.
(() => {
  'use strict';
  const {PI,sin,cos,abs,min,max,floor,round}=Math;
  const tau=PI*2;
  const ivory='#fff5da', rose='#ff9eb9', gold='#ffcf5b', mint='#a7ffe2', plum='#311b45';
  const captions=[
    [
      ['天一亮，星光邮局的窗就被风吹开了。','六封写给「你」的信，飞向了六个地方。','两位小邮差系紧背包，追上了第一封。'],
      ['云朵邮差吹响小号，把风借给了我们。','第一封信折成了一架纸飞机。','「沿着海风飞。下一封，在浪花里。」']
    ],
    [
      ['纸飞机飞到了秦皇岛。浪比灯塔还高。','第二封信卡在一只大海螺里。','灯塔寄居蟹钳住了它。得先让海浪安静下来。'],
      ['寄居蟹点亮了灯塔，也松开了钳子。','我们把海螺贴在耳边，听见两声心跳。','信里还夹着一片叶子，闻起来甜甜的。']
    ],
    [
      ['那片叶子一路飘到台州的山上。','蜜桔风车越转越快，把信也卷进了果园。','「你去追，我在下面接！」'],
      ['风停了，最后一颗蜜桔落进了篮子。','桔子底下躺着第三封信。','「这一篮甜，都给你。我们去湖边分着吃。」']
    ],
    [
      ['科尔赛湖的月亮，今晚缺了一小角。','顺着水里的亮光，我们潜进了湖底。','月光水母把第四封信当成了自己的小夜灯。'],
      ['水母托起一颗星，送它回到船边。','信纸晾干了，字迹一点一点亮起来。','「和你坐一条小船，夜再长也没关系。」']
    ],
    [
      ['越过湖面，风里有了细小的雪粒。','冰角牦牛守在雪线上，背后闪着一枚邮戳。','别走散。踩着彼此的脚印，一起往前。'],
      ['雪停了，牦牛让开了山口。','南迦巴瓦峰的山尖，一点点变成了金色。','第五封信只写了一句。「真好，你也看到了。」']
    ],
    [
      ['最后一封信，飞回了北京。','灯笼龙绕过屋檐，整条胡同忽然暗了下来。','「还差两颗星。一起把回家的路点亮吧。」'],
      ['灯笼龙腾空而起，一盏灯接着一盏灯亮了。','六封信终于到了。原来，收件人一直是彼此。','从今往后，想说的话，可以当面说了。']
    ],
    [
      ['打烊前，邮筒里又响了一声。','这回是两张车票。一张从国贸出发，一张从玺萌出发。','下班啦！赶在末班车前，去见那个想见的人。'],
      ['车门打开，两个人在同一站下了车。','走过那么远的路，最喜欢的还是走向你的这几步。','今天的信，我们牵着手送回家。']
    ]
  ];
  function duration(chapter,outro) {
    return chapter>=5&&outro?13:12;
  }
  function caption(chapter,outro,seconds) {
    const lines=captions[chapter]?.[outro?1:0];
    if(!lines)return '';
    return lines[seconds<4?0:seconds<(duration(chapter,outro)===13?8.3:8)?1:2];
  }

  const images=new Map();
  function load(name) {
    if(!images.has(name)&&typeof Image!=='undefined') {
      const im=new Image();
      const path='art/'+name;
      im.src=window.artURL?window.artURL(path):path;
      images.set(name,im);
    }
    return images.get(name);
  }
  function preload(chapter) {
    load(chapter<4?'cine-east.webp':'cine-west.webp');
    load('cine-props.webp');load('guardians.webp');load('supplies.webp');
  }
  function clamp(x) {return min(1,max(0,x));}
  function tween(t,a,b) {
    const p=clamp((t-a)/(b-a));
    return p*p*(3-2*p);
  }
  function mix(a,b,p){return a+(b-a)*p}
  function rect(c,x,y,w,h,color) {
    c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h));
  }
  function pixelLine(c,x0,y0,x1,y1,w,color) {
    const steps=max(1,Math.ceil(max(abs(x1-x0),abs(y1-y0))/w));
    for(let j=0;j<=steps;j++)rect(c,mix(x0,x1,j/steps)-w/2,mix(y0,y1,j/steps)-w/2,w,w,color);
  }
  function spark(c,x,y,r,col=ivory) {
    if(r<1)return;
    rect(c,x-r,y-1,2*r,3,col);rect(c,x-1,y-r,3,2*r,col);
    if(r>5)rect(c,x-2,y-2,5,5,'#fffaf1');
  }
  function glimmer(c,x,y,t,n=9,r=56,col=gold) {
    for(let j=0;j<n;j++){
      const a=t*.9+j*2.423;
      const d=r*(.73+.27*sin(t+j*4));
      spark(c,x+cos(a)*d,y+.74*sin(a)*d,3+3*sin(j*5+t*4),col);
    }
  }
  function light(c,x,y,r,col) {
    const gradient=c.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,col+'9a');gradient.addColorStop(.47,col+'42');gradient.addColorStop(1,col+'00');
    c.fillStyle=gradient;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function sprite(c,img,sx,sy,w,h,x,y,size,angle=0,flip=false) {
    if(!img?.naturalWidth||size<=0)return;
    const width=round(size),height=round(size*h/w);
    c.save();c.translate(round(x),round(y));c.rotate(angle);
    if(flip)c.scale(-1,1);
    c.drawImage(img,sx,sy,w,h,-round(width/2),-round(height/2),width,height);
    c.restore();
  }
  const dims=[[318,194],[318,204],[218,238],[262,238],[318,128],[307,238],[168,238],[318,112],[172,238]];
  function prop(c,id,x,y,size,angle=0,flip=false) {
    const [w,h]=dims[id];
    sprite(c,load('cine-props.webp'),id%3*320+1,floor(id/3)*240+1,w,h,x,y,size,angle,flip);
  }
  function token(c,id,x,y,w,angle=0) {
    sprite(c,load('supplies.webp'),id%4*128+1,floor(id/4)*128+1,126,126,x,y,w,angle);
  }
  function guardian(c,id,x,y,w,t) {
    sprite(c,load('guardians.webp'),id%3*224,floor(id/3)*224,224,224,x,y,w,.066*sin(3*t));
  }
  function shadow(c,x,y,r) {
    c.fillStyle='#24193960';
    c.beginPath();c.ellipse(x,y,r,r*.16,0,0,tau);c.fill();
  }
  function actor(c,role,x,y,h,face,t,run=false,air=false) {
    const step=abs(sin(t*9+role*.95));
    const pose=run?2+(sin(t*9+role*.95)<0?1:0):0;
    y-=run?step*h*.052:sin(t*3.2+role)*h*.013;
    c.save();
    c.translate(round(x),round(y));
    if(run)c.rotate(.048*face*sin(t*9+role*.95));
    if(window.Wardrobe?.draw){
      window.Wardrobe.draw(c,role,pose,0,0,h,face,{t,run,air,vy:air?-1:0});
    }else{
      const im=load((role?'lamb':'tig')+pose+'.png');
      if(im?.naturalWidth){
        const w=round(im.naturalWidth*h/im.naturalHeight);
        if(face!==(role?-1:1))c.scale(-1,1);
        c.drawImage(im,-w/2,-h,w,h);
      }
    }
    c.restore();
  }
  function pair(c,t,x,y,h,gap,run=false,air=false) {
    for(const r of [0,1]){
      const px=x+(r-.5)*gap;
      if(!air)shadow(c,px,y,h*.36);
      actor(c,r,px,y,h,r?-1:1,t,run,air);
    }
  }
  function backdrop(c,chapter,outro) {
    const sheet=load(chapter<4?'cine-east.webp':'cine-west.webp');
    if(sheet?.naturalWidth)c.drawImage(sheet,outro?640:0,(chapter%4)*360,640,360,0,0,960,540);
    else rect(c,0,0,960,540,'#221b46');
  }
  function atmosphere(c,t,kind,n) {
    for(let i=0;i<n;i++){
      const near=(i%4+1)/4;
      const p=(t*(.065+near*.048)+i*.38197)%1;
      const speed=kind==='snow'?31:kind==='storm'?-167:20;
      const x=(i*233+10000+sin(i*4.1+t)*14+t*speed*(.5+near))%1024-32;
      const y=p*582-20;
      const side=2+round(3*near);
      if(kind==='storm')pixelLine(c,x,y,x-10,y+4,2,'#ebf6ff99');
      else if(kind==='petals'){
        rect(c,x,y,side*1.6,side,'#ffb3cd');
        rect(c,x+2,y+(sin(i+t*3)>0?-2:2),side,side,'#ffe2dd');
      } else rect(c,x,y,side,side,i%3?'#ffffffbc':'#f6ebff76');
    }
  }
  function stardust(c,t,n=35,top=218) {
    for(let j=0;j<n;j++)spark(c,(j*173+33)%953,12+(j*61)%top,4*sin(j*3.37+t*2.6),ivory);
  }
  function water(c,t,top,bottom) {
    for(let i=0;i<41;i++) {
      const x=(i*187+13*t)%1014-32;
      const k=.5+.5*sin(t*2+i*5.19);
      const y=top+i*31%(bottom-top);
      rect(c,x,y,k*24,2,i%3?'#a4e6ff8d':'#ffe0c7b0');
      if(i%7===0)spark(c,x+3,y,k*6);
    }
  }
  function airborne(c,t,x0,y0,x1,y1,bend,size,tilt=0) {
    const p=clamp(t);
    const x=mix(x0,x1,p),y=mix(y0,y1,p)-bend*sin(PI*p);
    for(let j=1;j<10;j++){
      const q=p-j*.024;
      if(q>0&&q<1)spark(c,mix(x0,x1,q),mix(y0,y1,q)-bend*sin(PI*q),4-j*.3,gold);
    }
    prop(c,1,x,y,size,tilt+.18*sin(6*p));
  }
  function wave(c,t,mean,amp,fill,speed=1) {
    c.beginPath();c.moveTo(-30,560);
    for(let x=-30;x<996;x+=5){
      const y=mean+amp*(.76*sin(x*.019+speed*t*2.6)+.24*sin(x*.059-speed*t*3));
      c.lineTo(x,round(y));c.lineTo(x+5,round(y));
    }
    c.lineTo(996,560);c.closePath();c.fillStyle=fill;c.fill();
  }
  function clouds(c,t) {
    for(let i=0;i<9;i++){
      const x=1080-((t*(45+i%3*31)+i*199)%1320);
      const y=420+i*19%143;
      c.fillStyle=i%3?'#ffddedbc':'#ffeff9cf';
      for(let j=0;j<6;j++){
        c.beginPath();c.arc(x+32*j,y+28*cos(j*1.5),41+(j%3)*21,0,tau);c.fill();
      }
    }
  }
  function wheel(c,x,y,t) {
    for(let j=0;j<4;j++){
      c.save();c.translate(x,y);c.rotate(t+j*PI/2);
      rect(c,-3,-80,6,81,'#683648');
      rect(c,-17,-84,23,61,'#6f3841');rect(c,-14,-80,17,55,'#fff0c4');
      for(let l=1;l<5;l++)rect(c,-14,-79+l*11,18,2,'#d99160');
      c.restore();
    }
    for(const [r,col] of [[11,plum],[7,'#e6964a'],[4,ivory]]){
      c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
    }
  }
  function bubble(c,x,y,r){
    c.beginPath();c.arc(x,y,r,0,tau);
    c.fillStyle='#6aefff25';c.fill();
    c.strokeStyle='#abedff9c';c.lineWidth=r>20?3:1.7;c.stroke();
    c.beginPath();c.arc(x,y,r*.86,-2.46,-1.94);
    c.strokeStyle='#eeffff';c.lineWidth=r>20?5:2;c.stroke();
  }
  function firework(c,x,y,t,col) {
    if(t<0||t>2.6)return;
    if(t<.8){
      const now=mix(435,y,t/.8);
      pixelLine(c,x,now,x,now+22,3,col);spark(c,x,now,5);return;
    }
    const p=(t-.8)/1.8;
    c.save();c.globalAlpha*=1-p*p;
    for(let i=0;i<26;i++) {
      const a=i*tau/26;
      const r=(96+(i%2)*38)*Math.sqrt(p);
      const px=x+r*cos(a),py=y+r*sin(a)+p*p*66;
      pixelLine(c,px,py,px-12*cos(a),py-12*sin(a)-p*12,3,col);
      spark(c,px,py,5-p*3,ivory);
    }
    c.restore();
  }

  function firstWind(c,t) {
    const rush=tween(t,1.6,4.4);
    const step=tween(t,.25,3);
    const fly=tween(t,7,11.5);
    const gap=mix(775,288,step);
    const center=470+229*fly;
    for(let j=0;j<13;j++){
      const q=(t-1.75-j*.16)/4.8;
      if(q>=0&&q<=1){
        const x=mix(110+54*j,486,q)+164*sin(q*tau+j)*sin(q*PI);
        const y=mix(308,138,q)-91*sin(PI*q)+43*cos(q*tau+j);
        prop(c,1,x,y,(1-q)*61+17,j+q*4);
      }
    }
    const g=tween(t,3.3,5.7)*(1-tween(t,8.2,11.1));
    if(g>0)guardian(c,0,508+256*fly,148+12*sin(3*t),154*g,t);
    if(t<7.8)pair(c,t,center,459,151,gap,step<.99);
    else {
      for(let r=0;r<2;r++){
        const x=center+(r-.5)*gap;
        actor(c,r,x,459,151,1,t,true);
      }
    }
    airborne(c,tween(t,6.7,10.45),486,291,976,123,61,82+32*rush);
    atmosphere(c,t,'petals',round(rush*16));
  }
  function cloudPlane(c,t) {
    const q=tween(t,0,11.9);
    const x=mix(-250,480,tween(t,.01,3.1))+642*tween(t,9.2,12);
    const y=298+19*sin(t*1.69)-80*tween(t,9,12);
    guardian(c,0,790-116*q,120+18*cos(2.5*t),118,t);
    for(let j=0;j<4;j++){
      const dx=x-192-j*33;
      pixelLine(c,dx,y+33+j*8,dx-49,y+42+j*8,3,'#fff6dcc5');
    }
    c.save();c.translate(x,y);c.rotate(-.075+.043*sin(t*1.9));
    actor(c,0,-89,-4,128,1,t,false,true);
    actor(c,1,18,4,126,-1,t,false,true);
    prop(c,0,0,61,432,-.045);
    prop(c,1,-9,-25,61,.05);
    c.restore();
    clouds(c,t);
    if(t>3.8&&t<8.7)airborne(c,tween(t,3.8,8.7),728,103,x-9,y-25,55,47);
  }

  function shore(c,t) {
    const swell=sin(PI*tween(t,1.4,6.2));
    const q=tween(t,.1,5);
    const pos=mix(300,632,q);
    const beachY=430+sin(t*2)*4;
    const retreat=112*swell;
    for(let r=0;r<2;r++) {
      const x=647+r*144+retreat*.76-58*tween(t,5,9);
      shadow(c,x,462,49);
      actor(c,r,x,462-42*swell,126,-1,t,swell>.4);
    }
    const surf=442-119*swell;
    wave(c,t,surf+12,13,'#d1fff568');
    wave(c,t,surf+22,13,'#39a9d378');
    for(let i=0;i<29;i++){
      const p=(t*.84+i*.295)%1;
      const x=77+(i*101)%614+45*p;
      const y=surf-26-114*sin(PI*p)*swell;
      rect(c,x,y,2+i%4,2+i%4,'#e1f8ffb5');
    }
    const carry=tween(t,5.2,8);
    const crabX=mix(100,420,tween(t,4.6,7.5))-151*tween(t,9,12);
    if(t>4.3)guardian(c,1,crabX,beachY-87,172*tween(t,4.3,5.2),t);
    const shellX=mix(pos,crabX+48,carry);
    prop(c,2,shellX,surf-39-45*carry,97+.5*carry,.32*sin(t*2));
    prop(c,1,shellX-20,surf-68-45*carry,50,-.19);
  }
  function lighthouse(c,t) {
    const angle=PI-.19-.36*sin(t*.8);
    c.save();c.translate(829,146);c.rotate(angle);
    const beam=c.createLinearGradient(0,0,750,0);
    beam.addColorStop(0,'#fff9b8ac');beam.addColorStop(1,'#ffe8b600');
    c.fillStyle=beam;
    c.beginPath();c.moveTo(0,-4);c.lineTo(785,-106);c.lineTo(785,106);c.lineTo(0,4);c.fill();
    c.restore();
    light(c,829,146,46,'#ffd48d');stardust(c,t,36);water(c,t,288,395);
    const together=tween(t,1,5);
    pair(c,t,544,477,158,396-177*together,together<.99);
    const lift=tween(t,4,6);
    const x=mix(173,548,tween(t,.8,4.7));
    const y=422-77*lift+sin(t*3)*4;
    guardian(c,1,179,404+6*sin(3*t),118,t);
    prop(c,2,x,y,98,.1*sin(t*2));glimmer(c,x,y,t,9,70);
    if(t>7.7)airborne(c,tween(t,7.7,12),546,328,923,-35,72,66);
  }
  function grove(c,t) {
    const rush=tween(t,1,8);
    wheel(c,150,171,t*.65+.054*t*t);
    for(let i=0;i<9;i++){
      const q=(t*.149+i*.158)%1;
      token(c,6,942-996*q,80+246*q+73*sin(q*6.2+i),39+(i%3)*8,-3*q);
    }
    guardian(c,2,458+203*sin(t*.75),184+43*sin(t*1.5),156,t);
    prop(c,1,458+204*sin(t*.75)+112*cos(t*3.2),184+45*sin(t*1.5)+72*sin(t*3.2),74,t*2.3);
    const x=86+531*rush;
    actor(c,0,x,453,135,1,t,rush<1);
    actor(c,1,807-56*rush,455,129,-1,t);
    prop(c,3,718-30*rush,421+sin(t*3)*4,106);
    atmosphere(c,t,'petals',10);
  }
  function market(c,t) {
    const x=639+16*sin(t*1.4);
    pair(c,t,482,461,168,392-141*tween(t,7.8,11),false);
    const basket=mix(x-50,486,tween(t,7.4,10.4));
    const hops=abs(sin(PI*(t-.5)/2.1));
    for(let i=0;i<3;i++){
      const q=(t-.75-i*2.1)/1.92;
      if(q>=0&&q<1)token(c,6,mix(313,basket,clamp(q)),368-174*sin(PI*q),61,q*5);
    }
    prop(c,3,basket,427-7*hops,138,.04*sin(3*t));
    if(t>6){
      const q=tween(t,6,8);
      prop(c,1,basket-20,417-134*q,q*96,-.095);
      glimmer(c,basket-20,417-134*q,t,7,76);
    }
    const wrap=tween(t,9.25,10.25);
    if(wrap>0)prop(c,5,486,392,wrap*166);
    for(let i=0;i<6;i++)spark(c,85+i*156,120+21*sin(i*5),3+3*sin(t*3+i),gold);
  }

  function dive(c,t) {
    const drop=tween(t,0,6);
    const x=490+55*sin(t*1.12),y=149+176*drop+29*sin(t*2.4);
    for(let i=0;i<25;i++) {
      const p=(i*.124+t*.13)%1;
      bubble(c,(i*127)%976+17*cos(t+i),565-601*p,3+i%7);
    }
    for(let r=0;r<2;r++){
      const cx=(r?812:132)+(r?-1:1)*117*drop;
      const cy=-105+414*tween(t,.51+r*.24,4.6+r*.31)+28*sin(t*1.6+r);
      actor(c,r,cx,cy+48,119,r?-1:1,t,false,true);
      bubble(c,cx,cy,89);
    }
    const arrival=tween(t,4.1,8.1);
    light(c,x,y,116,'#91fbe3');prop(c,1,x,y,84,.17*cos(t*1.74));
    if(arrival>0){
      guardian(c,3,x-22,585-298*arrival+17*sin(2*t),177,t);
      glimmer(c,x,y,t,8,131,mint);
    }
  }
  function boat(c,t) {
    stardust(c,t,39,195);water(c,t,298,539);
    const x=mix(71,501,tween(t,0,7))+23*tween(t,7,11.8);
    const y=378+7*sin(t*2.1);
    for(let j=0;j<5;j++){
      const q=(t*.66+j*.21)%1;
      rect(c,x-191-q*106,y+47+sin(q*5)*5,28*(1-q),3,'#b0eaffae');
    }
    c.save();c.translate(x,y);c.rotate(.03*sin(t*1.8));
    pair(c,t,0,8,131,120,false,true);
    prop(c,4,0,-12,472);
    light(c,183,-59,48,'#ffbd5d');
    c.restore();
    const v=tween(t,2.7,7.7), w=tween(t,8,10.6);
    const sy=481-221*v-113*w;
    const sx=mix(798,525,v);
    guardian(c,3,830-70*v,484+39*cos(t*1.8)+88*w,126,t);
    light(c,sx,sy,96,'#ffc95b');token(c,2,sx,sy,72*(1-w),t*.38);
    prop(c,1,sx,sy,95*w,.13*sin(t*2));
    glimmer(c,sx,sy,t,13,63);
  }

  function rope(c,x,y,x2,y2,t,scarf=false) {
    const n=34;
    const width=scarf?21:6;
    for(let j=0;j<=n;j++){
      const p=j/n;
      const xx=mix(x,x2,p), yy=mix(y,y2,p)+sin(PI*p)*(12+6*sin(p*7+t*3));
      rect(c,xx-width*.35,yy,width*.82,width+5,'#752044');
      rect(c,xx-width*.35,yy,width*.74,width,'#dd4153');
      if(scarf&&j%5===1)rect(c,xx-2,yy+3,5,13,'#ffac7e');
    }
  }
  function snowbound(c,t) {
    const p=tween(t,.13,9);
    const x=59+398*p, y=477-12*p;
    const slide=tween(t,3.45,6.15);
    const gap=206-39*slide;
    for(let i=0;i<12;i++){
      if(x<96+i*42)continue;
      const a=90+i*42;
      rect(c,a,482+(i%2?5:-4),12,5,'#989fca');
      rect(c,a+5,481+(i%2?5:-4),3,3,'#6672ac');
    }
    actor(c,0,x,y,127,1,t,p<.99);
    actor(c,1,x+gap,y-6,137,1,t,p<.99);
    rope(c,x+25,y-53,x+gap-30,y-63,t);
    const yakX=mix(1130,793,tween(t,3.7,7.2));
    shadow(c,yakX,441,78);
    guardian(c,4,yakX,343-7*abs(sin(t*5)),199,t);
    prop(c,1,yakX-6,255+8*sin(t*2),57,-.05);
    atmosphere(c,t,'storm',115);
  }
  function goldPeak(c,t) {
    // The ridge lights from the highest point down, then the valley emerges.
    const a=tween(t,1.35,8.55);
    const gr=c.createLinearGradient(0,-248+a*863,0,21+a*863);
    gr.addColorStop(0,'#262e6c00');gr.addColorStop(1,'#151e59b7');
    c.fillStyle=gr;c.fillRect(-40,-40,1040,620);
    if(a>.08){
      light(c,595,49,40+149*a,'#ffe188');
      glimmer(c,591,64,t,8,51*a,gold);
    }
    const v=tween(t,.1,4);
    guardian(c,4,807+151*v,379+7*sin(t*4),125*(1-.4*v),t);
    const gap=294-154*tween(t,3.7,8.5);
    pair(c,t,460,468,150,gap,t>3.7&&t<8.4);
    rope(c,433-gap/2,406,487+gap/2,407,t,true);
    prop(c,1,460,287+(1-v)*65+10*sin(t*1.92),91,.11*cos(t*2.7));
    atmosphere(c,t,'snow',22);
  }
  function unlit(c,t) {
    const q=tween(t,.1,4.68);
    const positions=[[112,175],[371,241],[512,267]];
    for(let j=0;j<3;j++){
      const [x,y]=positions[j];
      const pulse=1-tween(t,2.6+j*.85,3.5+j*.85);
      if(pulse)light(c,x,y,(54-j*10)*pulse,'#ff9328');
    }
    const x=mix(-131,597,tween(t,2.42,8.2));
    for(let j=7;j>0;j--){
      const xx=x-51*j;
      const yy=151+47*sin(t*2.15-j*.41);
      prop(c,6,xx,yy,66-j*4,.1*sin(t*3-j*.5));
    }
    guardian(c,5,x,151+47*sin(t*2.15),155,t);
    airborne(c,tween(t,1.5,8.6),166,272,710,157,64,78);
    pair(c,t,464,464,151,847-607*q,q<.99);
    if(t>6) {
      const bright=tween(t,6,9);
      for(let i=0;i<2;i++){
        const a=332+i*270,y=309+8*sin(t*2+i);
        light(c,a,y,68*bright+1,'#ffbb3d');token(c,2,a,y,51*bright);
      }
    }
    atmosphere(c,t,'snow',54);
  }
  function hearts(c,x,y,t,p) {
    const n=floor(66*p);
    for(let j=0;j<n;j++){
      const a=j*tau/65;
      const xx=x+6.6*16*sin(a)**3;
      const yy=y-6.6*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a));
      if(j%6===0)spark(c,xx,yy,5+sin(j+t*3)*3,ivory);
      else rect(c,xx-2,yy-2,4,4,j%3?rose:gold);
    }
  }
  function festival(c,t) {
    const q=tween(t,0,5.4);
    const x=mix(-122,1216,q);
    for(let i=0;i<8;i++){
      const xx=x-i*50;
      const yy=126+38*sin(t*2-i*.42);
      if(i===0)guardian(c,5,xx,yy,127,t);
      else{
        light(c,xx,yy,37,'#f97945');
        prop(c,6,xx,yy,47-i*2,.12*sin(t*1.8+i));
      }
    }
    for(let j=0;j<6;j++){
      const k=tween(t,2.4+j*.39,8.25+j*.20);
      const b=300+(j%2)*408;
      const y=mix(347,191+101*sin(j*.92+3.69),k);
      prop(c,1,mix(b,161+124*j,k),y-62*sin(PI*k),k*69,(j-2.5)*.115);
    }
    firework(c,204,131,t-5.2,rose);
    firework(c,783,128,t-8.2,gold);
    firework(c,383,130,t-10.2,mint);
    const near=tween(t,1.7,6.18);
    const gap=499-385*near;
    pair(c,t,488,471,164,gap,near>0&&near<.98);
    if(t>7.35)hearts(c,492,178,t,tween(t,7.35,10.96));
    atmosphere(c,t,'petals',20);
  }
  function carriage(c,x,y,size,direction,t) {
    prop(c,7,x,y,size,0,direction===1);
    const w=size*.066;
    const head=x+direction*size*.445, yy=y+size*.046;
    light(c,head,yy,w,'#ffca7a');
    for(let i=0;i<3;i++){
      const p=(t*2+i/3)%1;
      const offset=x-direction*(size*.50+p*36);
      rect(c,offset,y+(i-1)*size*.05,24*(1-p),2,'#ffc69c9f');
    }
  }
  function subway(c,t) {
    const k=tween(t,1.2,5.36);
    const leave=tween(t,7.6,11.66);
    const x=1192-909*k-1126*leave;
    for(let i=0;i<3;i++)carriage(c,x+369*i,239,376,-1,t);
    const bx=284, by=434;
    const v=tween(t,.3,3.3);
    prop(c,8,bx,by-47,91+.8*sin(t*3));
    for(const role of [0,1]){
      const dir=role?1:-1;
      const beginX=role?1051:-70;
      const px=mix(beginX,role?743:153,v);
      const py=482+8*role;
      actor(c,role,px,py,138,-dir,t,v<.99);
      const delay=3+role*.42;
      const reveal=tween(t,delay,delay+2.4);
      if(reveal>0)airborne(c,reveal,bx,by-65,px-dir*52,py-69,111,73*min(1,4*reveal));
    }
    if(t>6.3)glimmer(c,480,244,t,17,168,gold);
    atmosphere(c,t,'snow',20);
  }
  function together(c,t) {
    const q=tween(t,.45,5.3);
    const gap=894-767*q;
    for(let r=0;r<2;r++){
      const x=480+(r-.5)*gap;
      const hop=29*sin(PI*tween(t,4.64,5.76));
      shadow(c,x,468,55);
      actor(c,r,x,467-hop,141+33*q,r?-1:1,t,q<.992,hop>1);
    }
    if(t>5.25){
      const lift=tween(t,5.25,9.40);
      prop(c,1,480,352-229*lift+4*sin(3*t),76-25*lift,.09*sin(1.7*t));
      hearts(c,480,143,t,tween(t,7.1,10.6));
      glimmer(c,480,167,t,9,112);
    }
    atmosphere(c,t,'petals',26);stardust(c,t,17,135);
  }

  const scripts=[
    [firstWind,cloudPlane],[shore,lighthouse],[grove,market],[dive,boat],
    [snowbound,goldPeak],[unlit,festival],[subway,together]
  ];
  const sounds=[
    [[[2.7,'wind'],[5.1,'bell'],[7.5,'plane']],[[.7,'plane'],[4.2,'bell'],[9.5,'wind']]],
    [[[.8,'wind'],[2.5,'wave'],[6.5,'splash']],[[.7,'wave'],[4.7,'bell'],[8,'rise']]],
    [[[.6,'wind'],[3.2,'fruit'],[6.2,'fruit'],[9.7,'fruit']],[[2.6,'fruit'],[4.7,'fruit'],[6.8,'fruit'],[9.8,'bell']]],
    [[[.7,'wave'],[3,'splash'],[8,'bell']],[[1.6,'wave'],[4.7,'splash'],[7,'rise'],[9,'bell']]],
    [[[.5,'wind'],[3,'wind'],[6.5,'bell']],[[1,'wind'],[5.6,'rise'],[8.8,'heart']]],
    [[[.8,'wind'],[3,'bell'],[8,'rise']],[[1,'bell'],[6,'firework'],[9,'firework'],[11,'firework']]],
    [[[.8,'bell'],[2.8,'train'],[5.2,'bell'],[8.8,'train']],[[.5,'train'],[5.3,'heart'],[9.5,'rise']]]
  ];
  function cues(chapter,outro) {
    return sounds[chapter][outro?1:0].map(([time,kind])=>({time,kind}));
  }
  function draw(c,chapter,outro,seconds) {
    const len=duration(chapter,outro);
    const t=max(0,min(len,seconds));
    const p=t/len;
    const z=1.015+.056*tween(t,0,len);
    c.save();
    c.imageSmoothingEnabled=false;
    c.beginPath();c.rect(0,0,960,540);c.clip();
    c.save();
    c.translate((1-z)*(outro?416:529),(1-z)*283);
    c.scale(z,z);
    backdrop(c,chapter,outro);
    scripts[chapter][outro?1:0](c,t);
    c.restore();
    const frame=round(26-11*sin(PI*p));
    rect(c,0,0,960,frame,'#151229');rect(c,0,540-frame,960,frame,'#151229');
    const fade=1-tween(t,.03,.53)*tween(len-t,.03,.49);
    if(fade>0)rect(c,0,0,960,540,'rgba(21,18,41,'+fade+')');
    c.restore();
  }
  window.Cinema={draw,caption,duration,cues,preload};
})();
