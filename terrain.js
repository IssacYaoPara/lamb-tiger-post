// The scenery uses a 2-world-unit pixel grid. Only animated glints, signs
// and game objects are redrawn per frame; terrain textures are tiles in memory.
(() => {
  'use strict';
  const {sin, cos, round, floor, min, max, PI} = Math;
  const dark = '#251937';
  const paper = '#fff4d8';
  const gold = '#ffcb59';
  const mint = '#6ff6d6';
  const roles = ['#ffbb4d', '#ff86ae'];
  const faces = [
    ['.###.....###.', '##a#######a##', '#aaa#a#a#aaa#', '.#aa#a#a#aa#.', '.#aaaaaaaaa#.',
      '.##a#aaa#a##.', '.#aawwwwwaa#.', '.##ww###ww##.', '..#wwwwwww#..', '...#######...'],
    ['...###.###...', '..#www#www#..', '.#wwwwwwwww#.', '.#wwwwwwwwa#.', '##waaaaaa#aa#',
      '#a#a#aaa#a#a#', '.##aaaaaaa##.', '..#aaa#aaa#..', '...#aaaaa#...', '....#####....']
  ];
  const plates = new Map();
  const themes = [
    // lip light, cap, fringe, trim, stone, stone light, shadow, mortar
    ['#fff9a3','#c8de61','#84b344','#425c49','#aa554c','#d57850','#793b49','#49283e'],
    ['#fff8c6','#ffc26b','#ee9052','#ae6256','#91617a','#c37a73','#6f4c6a','#402e51'],
    ['#fff57d','#a6e550','#53ae4d','#23704b','#a05139','#c8733f','#733a38','#512337'],
    ['#c3fff5','#64efd7','#29a9b9','#3969a6','#3b4e90','#6275ba','#313c78','#202149'],
    ['#ffffff','#d9f7ff','#95cbf9','#638acc','#655d93','#9b86ad','#514779','#342d5b'],
    ['#fff2bd','#86d3ce','#419a9d','#24566e','#a83c50','#ed684d','#75304e','#451f46'],
    ['#fff5b4','#ffca4b','#ed9139','#7b5262','#495474','#768bad','#303652','#21213b']
  ];

  function rng(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function box(c,x,y,w,h,col) {
    c.fillStyle = col;
    c.fillRect(round(x),round(y),round(w),round(h));
  }
  function cut(c,x,y,w,h,col,k=1) {
    box(c,x+k,y,w-2*k,h,col);
    box(c,x,y+k,w,h-2*k,col);
  }
  function motif(c, rows, palette, x, y, p=1) {
    for (let j=0; j<rows.length; j++) {
      for (let i=0; i<rows[j].length; i++) {
        const color = palette[rows[j][i]];
        if (color) box(c,x+i*p,y+j*p,p,p,color);
      }
    }
  }
  function spark(c,x,y,r,col=paper) {
    if (r < 1) return;
    box(c,x-r,y-1,2*r+1,2,col);
    box(c,x-1,y-r,2,2*r+1,col);
    box(c,x-1,y-1,3,3,'#ffffff');
  }
  function heart(c,x,y,unit,color) {
    motif(c,['.##.##.','#######','#######','.#####.','..###..','...#...'],
      {'#':color},x-unit*3.5,y-3*unit,unit);
  }

  function rock(c,x,y,w,h,p,rand) {
    cut(c,x,y,w,h,p[4]);
    box(c,x+1,y,w-2,1,p[5]);
    box(c,x+1,y+1,1,1,p[5]);
    box(c,x+1,y+h-1,w-2,1,p[6]);
    box(c,x+w-2,y+h-2,2,1,p[6]);
    if (w>7 && h>4) {
      const u=x+2+floor(rand()*(w-5));
      box(c,u,y+2,2,1,p[6]);
      if (rand()<.4) box(c,u-1,y+3,1,1,p[7]);
    }
  }
  function masonry(c,w,h,p,rand) {
    box(c,1,2,w-2,h-3,p[7]);
    c.save();
    c.beginPath();c.rect(1,2,w-2,h-3);c.clip();
    for(let y=3; y<h; ) {
      const row=6+floor(rand()*3);
      for(let x=1-floor(rand()*12); x<w; ) {
        const width=8+floor(rand()*11);
        rock(c,x,y,width-1,row-1,p,rand);
        x+=width;
      }
      y+=row;
    }
    c.restore();
  }
  function grass(c,w,p,index,rand) {
    for(let x=1;x<w-4;x+=4+floor(rand()*6)) {
      const h=1+floor(rand()*3);
      box(c,x,3,3,h+1,p[3]);
      box(c,x+1,3,1,h,p[2]);
      if(rand()<.63) {
        box(c,x,-h,1,h,p[2]);
        box(c,x-1,-h,1,1,p[1]);
        box(c,x+2,1-h,1,h,p[1]);
      }
    }
    for(let x=6+floor(22*rand());x<w-5;x+=28+floor(rand()*45)) {
      box(c,x,-3,1,3,p[3]);
      box(c,x+1,-2,2,1,p[2]);
      if(index===3) {
        cut(c,x-2,-6,5,3,'#7458ba');
        box(c,x-1,-6,3,1,'#f6bfec');
        box(c,x,-4,1,1,'#e7b6ff');
      } else {
        const pink=rand()>.5?'#ff9a90':'#fff4b2';
        cut(c,x-2,-6,5,4,pink);
        box(c,x,-5,1,2,'#ec873b');
        box(c,x-1,-6,1,1,'#ffffff');
      }
    }
  }
  function vine(c,x,y,index,rand) {
    const color=index===3?'#2d8c9a':'#418748';
    const light=index===3?'#61ebcd':'#8fca46';
    const len=4+floor(rand()*8);
    for(let j=0;j<len;j++) {
      const u=x+round(sin(j*.53));
      box(c,u-1,y+j,2,1,dark);
      box(c,u,y+j,1,1,color);
      if(j%3===1){
        const left=j%2===1?u-3:u+1;
        cut(c,left,y+j-1,3,3,color);
        box(c,left+1,y+j-1,1,1,light);
      }
    }
    if(index===2 && rand()<.66) {
      cut(c,x-3,y+len-2,7,6,dark);
      cut(c,x-2,y+len-2,5,5,'#f67922');
      box(c,x-1,y+len-2,2,2,'#ffda57');
      box(c,x,y+len-3,2,1,light);
    }
  }
  function natural(c,w,h,index,rand,deep) {
    const p=themes[index];
    cut(c,0,0,w,h,dark,2);
    masonry(c,w,h,p,rand);
    box(c,0,2,w,2,p[3]);
    box(c,1,1,w-2,2,p[1]);
    box(c,2,0,w-4,1,p[0]);
    for(let x=1;x<w-2;){
      const n=min(w-x-1,2+floor(rand()*7));
      box(c,x,2,n,1,rand()<.28?p[1]:p[2]);
      if(rand()>.44) box(c,x,1,1,1,p[0]);
      x+=n;
    }
    if(index===1) {
      for(let x=3;x<w-4;x+=5+floor(rand()*8)) {
        box(c,x,3,3,1,p[2]);
        if(rand()<.45) box(c,x,2,1,1,p[0]);
        if(rand()<.15 && x+7<w){
          motif(c,['..aa..','.abba.','acccca','.dddd.'],
            {a:'#fff3d4',b:'#f7a8be',c:'#dc778b',d:p[3]},x,-3);
        }
      }
    } else if(index===4) {
      for(let x=2;x<w-8;x+=9+floor(rand()*11)) {
        const size=3+floor(rand()*5);
        cut(c,x,1,size+1,4,p[2]);
        box(c,x+1,1,size-1,3,p[1]);
        box(c,x+1,0,size-1,2,paper);
        if(rand()<.33)cut(c,x,-2,size,3,p[0]);
        if(!deep && rand()<.6) {
          const icicle=2+floor(rand()*7);
          box(c,x,h-1,3,icicle,p[3]);
          box(c,x,h-1,1,icicle,p[1]);
          box(c,x+1,h+icicle-1,1,2,p[2]);
        }
      }
    } else {
      grass(c,w,p,index,rand);
      if(!deep)for(let x=6+floor(rand()*10);x<w-5;x+=18+floor(rand()*26)) {
        if(rand()<.68)vine(c,x,h-2,index,rand);
      }
    }
    if(!deep) {
      for(let x=3;x<w-6;x+=6+floor(rand()*11)) {
        const size=min(w-2-x,3+floor(rand()*8));
        const depth=2+floor(rand()*3);
        cut(c,x-1,h-3,size+2,depth+2,dark);
        cut(c,x,h-3,size,depth,p[6]);
        box(c,x+1,h-3,size-2,1,p[4]);
      }
    }
  }
  function eaves(c,w,h,rand,deep) {
    const p=themes[5];
    cut(c,0,0,w,h,dark,2);
    if(deep)masonry(c,w,h,p,rand);
    box(c,1,5,w-2,4,p[4]);
    box(c,1,5,w-2,1,'#ffe695');
    for(let x=3;x<w-3;x+=9) {
      box(c,x,6,2,3,p[6]);box(c,x+1,7,1,1,p[5]);
    }
    box(c,1,1,w-2,3,p[3]);
    box(c,1,1,w-2,2,p[1]);
    for(let x=2;x<w-2;x+=6) {
      cut(c,x,1,4,4,p[3]);
      box(c,x,2,3,1,p[2]);box(c,x+1,1,1,2,p[1]);
      box(c,x,0,min(6,w-x-1),1,p[0]);
    }
    for(const x of [3,w-8]) {
      box(c,x-1,8,7,3,p[7]);box(c,x,8,5,2,p[5]);box(c,x+1,8,2,1,p[0]);
    }
    if(!deep && w>49) {
      const x=9+floor(rand()*(w-17));
      box(c,x,h-1,1,3,'#ae464b');
      cut(c,x-4,h+1,9,10,dark,2);
      cut(c,x-3,h+2,7,8,'#e84440',2);
      box(c,x-1,h+2,3,8,'#ff9951');
      box(c,x-2,h+3,1,4,'#ffe49c');
      box(c,x-2,h+10,5,1,gold);
      box(c,x,h+11,1,3,'#ff5353');
    }
  }
  function subway(c,w,h) {
    const p=themes[6];
    cut(c,0,0,w,h,dark);
    box(c,1,1,w-2,h-2,p[6]);
    box(c,1,0,w-2,1,p[0]);
    box(c,1,1,w-2,3,p[1]);
    for(let x=1;x<w-3;x+=7) {
      for(let j=0;j<3;j++)box(c,x+2-j,j+1,min(3,w-x-2),1,dark);
    }
    box(c,1,4,w-2,1,p[2]);
    for(let x=2;x<w-2;x+=18) {
      const span=min(17,w-x-1);
      if(span<3)continue;
      cut(c,x,6,span,h-7,p[4]);
      box(c,x+1,6,span-2,1,p[5]);
      box(c,x+1,7,1,1,'#b8d9ee');
      if(span>10) {
        box(c,x+4,8,span-7,2,p[7]);
        box(c,x+5,8,span-9,1,'#6ee4ec');
        if(h>17) {
          for(let n=0;n<3;n++)box(c,x+3,12+n*2,span-6,1,p[7]);
        }
      }
    }
    if(h>24) {
      for(let x=4;x<w-6;x+=18) {
        box(c,x,19,min(11,w-x-3),h-29,p[6]);
        box(c,x,19,min(11,w-x-3),1,p[7]);
        box(c,x,19,1,h-29,p[7]);
        box(c,x+1,20,1,1,p[5]);
        box(c,x+2,h-13,3,1,'#bf6b47');
      }
      box(c,0,h-8,w,6,p[7]);
      box(c,0,h-7,w,1,p[5]);
      box(c,0,h-5,w,2,'#418998');
      for(let x=4;x<w-5;x+=24) {
        box(c,x,h-8,4,6,p[6]);box(c,x,h-8,1,6,p[5]);
      }
    }
  }
  function bridge(c,w,h,role) {
    const p=role===1?['#ffd2df','#b75575','#6b3056']:['#ffdc94','#c47532','#794044'];
    box(c,0,4,w,3,dark);
    box(c,0,5,w,1,'#dfa860');
    for(let x=0;x<w;x+=9) {
      const n=min(w-x,9);
      if(n<3)break;
      cut(c,x,0,n,h-1,dark);
      box(c,x+1,1,n-2,h-3,p[2]);
      box(c,x+1,1,n-2,h-5,p[1]);
      box(c,x+1,1,n-2,1,p[0]);
      box(c,x+2,3,1,1,dark);
      box(c,x+3,4,1,1,p[0]);
    }
    for(const x of [2,w-4]) {
      box(c,x-2,1,5,h,dark);box(c,x-1,2,3,h-2,roles[role]);box(c,x-1,2,1,h-3,paper);
    }
  }

  function tile(width,height,index,kind,variant,deep,role) {
    const key=[width,height,index,kind,variant,deep,role].join('/');
    if(plates.has(key))return plates.get(key);
    const w=Math.max(8,round(width/2)), h=Math.max(8,round(height/2));
    const img=document.createElement('canvas');
    img.width=w+8; img.height=h+26;
    const c=img.getContext('2d');
    c.translate(4,9);
    const rand=rng(w*643+variant*121+index*2209);
    if(kind==='bridge')bridge(c,w,h,role);
    else if(index===6)subway(c,w,h);
    else if(index===5)eaves(c,w,h,rand,deep);
    else natural(c,w,h,index,rand,deep);
    if(kind==='ice'){
      cut(c,0,0,w,h,'#31284f',2);
      cut(c,1,1,w-2,h-2,'#4d80d2',1);
      box(c,1,1,w-2,3,'#cefbff');
      box(c,1,4,w-2,h-7,'#77d0ef');
      box(c,1,5,w-2,1,'#a4e1ff');
      box(c,2,0,w-4,1,'#ffffff');
      for(let i=5;i<w-9;i+=16) {
        for(let j=0;j<min(h-4,9);j++){
          box(c,i+7-floor(j*.88),j+1,2,1,'#def8ff');
          box(c,i+4-floor(j*.76),j+1,1,1,'#c3f6ff');
        }
      }
    }else if(kind==='crumble'){
      for(let i=11;i<w-2;i+=18+floor(rand()*12)){
        for(let y=0;y<h-1;y++){
          const x=i+round(1.5*sin(y*.85));
          box(c,x,y,1,1,dark);box(c,x-1,y,1,1,'#ffac65');
          if(y===6)box(c,x+1,y-2,2,2,dark);
        }
      }
    }
    if(plates.size>=160)plates.delete(plates.keys().next().value);
    plates.set(key,img);
    return img;
  }

  function spring(c,x,y,w,h,t) {
    const b=round(2*sin(t*4));
    const stem=round(w*.35);
    cut(c,x-stem/2,y+5,stem,h+5,dark,3);
    cut(c,x-stem/2+3,y+6,stem-6,h+1,'#e6a872',3);
    box(c,x-stem/2+5,y+10,round(stem/3),h-5,paper);
    const height=min(22,h-2)+b;
    cut(c,x-w/2,y,w,height,dark,4);
    cut(c,x-w/2+3,y+2,w-6,height-6,'#f54e68',3);
    box(c,x-w/2+6,y+2,w-12,3,'#ffb98f');
    for(let n=-1;n<=1;n++)cut(c,x+n*w*.28-4,y+6,9,6,paper,2);
    for(const dx of [-5,4])box(c,x+dx,y+h-4,3,5,dark);
    for(let j=0;j<2;j++) {
      const top=y-13-8*j-round(2*sin(t*5));
      for(let i=-3;i<=3;i++){
        box(c,x+i*3-1,top+Math.abs(i)*2,4,4,dark);
        box(c,x+i*3-1,top+Math.abs(i)*2-2,4,3,j?paper:gold);
      }
    }
  }

  function draw(c,rect,index=0,t=0) {
    const x=round(rect.x),y=round(rect.y),w=round(rect.w);
    if(w<=0)return;
    const kind=rect.type||'solid';
    const deep=(kind==='solid' && y>=608);
    const h=deep?max(20,720-y):max(16,round(rect.h||26));
    const variant=kind==='moving'?0:Math.abs(x*37+y*11)%13;
    c.save();
    c.imageSmoothingEnabled=false;
    const visible=rect.active!==false;
    c.globalAlpha*=max(0,min(1,rect.alpha??(visible?1:.26)));
    if(kind==='bounce')spring(c,x+w/2,y,w,h,t);
    else {
      const role=rect.role??(['moon','shell','b','d'].includes(rect.group)?1:0);
      const sprite=tile(w,h,index,kind,variant,deep,role);
      c.drawImage(sprite,x-8,y-18,w+16,h+52);
      if(kind==='moving') {
        const vert=rect.axis==='y'||rect.vertical||
          Math.abs(rect.move?.y||rect.dy||0)>Math.abs(rect.move?.x||rect.dx||0);
        for(const side of [-1,1]) {
          c.save();c.translate(round(x+w/2)+side*15,y+min(15,h/2));
          if(vert)c.rotate(side*PI/2);else c.scale(side,1);
          const d=round(2*sin(t*4));
          cut(c,-12,-8,25,16,dark,3);
          for(let i=-2;i<=2;i++)box(c,3+d-Math.abs(i)*3,i*2-1,6,3,mint);
          c.restore();
        }
      } else if(kind==='ice') {
        for(let i=0;i<3;i++)spark(c,x+6+(w-12)*((.43*i+t*.24)%1),y+4,5*sin(t*2+i*1.8),'#ffffff');
      } else if(kind==='blink') {
        box(c,x+2,y,w-4,3,'#fff2fe');
        for(let n=5;n<w-3;n+=12)box(c,x+n,y+6,7,4,'#ec96f6');
        spark(c,x+12+(w-24)*(.5+.5*sin(2.5*t)),y+1,4,'#fbd1ff');
      } else if(kind==='bridge'){
        box(c,x+4,y+1,w-8,3,roles[role]);
        for(let n=12;n<w-10;n+=29) {
          const r=3*sin(t*3+n);
          if(visible && r>1)spark(c,x+n,y+3,r,paper);
        }
      }
    }
    if (rect.onlyRole === 0 || rect.onlyRole === 1) {
      const roleColor=roles[rect.onlyRole];
      const center=x+round(w/2);
      box(c,x+3,y,w-6,7,dark);
      box(c,x+4,y+1,w-8,4,roleColor);
      const emblemX=kind==='moving'?x+17:center;
      cut(c,emblemX-17,y+1,34,25,dark,4);
      cut(c,emblemX-15,y+3,30,21,roleColor,4);
      motif(c,faces[rect.onlyRole],{'#':dark,a:roleColor,w:paper},emblemX-13,y+3,2);
    }
    c.restore();
  }

  function mail(c,x,y,t,role) {
    const tint=roles[role]||'#f87d86';
    const y0=round(y+4*sin(3*t+x*.032));
    const pulse=.54+.18*sin(t*4);
    c.save();
    c.globalAlpha*=pulse;
    cut(c,x-26,y0-20,52,41,tint,7);
    c.restore();
    cut(c,x-22,y0-16,44,33,dark,4);
    cut(c,x-19,y0-13,38,27,tint,3);
    cut(c,x-15,y0-9,30,19,paper,2);
    box(c,x-13,y0+7,26,3,'#f4be80');
    for(let j=0;j<5;j++) {
      for(const side of [-1,1]) {
        box(c,x+side*(13-j*3)-1,y0-8+j*2,3,3,'#a35d65');
        box(c,x+side*(12-j*3)-1,y0+6-j*2,3,2,'#ffc290');
      }
    }
    heart(c,x,y0+1,3,'#812649');heart(c,x,y0,2.35,tint);
    spark(c,x+22,y0-16,4+2*sin(t*5),gold);
  }
  function pad(c,x,y,w,role,active,t,paired,pressed) {
    const light=roles[role]||mint;
    const dy=active||pressed?4:0;
    cut(c,x-w/2,y-6,w,9,dark,2);
    box(c,x-w/2+3,y,w-6,2,'#8d6879');
    cut(c,x-w/2+4,y-12+dy,w-8,11-dy,dark,3);
    box(c,x-w/2+7,y-10+dy,w-14,7-dy,light);
    box(c,x-w/2+7,y-10+dy,w-14,2,paper);
    for(const side of [-1,1]) {
      box(c,x+side*(w/2-4)-2,y-4,4,4,active?mint:'#876787');
    }
    if(paired) {
      const cy=y-23+sin(t*3)*1.3;
      cut(c,x-23,cy-9,46,18,dark,4);
      box(c,x-4,cy-1,8,3,active?mint:'#bf9ab6');
      heart(c,x-11,cy,2,active?mint:roles[0]);
      heart(c,x+11,cy,2,active?mint:roles[1]);
      if(pressed&&!active) spark(c,x+(role?26:-26),cy,4,light);
    } else if(!active)heart(c,x,y-21+sin(t*4)*2,2,light);
    else spark(c,x,y-10,4+sin(t*5)*2,mint);
  }
  function spikes(c,x,y,w,h) {
    const n=max(1,round(w/17)),span=w/n;
    for(let j=0;j<n;j++) {
      const left=x+j*span;
      for(let v=0;v<h-1;v+=2){
        const half=max(2,round((span*.5-1)*(v+2)/h));
        const mid=round(left+span/2);
        box(c,mid-half,y+v,half*2,2,dark);
        if(half>2) {
          box(c,mid-half+2,y+v,half*2-4,2,'#f05a75');
          box(c,mid-half+2,y+v,half-1,2,v<h*.62?'#fff0da':'#ff9b99');
        }
      }
    }
    box(c,x,y+h-3,w,4,dark);box(c,x+1,y+h-2,w-2,2,'#ab385e');
  }
  function train(c,x,y,w,h,t) {
    const carH=h-4;
    cut(c,x,y,w,carH,dark,4);
    cut(c,x+2,y+2,w-4,carH-4,'#f8e8bd',3);
    box(c,x+5,y+2,w-10,3,'#ff8e59');
    box(c,x+2,y+carH-9,w-4,6,'#c73854');
    cut(c,x+4,y+6,w-8,carH-16,'#28345a',2);
    for(let j=8;j<w-14;j+=16) {
      const span=min(11,w-j-7);
      box(c,x+j,y+8,span,carH-20,'#63acc8');
      box(c,x+j,y+8,span,2,'#c8ffff');
      box(c,x+j+1,y+10,3,3,'#a8e5ef');
    }
    for(const side of [x+4,x+w-10]) {
      box(c,side,y+carH-8,6,4,sin(t*12)>0?paper:gold);
      cut(c,side+(side<x+w/2?7:-7),y+carH-1,7,5,dark);
    }
    const center=x+w/2;
    cut(c,center-18,y-3,36,h+2,dark,4);
    cut(c,center-15,y-1,30,h-3,'#ce3851',3);
    motif(c,['.##.','.##.','.##.','.##.','....','.##.'],{'#':paper},center-6,y+5,3);
    for(let i=0;i<3;i++){
      const u=(t*2+i/3)%1;
      const len=2+round((1-u)*12);
      box(c,x-20*u-len,y+5+i*8,len,2,'#ffd598');
      box(c,x+w+20*u,y+5+i*8,len,2,'#ffd598');
    }
  }
  function flag(c,x,y,active,t) {
    cut(c,x-13,y-5,26,6,dark,2);
    box(c,x-3,y-52,6,48,dark);box(c,x-1,y-51,2,46,'#ffcf75');
    cut(c,x-5,y-58,10,10,dark,2);cut(c,x-3,y-56,6,6,gold,2);
    for(let j=0;j<25;j++){
      const dy=round(sin(j*.19-t*4)*j*.1);
      const bite=j>=18?j-18:0;
      box(c,x+2+j,y-49+dy+bite,1,22-2*bite,dark);
      if(j<23)box(c,x+2+j,y-47+dy+bite,1,18-2*bite,active?'#3aca9e':'#e95270');
    }
    heart(c,x+12,y-38,1.5,paper);
    if(active)spark(c,x+27,y-51,4+sin(4*t)*2,mint);
  }
  function goal(c,x,y,w,h,active,t) {
    const mid=x+round(w/2),bottom=y+h;
    const rim=active?mint:gold;
    const base=active?'#168b83':'#b45343';
    const sky=active?'#195577':'#422147';
    // An arched post office doorway with a mail-slot and a lit heart crest.
    cut(c,x,y+10,w,h-10,dark,5);
    cut(c,x+5,y+4,w-10,16,dark,4);
    cut(c,x+10,y,w-20,12,dark,4);
    cut(c,x+4,y+13,w-8,h-17,base,3);
    cut(c,x+8,y+7,w-16,15,base,3);
    box(c,x+12,y+4,w-24,12,base);
    cut(c,x+8,y+15,w-16,h-17,sky,5);
    box(c,x+4,y+22,3,h-29,rim);
    box(c,x+w-7,y+22,3,h-29,rim);
    if(active) {
      for(let i=0;i<8;i++) {
        const q=(t*.65+i*.173)%1;
        spark(c,mid+(w-28)*sin(i*13.72)*.44,bottom-9-q*(h-34),3*sin(PI*q),paper);
      }
    } else {
      for(const dx of [-1,1]) {
        const center=mid+dx*round(w*.22);
        const panelWidth=max(9,floor(w*.30));
        const a=center-floor(panelWidth/2);
        cut(c,a,y+23,panelWidth,round(h*.21),dark,2);
        cut(c,a+2,y+25,panelWidth-4,round(h*.21)-4,'#76465c',2);
        box(c,a+3,y+26,panelWidth-6,2,'#b76662');
        cut(c,a,bottom-28,panelWidth,17,dark,2);
        cut(c,a+2,bottom-26,panelWidth-4,13,'#67375a',2);
      }
      box(c,mid-1,y+17,2,h-18,'#784059');
      const slotY=round(y+h*.57);
      cut(c,mid-13,slotY-5,26,10,dark,2);
      box(c,mid-10,slotY-4,20,2,rim);
      box(c,mid+6,slotY+11,4,4,gold);
    }
    cut(c,mid-16,y-6,32,26,dark,5);
    cut(c,mid-13,y-3,26,20,base,4);
    heart(c,mid,y+7,2,rim);
    cut(c,x-3,bottom-6,w+6,8,dark,2);
    box(c,x,bottom-5,w,3,rim);
    if(active)spark(c,mid+18,y,5+2*sin(t*5),paper);
  }
  function item(c,kind,x,y,t=0,opts={}) {
    c.save();
    c.imageSmoothingEnabled=false;
    x=round(x);y=round(y);
    const active=!!opts.active;
    switch(kind) {
      case 'pad':pad(c,x,y,opts.w||46,opts.role,active,t,opts.both,opts.pressed);break;
      case 'spikes':
        if(opts.move||opts.train)train(c,x,y,opts.w||132,opts.h||33,t);
        else spikes(c,x,y,opts.w||48,opts.h||18);
        break;
      case 'flag':flag(c,x,y,active,t);break;
      case 'goal':goal(c,x,y,opts.w||64,opts.h||84,active,t);break;
      case 'letter':mail(c,x,y,t,opts.role);break;
      case 'heart':heart(c,x,y+sin(t*4)*3,4,roles[opts.role]||'#ff748b');break;
      case 'bounce':case 'mushroom':spring(c,x,y,opts.w||54,opts.h||27,t);break;
    }
    c.restore();
  }
  window.Terrain={draw,item};
})();
