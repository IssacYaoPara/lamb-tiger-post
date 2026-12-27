// The note chart, the animated beat line and the audio scheduler all use the
// same 60 Hz musical clock. Only audio playback lives outside the synced state.
(() => {
  'use strict';
  const modes = [
    {name:'星轨合奏',tip:'星星碰到光线时按一下跟拍，一颗一拍。',lesson:'先看星星往下落，碰到横线再点跟拍。连成一对的星星要各按一次。'},
    {name:'霓虹换轨',tip:'按左、右换轨。让光碟在音符落下时接住它。',lesson:'每次短按只移动一格。先移到音符正下方，再等它落到圆盘上。'},
    {name:'回声传信',tip:'先听一遍，再按相同顺序回奏。中间的音符按中灯。',lesson:'记住亮灯顺序。轮到你时，左灯按左、中间按中灯、右灯按右。每次按完要松开。'}
  ];
  const tones = [62,66,69,71,74,73,69,66,67,71,74,78,76,74,69,64];
  const colors=['#ffd36f','#ff9abb'];
  const cream='#fff3d6',mint='#83f5df',ink='#201935';
  const {floor,abs,min,max,round,PI,sin,cos}=Math;
  const chartCache=new Map();
  // Each block has its own pulse length and accents. Later songs move from
  // straight rhythms to paired notes and short syncopations.
  function block(s,n) {
    const id=[s.mode,s.seed,s.d,n].join('/');
    if(chartCache.has(id))return chartCache.get(id);
    let v=(s.seed*33871+n*211+5347)>>>0;
    function rng(limit){v=(Math.imul(v,1664525)+1013904223)>>>0;return floor((v/4294967296)*limit)}
    const d=s.d, gentle=d<.17;
    const change=!gentle&&n%3===2?-.08:0;
    const step=round((s.mode===2?48-16*d:40-14*d)*(1+change));
    const notes=[[],[]],clicks=[];
    const beats=s.mode===2?2*s.length+2:8;
    const length=step*beats;
    const first=rng(11);
    for(let i=0;i<beats;i++){
      clicks.push({at:i*step,accent:i%4===0,note:tones[(first+i)%16]});
    }
    for(let r=0;r<2;r++){
      // The opening cue always invites a deliberate move off the middle pad.
      let lane=s.mode===1&&n===0?1:(r+n)%3;
      if(s.mode===2){
        const seq=Array.from({length:s.length},(_,j)=>rng(3));
        seq.forEach((button,j)=>{
          notes[r].push({at:step*j,lane:button,listen:true});
          notes[r].push({at:step*(j+s.length+1),lane:button});
        });
      }else{
        for(let i=0;i<beats;i++){
          if(gentle&&i%2===1)continue;
          if(!gentle&&i===3+r&&d<.67)continue;
          if(s.mode===1)lane=(lane+1+rng(2))%3;
          else lane=1;
          const late=s.mode===0&&d>.48&&(i===2||i===5)&&n%2===1;
          notes[r].push({at:i*step+(late?floor(step/3):0),lane});
          if(s.mode===0&&d>.62&&i===0&&n%2===r)notes[r].push({at:round(step/2),lane});
        }
      }
    }
    const result={notes,clicks,step,length};
    if(chartCache.size>90)chartCache.clear();
    chartCache.set(id,result);
    return result;
  }
  function create(mode,seed,d){
    const player=()=>({dx:0,lane:1,display:1,lastLane:1,combo:0,best:0,
      hit:-500,feedback:'',judge:0,armed:false,movedAt:-500,performed:0});
    return {rhythm:true,mode,seed,d,frames:0,score:[0,0],best:0,
      length:d<.43?3:d<.78?4:5,goal:round([9,10,6][mode]+[18,19,9][mode]*d),
      players:[player(),player()],turn:0,origin:122,used:[{},{}],duets:0};
  }
  function windowSize(s,r){
    if(s.mode===0&&window.RelaySkills?.active(s,r))return 25;
    const easy=s.d<.17||s.frames>2040||s.superRoles?.some(Boolean);
    return easy?17:round(14-6*s.d);
  }
  function noteKey(turn,idx){return turn*64+idx}
  function visible(s,r,from,to,fn){
    let start=s.origin;
    if(s.turn>0)start-=block(s,s.turn-1).length;
    for(let turn=max(0,s.turn-1);turn<=s.turn+1;turn++){
      const phrase=block(s,turn);
      phrase.notes[r].forEach((note,index)=>{
        const delta=start+note.at-s.frames;
        if(delta>=from&&delta<=to)fn(note,delta,noteKey(turn,index));
      });
      start+=phrase.length;
    }
  }
  function judge(s,r,key,note,delta,valid){
    const p=s.players[r];
    s.used[r][key]=true;
    p.hit=s.frames;p.lastLane=note.lane;p.judge=valid?1:-1;
    if(!valid){p.combo=0;p.feedback='再来';return}
    p.feedback=abs(delta)<=5?'完美':delta>0?'早一点':'晚一点';
    p.combo++;p.performed++;
    p.best=max(p.best,p.combo);s.best=max(s.best,p.best);
    s.score[r]++;
    if(s.players[1-r].judge===1&&s.frames-s.players[1-r].hit<9)s.duets++;
  }
  function input(s,r,dx,dy) {
    const p=s.players[r],dir=dx&&dx!==p.dx;
    p.dx=dx;
    if(s.superRoles?.[r])return;
    if(s.mode===1){
      if(dir){p.lane=min(2,max(0,p.lane+dx));p.armed=true;p.movedAt=s.frames}
      return;
    }
    const tapped=dy===1?1:dir?(dx<0?0:2):-1;
    if(tapped<0||(s.mode===0&&tapped!==1))return;
    const margin=windowSize(s,r);
    let best;
    visible(s,r,-margin,margin,(note,delta,key)=>{
      if(note.listen||s.used[r][key])return;
      if(!best||abs(delta)<abs(best.delta))best={note,delta,key};
    });
    if(best){
      const {note,delta,key}=best;
      judge(s,r,key,note,delta,note.lane===tapped);
    }else if(s.mode!==2&&s.frames>108&&s.frames-p.hit>9){
      p.hit=s.frames;p.feedback='看光线';p.combo=0;p.judge=-1;
    }
  }
  function step(s) {
    s.frames++;
    const b=block(s,s.turn);
    if(s.frames-s.origin>=b.length){
      s.origin+=b.length;s.turn++;
      for(const seen of s.used)for(const key in seen)if(+key<(s.turn-1)*64)delete seen[key];
    }
    for(let r=0;r<2;r++){
      const margin=windowSize(s,r);
      const p=s.players[r], auto=s.superRoles?.[r];
      visible(s,r,-margin-1,11,(note,delta,key)=>{
        if(note.listen||s.used[r][key])return;
        if(auto&&delta>=0)p.lane=note.lane;
        // A phrase can begin on the last lane of the previous phrase.
        const allowance=window.RelaySkills?.active(s,r)?1:0;
        const onLane=s.mode===1&&abs(p.lane-note.lane)<=allowance&&(p.armed||s.frames-p.movedAt<180);
        if(delta<=0&&(auto||onLane)){
          judge(s,r,key,note,delta,true);p.armed=false;
        }else if(delta< -margin)judge(s,r,key,note,delta,false);
      });
      p.display+=(p.lane-p.display)*.34;
    }
  }

  // An original live arrangement of the two couriers' waltz motif. Use the
  // browser's audio timebase for precise playback, not callback timer intervals.
  let audioTag=null,master=null;
  const played=new Set();
  function stop(){
    if(master){master.disconnect();master=null}
    played.clear();audioTag=null;
  }
  function voice(ac,at,midi,level,duration,wave,pan){
    const osc=ac.createOscillator(),v=ac.createGain();
    osc.type=wave;osc.frequency.value=440*2**((midi-69)/12);
    v.gain.setValueAtTime(.0001,at);v.gain.exponentialRampToValueAtTime(level,at+.007);
    v.gain.exponentialRampToValueAtTime(.0001,at+duration);
    osc.connect(v);
    if(ac.createStereoPanner){
      const spread=ac.createStereoPanner();spread.pan.value=pan;
      v.connect(spread).connect(master);
    }else v.connect(master);
    osc.start(at);osc.stop(at+duration+.01);
  }
  function sound(s,ac,level){
    if(!s||!ac||ac.state!=='running')return;
    const tag=level+'/'+s.seed;
    if(tag!==audioTag||!master){
      stop();audioTag=tag;
      master=ac.createGain();master.gain.value=.72;master.connect(ac.destination);
    }
    const ahead=min(.12,Math.max(.008,ac.outputLatency||.015));
    function schedule(id,frame,play){
      const delta=(frame-s.frames)/60;
      if(played.has(id)||delta>ahead+.10||delta<-.045)return;
      played.add(id);
      play(ac.currentTime+max(0,delta-ahead));
    }
    for(let j=0;j<3;j++){
      schedule('count'+j,s.origin-(3-j)*30,at=>voice(ac,at,76,.098,.18,'triangle',0));
    }
    let origin=s.origin;
    for(let n=s.turn;n<=s.turn+1;n++){
      const b=block(s,n);
      b.clicks.forEach((beat,i)=>schedule(n+'beat'+i,origin+beat.at,at=>{
        const bass=[50,43,47,45][n%4];
        voice(ac,at,bass+(i%2?12:0),beat.accent?.12:.066,.34,'triangle',-.09);
        voice(ac,at,beat.accent?86:81,beat.accent?.055:.025,.083,'sine',.1);
      }));
      b.notes.forEach((notes,r)=>notes.forEach((note,i)=>{
        schedule(n+'p'+r+'n'+i,origin+note.at,at=>{
          const pitch=s.mode===2?[62,66,69][note.lane]+r*12:tones[(i+n*3)%tones.length]+r*5;
          voice(ac,at,pitch,note.listen?.15:.086,.45,r?'sine':'triangle',r?.48:-.48);
        });
      }));
      origin+=b.length;
    }
  }

  function label(c,x,y,txt,size,color=cream){
    c.fillStyle=color;c.font='900 '+size+'px "Microsoft YaHei", sans-serif';
    c.textAlign='center';c.textBaseline='middle';c.fillText(txt,x,y);
  }
  function star(c,x,y,r,col){
    c.beginPath();
    for(let i=0;i<10;i++){
      const a=i*PI/5-PI/2,d=(i%2?.48:1)*r;
      c.lineTo(x+cos(a)*d,y+sin(a)*d);
    }
    c.closePath();c.fillStyle=col;c.fill();c.strokeStyle='#fff4cb';c.lineWidth=3;c.stroke();
  }
  function draw(c,s){
    c.save();
    c.beginPath();c.rect(0,90,1440,630);c.clip();
    const b=block(s,s.turn),elapsed=s.frames-s.origin;
    const beat=1-((elapsed%b.step+b.step)%b.step)/b.step;
    const listening=elapsed<(s.length+.05)*b.step;
    const echo=s.mode===2;
    const cue=elapsed<0&&s.turn===0?'准备':echo?(listening?'听示范':'轮到你'):'跟拍';
    label(c,720,128,cue,35,mint);
    for(let r=0;r<2;r++){
      const x=360+r*720,p=s.players[r],color=colors[r];
      const laneX=i=>x+(i-1)*153;
      c.fillStyle='#1b183bdb';c.fillRect(x-285,162,570,456);
      c.fillStyle=color;c.fillRect(x-285,162,570,5);
      c.fillStyle='#64558175';
      const start=s.mode===0?1:0,end=s.mode===0?1:2;
      for(let lane=start;lane<=end;lane++){
        c.fillRect(laneX(lane)-59,179,118,371);
        const aim=lane===p.lane&&s.mode===1;
        c.fillStyle=aim?color:'#271d4a';
        c.fillRect(laneX(lane)-60,542,120,60);
        label(c,laneX(lane),573,['左',s.mode===1?'中':s.mode===0?'跟拍':'中灯','右'][lane],30,aim?ink:cream);
        c.fillStyle='#64558175';
      }
      c.fillStyle='#ffe9ca36';c.fillRect(x-255,478,510,48);
      c.fillStyle=color;c.fillRect(x-256,500,512,4+5*beat*beat);
      const speed=s.d<.17?3.05:3.35+1.05*s.d;
      const powered=window.RelaySkills?.active(s,r);
      if(powered&&s.mode===0){
        const top=502-speed*windowSize(s,r);
        c.fillStyle=mint+'44';c.fillRect(x-59,top,118,540-top);
        c.fillStyle=mint;c.fillRect(x-59,top,118,5);
      }
      if(s.mode===1){
        if(powered)for(const i of [p.lane-1,p.lane+1]){
          if(i<0||i>2)continue;
          c.beginPath();c.ellipse(laneX(i),502,49,14,0,0,2*PI);
          c.strokeStyle=mint;c.lineWidth=4;c.stroke();
        }
        c.beginPath();c.ellipse(laneX(p.display),502,53,15,0,0,2*PI);
        c.fillStyle=mint;c.fill();
      }
      visible(s,r,-14,110,(note,delta,key)=>{
        if(s.used[r][key]||delta*speed>302)return;
        if(echo&&!note.listen&&listening&&delta>16)return;
        const px=laneX(note.lane),py=502-delta*speed;
        if(note.listen&&abs(delta)<7){
          c.fillStyle='#a3fff733';c.fillRect(px-59,170,118,368);
        }
        star(c,px,py,note.listen?26:28,note.listen?mint:color);
      });
      if(echo){
        const shown=b.notes[r].filter(note=>note.listen);
        shown.forEach((note,i)=>{
          const active=elapsed>=note.at&&elapsed<note.at+b.step;
          const lit=active||s.d<.17&&elapsed>=note.at||window.RelaySkills?.active(s,r);
          label(c,x+(i-(shown.length-1)/2)*64,217,lit?['◀','中','▶'][note.lane]:'·',34,active?mint:cream);
        });
      }
      if(s.frames-p.hit<31)label(c,x,342,p.feedback,43,p.judge>0?mint:'#ffabbb');
      const tag=window.Wardrobe?.name(r)||['小老虎','小羊'][r];
      label(c,x,664,tag+'   × '+p.combo,31,color);
      if(window.Wardrobe)Wardrobe.draw(c,r,0,x+(r?222:-222),704,83+8*beat,r?-1:1);
    }
    c.restore();
  }
  window.Rhythm={modes,create,input,step,draw,sound,stop,block,visible,windowSize};
})();
