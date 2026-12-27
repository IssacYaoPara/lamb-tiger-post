// Edits stay in the fitting room until the player chooses to wear the look.
(() => {
  'use strict';
  const tabs={hero:'角色',preset:'套装',hat:'帽子',top:'上衣',pants:'裤子',accessory:'配饰',trail:'拖尾'};
  const w=window.Wardrobe;
  let current=null;
  function stop(){
    if(current){cancelAnimationFrame(current.animation);current.container.onclick=null}
    current=null;
  }
  function open({container,ownRole=null,changed,close,starting=null}){
    stop();
    const draft=starting?starting.map(look=>({...look})):[w.saved(0),w.saved(1)];
    let slot=ownRole??w.slot(),tab='hero',demoAt=-10,cheer=false;
    const session={container};
    current=session;
    container.innerHTML='<div class="closetTop"><h2>搭档衣橱</h2>'+
      '<button data-closet="close" aria-label="关闭衣橱">×</button></div>'+
      '<div class="closetBody"><section class="mirror">'+
        '<div class="teamPick">'+[0,1].filter(r=>ownRole===null||ownRole===r).map(r=>
          '<button data-closet="team" data-index="'+r+'">'+(r?'粉队 · 飘浮':'金队 · 冲刺')+'</button>').join('')+'</div>'+
        '<button class="lookDemo" aria-label="预览跳跃动作" data-closet="jump"><canvas width="432" height="378"></canvas></button>'+
        '<div class="lookName"></div><div class="demoHint">点角色试跳</div>'+
      '</section><section class="rack">'+
        '<div class="rackTabs">'+Object.entries(tabs).map(([key,name])=>'<button data-closet="tab" data-tab="'+key+'">'+name+'</button>').join('')+'</div>'+
        '<div class="pieces"></div></section></div>'+
      '<footer class="closetFooter"><button class="shuffle" data-closet="clear">还原</button>'+
      '<button class="shuffle" data-closet="shuffle">随机搭配</button>'+
      '<button class="pixel primary" data-closet="done">穿好啦</button></footer>';
    const grid=container.querySelector('.pieces');
    const canvas=container.querySelector('.lookDemo canvas');
    const ctx=canvas.getContext('2d');
    function chosen(){
      const look=draft[slot];
      return tab==='preset'?(look.hat===look.top&&look.top===look.pants?look.hat:-1):look[tab];
    }
    function select(){
      container.querySelectorAll('[data-closet=team]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.index)===slot)));
      container.querySelectorAll('[data-closet=tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
      const selected=chosen();
      grid.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.index)===selected)));
      const l=draft[slot];
      const custom=l.top!==l.hat||l.pants!==l.top;
      container.querySelector('.lookName').textContent=w.list()[l.hero]+' · '+(custom?'自由搭配':w.presetNames[l.top]);
    }
    function modified(index){
      if(tab==='preset')return w.preset(index,draft[slot].hero);
      return {...draft[slot],[tab]:index};
    }
    function render(){
      const names=tab==='hero'?w.list():tab==='preset'?w.presetNames:w.labels[tab];
      grid.innerHTML=names.map((n,i)=>{
        const off=!i&&!['hero','preset'].includes(tab);
        const art=off?'<i class="emptyGear"></i>':'<canvas width="128" height="128"></canvas>';
        return '<button data-closet="pick" data-index="'+i+'" aria-label="'+n+'">'+art+'<span>'+n+'</span></button>';
      }).join('');
      function paint(){
        if(session!==current)return;
        for(const item of grid.querySelectorAll('button')){
          const small=item.querySelector('canvas');
          if(small)w.thumb(small,modified(Number(item.dataset.index)),tab);
        }
      }
      paint();w.whenReady(paint);grid.scrollTop=0;select();
    }
    function animate(stamp){
      if(current!==session||!canvas.isConnected)return;
      const t=stamp/1000;
      const age=t-demoAt,fall=Math.min(1,Math.max(0,age/.76));
      const height=4*fall*(1-fall)*70;
      ctx.clearRect(0,0,432,378);
      const scale=1-Math.min(height/290,.26);
      ctx.fillStyle='#19143b7a';ctx.beginPath();ctx.ellipse(216,330,88*scale,17*scale,0,0,2*Math.PI);ctx.fill();
      const landed=age>.76?Math.max(0,1-(age-.76)/.23):0;
      if(landed&&draft[slot].hero===3){
        ctx.strokeStyle='#ffcd76';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(216,330,95+100*(1-landed),20+24*(1-landed),0,0,2*Math.PI);ctx.stroke();
      }
      w.draw(ctx,slot,0,216,327-height,draft[slot].hat?192:207,slot?-1:1,
        {t,look:draft[slot],air:height>0,vy:fall*1380-690,run:cheer&&age<.76,land:landed,demo:true});
      session.animation=requestAnimationFrame(animate);
    }
    container.onclick=e=>{
      const button=e.target.closest('[data-closet]');
      if(!button||session!==current)return;
      const id=Number(button.dataset.index);
      switch(button.dataset.closet){
        case 'close':stop();close();return;
        case 'team':slot=id;w.select(slot);render();break;
        case 'tab':tab=button.dataset.tab;render();break;
        case 'jump':demoAt=performance.now()/1000;cheer=true;break;
        case 'pick':
          draft[slot]=modified(id);
          if(tab==='hero'){demoAt=performance.now()/1000;cheer=false}
          select();
          break;
        case 'shuffle':
          for(const key of Object.keys(w.labels))draft[slot][key]=Math.floor(Math.random()*w.labels[key].length);
          demoAt=performance.now()/1000;cheer=true;render();break;
        case 'clear':draft[slot]=w.preset(0,draft[slot].hero);render();break;
        case 'done':
          if(starting){stop();changed(draft);return}
          for(const r of ownRole===null?[0,1]:[ownRole]){
            w.set(r,draft[r],true);Stamps.gear(draft[r]);
          }
          stop();changed();return;
      }
    };
    render();session.animation=requestAnimationFrame(animate);
  }
  window.Locker={open,stop};
})();
