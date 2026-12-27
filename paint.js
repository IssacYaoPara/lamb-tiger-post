(() => {
  'use strict';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', {alpha:false});
  const art = new Map();
  const {sin, cos, PI} = Math;
  const colors = ['#ffcb62','#ff93b4'];
  const ink = '#2b2045';
  const cream = '#fff2d8';
  const ease = n => n*n*(3-2*n);
  const unit = n => Math.max(0,Math.min(1,n));
  function img(name) {
    if (!art.has(name)) {
      const picture = new Image();
      const path = 'art/' + name;
      picture.src = window.artURL ? window.artURL(path) : path;
      art.set(name, picture);
    }
    return art.get(name);
  }
  const actorImage=(role,pose)=>img((role?'lamb':'tig')+pose+'.png');
  for(let i=0;i<4;i++){actorImage(0,i);actorImage(1,i)}
  img('post.webp');
  const fill=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
  function stepBox(x,y,w,h,c,r=4) {
    fill(x+r,y,w-2*r,h,c);fill(x,y+r,w,h-2*r,c);
  }
  function label(txt,x,y,size,col=cream){
    ctx.font='900 '+size+'px "Microsoft YaHei",sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.lineJoin='round';ctx.strokeStyle=ink;ctx.lineWidth=5;
    ctx.strokeText(txt,x,y);ctx.fillStyle=col;ctx.fillText(txt,x,y);
  }
  function symbol(rows,x,y,p,c){
    const left=x-rows[0].length*p/2,top=y-rows.length*p/2;
    rows.forEach((row,r)=>{for(let j=0;j<row.length;j++)if(row[j]==='#')fill(left+j*p,top+r*p,p,p,c)});
  }
  const hearts=['.##.##.','#######','#######','.#####.','..###..','...#...'];
  function heart(x,y,p,c) {
    symbol(hearts,x,y+3,p,ink);symbol(hearts,x,y,p,c);fill(x-2.2*p,y-2*p,p,p,'#fff3e6');
  }
  function star(x,y,r,c){
    fill(x-r,y-1,2*r,3,c);fill(x-1,y-r,3,2*r,c);fill(x-2,y-2,5,5,'#fff9d4');
  }
  const backdrop=document.createElement('canvas');
  let lastPlate='';
  function landscape(name,w,h,board=false) {
    const im=img(name+'.webp');
    if(!im.naturalWidth){fill(0,0,w,h,'#221e48');return}
    const tag=[name,w,h,board].join('/');
    if(tag!==lastPlate) {
      lastPlate=tag;
      backdrop.width=w;backdrop.height=h;
      const b=backdrop.getContext('2d');
      const scale=Math.max(w/im.width,h/im.height)*(board?1.045:1);
      const sw=im.width*scale,sh=im.height*scale;
      b.imageSmoothingEnabled=board;
      b.filter=board?'saturate(54%) blur(3px)':'none';
      b.drawImage(im,(w-sw)/2,(h-sh)/2,sw,sh);
      b.filter='none';
      if(board){
        b.fillStyle='rgba(19,17,52,.52)';b.fillRect(0,0,w,h);
        const shade=b.createRadialGradient(w/2,h*.48,w*.09,w/2,h*.48,w*.625);
        shade.addColorStop(0,'rgba(24,19,53,.36)');shade.addColorStop(1,'rgba(25,17,50,.07)');
        b.fillStyle=shade;b.fillRect(0,0,w,h);
      }
    }
    ctx.drawImage(backdrop,0,0);
  }
  function character(role,x,y,h,t,moving,face,tag,pose,focus) {
    const frame=actorImage(role,pose??(moving?2+Math.floor(t*9)%2:0));
    if(!frame.naturalWidth)return;
    const wd=frame.width/frame.height*h;
    ctx.save();ctx.translate(x,y);
    ctx.fillStyle='#1b12266e';ctx.beginPath();ctx.ellipse(0,0,h*.31,h*.069,0,0,2*PI);ctx.fill();
    const bob=moving?Math.abs(sin(t*14))*h*.067:(1+sin(t*3+role*2))*h*.012;
    ctx.translate(0,-bob);
    ctx.save();
    if(face!==(role?-1:1))ctx.scale(-1,1);
    ctx.rotate(moving?.055*sin(t*14):.017*sin(t*2+role));
    ctx.drawImage(frame,-wd/2,-h,wd,h);ctx.restore();
    if(tag)label(tag,0,-h-19,22,colors[role]);
    if(focus)symbol(['#####','.###.','..#..'],0,-h-9,3,colors[role]);
    ctx.restore();
  }
  let effects=[],tracks=[null,null],facing=[1,-1];
  const time=()=>performance.now()/1000;
  function travel(role,from,path){
    const dir=path[0].x-from.x;
    if(dir)facing[role]=Math.sign(dir);
    tracks[role]={route:[from,...path],start:time(),duration:Math.min(.32,.13*path.length)};
  }
  function location(role,t,dest){
    const track=tracks[role];
    if(!track||t-track.start>=track.duration)return {...dest,moving:false,opacity:1};
    const {route,start,duration}=track;
    const point=unit((t-start)/duration)*(route.length-1);
    const i=Math.min(route.length-2,Math.floor(point)),a=route[i],b=route[i+1],k=point-i;
    if(Math.abs(a.x-b.x)+Math.abs(a.y-b.y)>1)return {...(k<.5?a:b),moving:true,opacity:Math.abs(k*2-1)};
    return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,moving:true,opacity:1};
  }
  function burst(x,y,col=cream) {
    effects.push({x,y,col,at:time()});
  }
  function particles(t){
    effects=effects.filter(p=>t-p.at<.68);
    for(const p of effects){
      const q=unit((t-p.at)/.68);
      ctx.globalAlpha=1-q;
      for(let i=0;i<10;i++){
        const angle=i*.628,r=13+59*Math.sqrt(q);
        fill(p.x+cos(angle)*r,p.y+sin(angle)*r+50*q*q,5,5,i%2?p.col:'#fff5bf');
      }
    }
    ctx.globalAlpha=1;
  }
  function plaza(s,t,w,h,role) {
    landscape('post',w,h);
    const sy=h*.73;
    for(let i=0;i<24;i++) {
      const v=sin(t*1.6+i*1.7);
      if(v>.42)star((i*137.2+t*3)%w,(i*47)%(.65*h),v*3,'#ffefab');
    }
    for(let i=0;i<2;i++){
      const pos=location(i,t,{x:s.x[i],y:0});
      const k=unit((t-s.jump[i])/.49);
      const lift=4*k*(1-k)*91;
      const dx=s.x[0]===s.x[1]?(i?32:-32):0;
      const x=w*(.5+(pos.x-5)*.086)+dx;
      character(i,x,sy-lift,105,t,pos.moving||lift>0,facing[i],lift>0?'':(i===role?'我':i?'小羊':'小老虎'));
    }
    const q=unit((t-s.bump)/.29);
    if(q>0&&q<1){
      const im=img('post.webp');
      if(im.naturalWidth)ctx.drawImage(im,im.width*.73,im.height*.285,im.width*.063,im.height*.126,
        .73*w,.285*h-13*sin(q*PI),.063*w,.126*h);
      star(.76*w,.32*h,5+4*sin(q*PI),'#ffefab');
    }
    particles(t);
  }
  function skyWind(zone,t){
    ctx.save();
    const {x,y,w,h}=zone;
    const fade=ctx.createLinearGradient(x,y,x,y+h);
    fade.addColorStop(0,'#b5ffff00');fade.addColorStop(.65,'#85fffe49');fade.addColorStop(1,'#67d4f504');
    fill(x,y,w,h,fade);
    for(let i=0;i<17;i++){
      const p=(i*.219+t*(.47+i%4*.035))%1;
      const a=x+10+((i*29)%(w-20))+6*sin(i+p*6),b=y+h*(1-p);
      ctx.globalAlpha=sin(PI*p)*.82;
      fill(a,b,3,14+15*(i%3),'#c8ffff');
      if(i%2===0)symbol(['..#..','.###.','##.##'],a+1,b+1,3,'#e6ffff');
    }
    ctx.restore();
  }
  function ocean(s,cfg,t){
    const y=Physics.waterY(s,cfg);
    if(!Number.isFinite(y))return;
    const fade=ctx.createLinearGradient(0,y,0,y+114);
    fade.addColorStop(0,'#48d8e592');fade.addColorStop(1,'#19427aef');fill(0,y,1440,280,fade);
    for(let i=0;i<1440;i+=12){
      const ripple=y+sin(i*.045+t*3.5)*3;
      fill(i,ripple,13,5,'#98ffff');
      if(i%48===0)fill(i+8*sin(t*4+i),ripple+18,32,2,'#aff6ff9a');
    }
  }
  function courier(p,role,t,focus){
    const x=p.x,y=p.y;
    if(p.invuln>0)ctx.globalAlpha=.69+.27*cos(22*t);
    if(p.dash>0){
      for(let k=0;k<5;k++)fill(x-p.face*(36+10*k),y-40+7*k,p.face*(14+4*k),3,'#ffe7a1');
    }
    if(p.hovering){
      for(let i=0;i<3;i++){
        const k=(i*.33+t*2)%1;
        stepBox(x-24+i*18,y+4+14*k,16-8*k,7,'#fff3f6a8',2);
      }
    }
    const run=Math.abs(p.vx)>10;
    const pose=(!p.grounded||run)?2+Number(p.grounded?sin(t*20)>0:p.vy>0):0;
    character(role,x,y,63,t,run&&p.grounded,p.face,'',pose,false);
    const col=colors[role];
    const yy=y-79+2*sin(t*3);
    if(focus||focus===null)symbol(['#######','.#####.','..###..','...#...'],x,yy,3,col);
    if(p.cooldown>0||role===1&&p.hover<66){
      const pct=role? p.hover/66 : 1-p.cooldown/54;
      fill(x-20,y+7,40,6,ink);fill(x-19,y+8,pct*38,4,col);
    }
    ctx.globalAlpha=1;
  }
  function levelView(sim,t,cfg,index,role) {
    Decor.draw(ctx,cfg,sim,t);
    Physics.winds(sim,cfg).forEach(z=>{if(z.active)skyWind(z,t)});
    const gate=cfg.goal;
    Terrain.item(ctx,'goal',gate.x,gate.y,t,{...gate,active:sim.ready});
    for(const r of Physics.platforms(sim,cfg)) {
      if(r.group)r.role=cfg.pads.find(p=>p.group===r.group)?.role;
      Terrain.draw(ctx,r,index,t);
    }
    cfg.pads.forEach((pad,i)=>Terrain.item(ctx,'pad',pad.x,pad.y,t,{...pad,pressed:sim.pressed[i],active:!!sim.groups[pad.group]}));
    cfg.checkpoints.forEach((p,i)=>Terrain.item(ctx,'flag',p.x,p.y,t,{active:p.role==null?sim.checkpoint>=i:sim.p[p.role].checkpoint>=i}));
    cfg.letters.forEach((p,i)=>{if(!sim.collected[i])Terrain.item(ctx,'letter',p.x,p.y,t,p)});
    for(const r of Physics.hazards(sim,cfg))Terrain.item(ctx,'spikes',r.x,r.y,t,{...r,train:!!r.move&&index===6});
    if(index===6&&cfg.stage===0){
      label('国贸',90,531,26,colors[0]);label('玺萌',1350,531,26,colors[1]);
    }
    ocean(sim,cfg,t);
    const overlap=Math.abs(sim.p[0].x-sim.p[1].x)<26&&Math.abs(sim.p[0].y-sim.p[1].y)<18;
    sim.p.forEach((p,i)=>courier(overlap?{...p,x:p.x+(i?14:-14)}:p,i,t,role===null?null:i===role));
    if(sim.won)heart(gate.x+gate.w/2,gate.y-46,6,'#ff7ba6');
    particles(t);
  }
  function platformGame(s,t,w,h,role){
    const sim=s.sim.state,cfg=Worlds[s.index];
    if(cfg.trial||cfg.battle){
      landscape(Decor.bg(cfg.chapter,cfg.stage),w,h,true);
      ctx.save();
      const scale=Math.min(w/1440,h/720);
      ctx.translate((w-1440*scale)/2,(h-720*scale)/2);
      ctx.scale(scale,scale);
      Decor.draw(ctx,cfg,sim,t);
      if(cfg.battle)Guardians.draw(ctx,sim,cfg,character);
      else Express.draw(ctx,sim,cfg,character);
      ctx.restore();
      return;
    }
    const narrow=w/h<1.25,split=narrow&&role===null;
    const views=split?2:1;
    for(let i=0;i<views;i++){
      const vh=h/views;
      ctx.save();ctx.translate(0,i*vh);
      ctx.beginPath();ctx.rect(0,0,w,vh);ctx.clip();
      landscape(Decor.bg(cfg.chapter,cfg.stage),w,vh,true);
      const scale=narrow?Math.min(vh/733,w/(split?952:762)):Math.min(w/1440,vh/738);
      const watch=sim.p[role??i],wide=1440*scale;
      const scroll=wide>w?Math.max(w-wide,Math.min(0,w/2-watch.x*scale)):(w-wide)/2;
      const top=(vh-720*scale)*.46;
      ctx.save();ctx.translate(scroll,top);ctx.scale(scale,scale);
      levelView(sim,t,cfg,cfg.chapter,role??(split?i:null));ctx.restore();
      if(narrow){
        const remote=sim.p[1-(role??i)];
        const at=remote.x*scale+scroll;
        if(at<0||at>w)label(at<0?'◀':'▶',at<0?27:w-27,Math.max(26,remote.y*scale+top-24),28,colors[1-(role??i)]);
      }
      if(split){
        stepBox(10,8,115,39,'#221e43e8');
        label(i?'小羊':'小老虎',66,28,25,colors[i]);
      }
      ctx.restore();
    }
    if(split)fill(0,h/2-3,w,6,ink);
  }
  function draw(state,role){
    const t=time(),board=state.mode==='run';
    const rect=canvas.getBoundingClientRect();
    const w=board?1440:960,h=board?Math.round(1440*rect.height/Math.max(1,rect.width)):540;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    ctx.imageSmoothingEnabled=false;
    if(state.mode==='dev'){ctx.save();Studio.draw(ctx,t,state.clicks);ctx.restore()}
    else if(state.mode==='hub')plaza(state,t,w,h,role);
    else platformGame(state,t,w,h,role);
  }
  function reset(){effects=[];tracks=[null,null];facing=[1,-1]}
  window.Paint={draw,reset,travel,burst};
})();
