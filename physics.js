// Fixed-step simulation. Network snapshots carry plain data, never timers or DOM nodes.
(() => {
  'use strict';
  const DT = 1 / 60;
  const TAU = 2 * Math.PI;
  const GRAVITY = 2020;
  const SPEED = 264;
  const JUMP = 760;
  const BOUNCE = 1000;
  const HOVER = 66;
  const DASH = 11;
  const COOLDOWN = 54;
  const HALF = 17;
  const HEIGHT = 50;
  const FOOT = 15;
  const PARTNER = -2;

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function wave(seconds, cfg) {
    return Math.sin(TAU * seconds / (cfg.period || 4) + (cfg.phase || 0));
  }

  function movingBox(rect, seconds) {
    const m = rect.move;
    const shift = m ? wave(seconds, m) : 0;
    return {
      ...rect,
      x: rect.x + (m?.x || 0) * shift,
      y: rect.y + (m?.y || 0) * shift,
      h: rect.h ?? 22
    };
  }

  // Quantise periodic on/off boundaries to whole ticks to avoid drift at edges.
  function cycle(frames, cfg) {
    const period = Math.max(1, Math.round((cfg.period || 3) * 60));
    const phase = Math.round((cfg.phase || 0) * 60);
    const tick = ((frames + phase) % period + period) % period;
    return Math.round((cfg.on ?? period / 120) * 60) - tick;
  }

  function waterY(s, cfg) {
    return cfg.water ? cfg.water.base + (cfg.water.amp || 0) * wave(s.frames * DT, cfg.water) : Infinity;
  }

  function hazards(s, cfg) {
    return (cfg.spikes || []).filter(h => !s.groups[h.offGroup] && !s.groups[h.safeGroup])
      .map(h => movingBox(h, s.frames * DT));
  }

  function letters(s, cfg) {
    return (cfg.letters || []).map((l,i) => s.mailArcs?.[i] || (l.move ? movingBox(l, s.frames * DT) : l));
  }

  function orbs(s, cfg) {
    const visible = [];
    (cfg.orbs || []).forEach((orb,i) => {
      if (s.frames < s.orbReady[i]) return;
      let {x,y} = movingBox(orb,s.frames*DT);
      const radius=orb.r??20;
      let repelledBy=-1;
      if(!window.Magic?.good(orb.type)){
        // Both collision and drawing use this projection. A deflected orb
        // must not be pushed through the partner or outside the level.
        const guard=r=>s.superRoles?.[r]||window.Magic?.active(s,r)==='crane';
        for(const r of [0,1]){
          const p=s.p[r];
          if(!guard(r)||Math.hypot(x-p.x,y-p.y+25)>=145)continue;
          const mate=s.p[1-r],angle=Math.atan2(y-p.y+25,x-p.x);
          for(let k=0;k<24;k++){
            const rad=angle+Math.ceil(k/2)*(k%2?1:-1)*Math.PI/12;
            const xx=p.x+Math.cos(rad)*146,yy=p.y-25+Math.sin(rad)*146;
            if(xx<radius||xx>(cfg.width||1440)-radius||yy<radius||yy>(cfg.height||720)-radius)continue;
            if(Math.hypot(mate.x-xx,mate.y-25-yy)<(guard(1-r)?145:radius+46))continue;
            x=xx;y=yy;repelledBy=r;break;
          }
          if(repelledBy>=0)break;
        }
      }
      visible.push({...orb,x,y,r:radius,index:i,repelledBy});
    });
    return visible;
  }

  function winds(s, cfg) {
    return (cfg.wind || []).map(w => ({...w,
      active: (!w.group || !!s.groups[w.group]) && (!w.period || cycle(s.frames, w) > 0)
    }));
  }

  function platforms(s, cfg) {
    const solids=cfg.platforms.map((rect, index) => {
      const r = movingBox(rect, s.frames * DT);
      r.type = r.type || 'solid';
      r.active = true;
      let remaining = Infinity;
      if (r.type === 'bridge') r.active = !!s.groups[r.group];
      if (r.type === 'blink') remaining = cycle(s.frames, r);
      if (r.type === 'crumble' && s.crumble[index] >= 0) {
        remaining = Math.round((r.on ?? .55) * 60) - (s.frames - s.crumble[index]);
      }
      r.active = r.active && remaining > 0;
      r.warning = r.active && remaining < 18;
      r.alpha = !r.active ? .24 : r.warning && s.frames % 6 < 3 ? .57 : 1;
      return r;
    });
    return window.Talents?.platforms(s,solids)||solids;
  }

  function overlap(p, box) {
    return p.x + HALF > box.x && p.x - HALF < box.x + box.w &&
      p.y > box.y && p.y - HEIGHT < box.y + box.h;
  }

  function overSurface(x, rect) {
    return x + FOOT > rect.x && x - FOOT < rect.x + rect.w;
  }

  function courier(start, role, surfaces) {
    const floor = surfaces.findIndex(r =>
      r.active && (r.onlyRole == null || r.onlyRole === role) &&
      overSurface(start.x, r) && Math.abs(start.y - r.y) <= 2);
    return {
      x: start.x, y: floor === -1 ? start.y : surfaces[floor].y,
      vx: 0, vy: 0, face: role === 0 ? 1 : -1, dx: 0, drift: 0,
      grounded: floor !== -1, platform: floor,
      coyote: floor !== -1 ? 7 : 0, buffer: 0,
      dash: 0, cooldown: 0, hover: HOVER, hovering: false, special: false,
      invuln: 0, deaths: 0, bounce: 0, checkpoint: -1, flying: false, lift: false
    };
  }

  function updatePads(s, cfg) {
    const pads = cfg.pads || [];
    const groups = new Map();
    pads.forEach((pad, i) => {
      s.pressed[i] = !!window.Talents?.echo(s,pad)||s.p.some((p, role) =>
        (pad.role == null || role === pad.role) && p.grounded &&
        Math.abs(p.x - pad.x) <= (pad.w ?? 78) / 2 + 8 && Math.abs(p.y - pad.y) <= 6);
      if (!groups.has(pad.group)) groups.set(pad.group, []);
      groups.get(pad.group).push(i);
    });
    for (const [key, ids] of groups) {
      const together = ids.some(i => pads[i].both);
      const pressed = together ? ids.every(i => s.pressed[i]) : ids.some(i => s.pressed[i]);
      if (pressed) {
        const latch = ids.some(i => pads[i].latch);
        const bonus = s.superRoles?.some(Boolean) ? 1.45 : 0;
        s.grace[key] = latch ? -1 : Math.round(60 * (bonus + Math.max(...ids.map(i => pads[i].grace ?? .4))));
      } else if (s.grace[key] > 0) {
        s.grace[key]--;
      }
      s.groups[key] = pressed || !!s.grace[key];
    }
  }

  function create(cfg) {
    const s = {
      frames: 0, running: true, won: false, ready: false, deaths: 0, checkpoint: -1,
      superRoles: cfg.superRoles?.slice() || [false,false],
      respawn: cfg.spawn.map(({x, y}) => ({x, y})),
      collected: (cfg.letters || []).map(() => false),
      groups: {}, grace: {}, pressed: [], atGoal: [false, false],
      crumble: cfg.platforms.map(() => -1),
      orbReady: (cfg.orbs || []).map(() => 0)
    };
    window.Talents?.prepare(s,cfg);
    const surfaces = platforms(s, cfg);
    s.p = s.respawn.map((point, role) => courier(point, role, surfaces));
    updatePads(s, cfg);
    return s;
  }

  function input(s, role, dx, dy = 0) {
    if (s.won || (role !== 0 && role !== 1)) return;
    const p = s.p[role];
    if (dx === -1 || dx === 0 || dx === 1) p.dx = dx;
    if (dy === 1 || dy === -1) {
      if (dy === 1) window.Magic?.press(s, role);
      if (s.superRoles?.[role]) p.lift = dy === 1;
      else if (dy === 1) p.buffer = s.superRoles?.[1-role] ? 13 : 8;
    } else if (dy === 2 && !p.special) {
      p.special = true;
      if (role === 0 && !p.cooldown) {
        p.dash = DASH;
        p.cooldown = COOLDOWN;
        p.face = p.dx || p.face;
        p.vy = 0;
      }
    } else if (dy === 3) {
      p.special = false;
    }
  }

  function rideSurface(p) {
    return {active: p.grounded || p.hovering, x: p.x - 16, w: 32, y: p.y - 53};
  }

  function move(s, cfg, role, before, after, zones, oldLamb) {
    const p = s.p[role];
    const powered = s.superRoles?.[role];
    const coyote = s.superRoles?.[1-role] ? 14 : 7;
    const rider = role === 0 && cfg.stack !== false;
    const sheep = rider && rideSurface(s.p[1]);
    const prev = p.platform === PARTNER ? oldLamb : before[p.platform];
    const floor = p.platform === PARTNER ? sheep : after[p.platform];
    const x0 = p.x, y0 = p.y;
    if (p.invuln) p.invuln--;
    if (p.cooldown) p.cooldown--;
    if (p.bounce) p.bounce--;
    // A rebuilt stone can occupy the old index without being the same
    // surface. Only carry riders whose feet still touch the prior top.
    const validRider=prev?.active&&Math.abs(y0-prev.y)<.1&&overSurface(x0,prev);
    if (p.grounded && floor?.active && prev?.active && validRider) {
      p.x += floor.x - prev.x;
      p.y = floor.y;
      p.coyote = coyote;
    } else {
      p.grounded = false;
      if (p.coyote) p.coyote--;
    }
    if (p.buffer && p.coyote) {
      p.vy = -JUMP*(window.Magic?.lift(s,role)??1);
      p.dash = 0;
      p.coyote = 0;
      p.buffer = 0;
      p.grounded = false;
    }
    if (p.buffer) p.buffer--;

    let ax = 0, ay = 0;
    for (const zone of zones) {
      if (zone.active && overlap(p, zone)) {
        ax += zone.ax ?? 0;
        ay += zone.ay ?? (zone.ax ? 0 : -2800);
      }
    }
    p.drift = p.drift * .94 + ax * DT;
    p.hovering = false;
    if (powered) {
      if (p.dx) p.face = p.dx;
      p.drift = 0;
      p.vx = p.dash ? p.face * 710 : p.dx * 380;
      if (p.dash) p.dash--;
      p.x += p.vx * DT;
      p.hovering=role===1&&p.special&&!p.lift&&!p.grounded;
      p.vy = p.lift ? -396 : p.hovering ? 0 : Math.min(285, Math.max(0,p.vy)+23);
      p.y += p.vy * DT;
      p.y = Math.min(p.y,(cfg.height||720)-24);
    } else if (p.dash) {
      p.dash--;
      p.vx = p.face * SPEED;
      p.x += p.face * 710 * DT;
      p.vy = 0;
    } else {
      if (p.dx) p.face = p.dx;
      const ice = p.grounded && floor?.type === 'ice';
      const accel = ice ? (p.dx ? 980 : 1460) : (p.grounded ? 2600 : 1840);
      // Being hit by ice in a wind column must not cut a jump short in midair.
      const stride=!p.grounded&&window.Magic?.active(s,role)==='ice'?1:window.Magic?.speed(s,role)??1;
      p.vx += clamp(p.dx * SPEED * stride - p.vx, -accel * DT, accel * DT);
      p.x += (p.vx + p.drift) * DT;
      let nextVy = clamp(p.vy + (GRAVITY + ay) * DT, -1060, 920);
      if (role === 1 && p.special && p.hover > 0 && !p.grounded && nextVy > 0) {
        p.hover--;
        p.hovering = true;
        nextVy = Math.min(nextVy, 75);
        p.vy = Math.min(p.vy, 75);
      }
      p.y += (p.vy + nextVy) * .5 * DT;
      p.vy = nextVy;
    }
    p.x = clamp(p.x, HALF, (cfg.width || 1440) - HALF);
    // A jump into a wind column can reach the top of the playfield.
    if (p.y < HEIGHT + 4) {
      p.y = HEIGHT + 4;
      p.vy = Math.max(0, p.vy);
    }
    p.grounded = false;
    p.platform = -1;

    // Consider only tops crossed from above. A descending lift has a contact
    // time of zero for its rider, but can pass through a solid bridge within
    // the same tick. Of the valid contacts, keep the highest final surface.
    // Break ties by the first collision so co-planar edges remain stable.
    let first = Infinity;
    let landing;
    const test = (r, old, idx) => {
      if (r.onlyRole != null && r.onlyRole !== role) return;
      if (!r.active || !overSurface(p.x, r)) return;
      const gap = old.y - y0;
      const depth = p.y - r.y;
      if (gap < -.01 || depth < -.01) return;
      const at = gap > .01 ? gap / (gap + depth) : 0;
      if (landing&&(r.y>landing.y+.01||Math.abs(r.y-landing.y)<=.01&&at>=first))return;
      if (at > 0 && !overSurface(x0 + (p.x - x0) * at, {
        x: old.x + (r.x - old.x) * at, w: r.w
      })) return;
      first = at;
      landing = r;
      p.platform = idx;
    };
    after.forEach((r, i) => test(r, before[i], i));
    if (rider && sheep.active && oldLamb.active) test(sheep, oldLamb, PARTNER);
    p.flying = !!powered && !landing;
    if (!landing) return;
    if(landing.stone&&landing.builder!==role)window.Magic?.scoreOnce(s,'elephantLift');
    if(landing.type==='bridge'&&s.talents?.some((v,i)=>i!==role&&v.id===4&&v.end>s.frames&&v.foot&&
        cfg.pads?.some(pad=>pad.group===landing.group&&Math.abs(pad.x-v.x)<=(pad.w??78)/2+8&&Math.abs(pad.y-v.y)<=6))){
      window.Magic?.scoreOnce(s,'foxBridge');
    }
    p.y = landing.y;
    p.hover = HOVER;
    p.hovering = false;
    if (landing.type === 'bounce' && !powered) {
      p.vy = -(landing.impulse ?? BOUNCE);
      p.coyote = 0;
      p.dash = 0;
      p.bounce = 29;
      p.platform = -1;
    } else {
      p.grounded = true;
      p.coyote = coyote;
      p.vy = 0;
      if (landing.type === 'crumble' && s.crumble[p.platform] < 0) s.crumble[p.platform] = s.frames;
    }
  }

  function step(s, cfg) {
    if (s.won || !s.running) return s;
    const before = platforms(s, cfg);
    s.frames++;
    window.Talents?.step(s);
    const magic = window.Magic;
    magic?.update(s);
    for (let i = 0; i < s.crumble.length; i++) {
      if (s.crumble[i] < 0) continue;
      const platform = cfg.platforms[i];
      const lifetime = platform.period ?? ((platform.on ?? .55) + 2);
      if (s.frames - s.crumble[i] >= lifetime * 60) s.crumble[i] = -1;
    }
    const after = platforms(s, cfg);
    const zones = winds(s, cfg);
    const oldLamb = rideSurface(s.p[1]);
    move(s, cfg, 1, before, after, zones, oldLamb);
    move(s, cfg, 0, before, after, zones, oldLamb);
    const danger = hazards(s, cfg);
    const mail = letters(s, cfg);
    const pickups = magic ? orbs(s,cfg) : [];
    const tide = waterY(s, cfg);
    const flags = cfg.checkpoints || [];
    for (let role = 0; role < s.p.length; role++) {
      const p = s.p[role];
      const fell = p.y > (cfg.height || 720) + 66;
      const powered = s.superRoles?.[role];
      const touched = !powered && !fell && (p.y > tide + 4 || danger.some(h => overlap(p, h)));
      if(touched&&p.invuln&&window.Talents?.running(s,0))magic?.scoreOnce(s,'tigerSave');
      const dangerHit = touched&&!p.invuln;
      if(powered&&p.lift&&s.pilots&&!s.pilots[role])magic?.scoreOnce(s,'astraFly');
      if (dangerHit && magic?.protect(s,role)) p.invuln=90;
      if (fell || (dangerHit && !p.invuln)) {
        const respawn = courier(s.respawn[role], role, after);
        respawn.deaths = p.deaths + 1;
        respawn.checkpoint = p.checkpoint;
        respawn.invuln = 45;
        respawn.dx = p.dx;
        s.p[role] = respawn;
        // A respawn moves just the fallen courier. Do not carry a rider
        // through the level when their partner teleports to a checkpoint.
        if(role===1&&s.p[0].platform===PARTNER){
          s.p[0].platform=-1;
          s.p[0].grounded=false;
        }
        s.deaths++;
        s.atGoal[role] = false;
        continue;
      }
      for (let i = p.checkpoint + 1; i < flags.length; i++) {
        const f = flags[i];
        if (f.role != null && f.role !== role) continue;
        if (f.requires && !f.requires.every(j => s.collected[j])) continue;
        const reached = Math.abs(p.x - f.x) < 34 ||
          (f.respawn && Math.abs(p.x - f.respawn.x) < 34);
        if (p.grounded && reached && Math.abs(p.y - f.y) < 12) {
          p.checkpoint = i;
          s.checkpoint = Math.max(s.checkpoint, i);
          const point = f.spawn?.[role] ?? f.respawn ?? f;
          s.respawn[role] = {x: point.x, y: point.y};
        }
      }
      for (const orb of pickups) {
        if (powered || p.invuln || s.frames < s.orbReady[orb.index]) continue;
        if(orb.repelledBy===role&&magic.active(s,role)==='crane'){
          const repelled=s.repelled||={};
          if(!repelled[orb.index]||s.frames-repelled[orb.index]>420){
            repelled[orb.index]=s.frames;magic.repel(s,role);
          }
          continue;
        }
        const dx = Math.max(0, Math.abs(p.x-orb.x)-HALF);
        const dy = Math.max(0, Math.abs(p.y-HEIGHT/2-orb.y)-HEIGHT/2);
        if (dx*dx + dy*dy <= orb.r*orb.r) {
          s.orbReady[orb.index] = s.frames + 660;
          magic.hit(s,role,orb.type);
          break;
        }
      }
      const bell=window.Talents?.running(s,2);
      const magnet=magic?.active(s,role)==='magnet';
      const bonus = (s.superRoles?.[1-role] ? 22 : 0);
      const reach = bonus + (magic?.reach(s,role) ?? 0);
      mail.forEach((letter, i) => {
        if(s.collected[i]||(letter.role!=null&&letter.role!==role)||s.frames<(s.retake?.[i]||0))return;
        const x=p.x,y=p.y-HEIGHT/2,dx=Math.abs(x-letter.x),dy=Math.abs(y-letter.y);
        const field=powered?(window.Talents?.running(s,5)?672:355):magnet?252:bell?166:0;
        if(magic&&(s.mailArcs?.[i]||field>0&&Math.hypot(dx,dy)<field)){
          s.mailArcs||={};
          const flight=s.mailArcs[i]||={x:letter.x,y:letter.y,role,origin:letter.x};
          const kind=powered?'astra':magnet?'magnet':'bell';
          if(!magic.pull(s,role,flight,x,y,false,kind))return;
          delete s.mailArcs[i];
          magic.score(s,'pulled');
          if(flight.arc.kind==='bell'&&s.talents[1-role].id===2)magic.scoreOnce(s,'cowHelp');
          if(flight.arc.kind==='magnet')magic.score(s,'magnetMail');
        }else if(dx>=36+(powered?205:reach)||dy>=44+(powered?205:reach))return;
        if(magic&&!magic.reward(s,role)){
          (s.retake||={})[i]=s.frames+34;return;
        }
        s.collected[i] = true;
        magic?.help(s,role);
      });
      s.atGoal[role] = !!cfg.goal && overlap(p, cfg.goal);
    }
    updatePads(s, cfg);
    s.ready = s.collected.every(Boolean) && (cfg.requiredGroups || []).every(key => s.groups[key]);
    if (s.atGoal.every(Boolean) && s.ready) {
      s.won = true;
      s.running = false;
    }
    return s;
  }

  window.Physics = {create, input, step, platforms, hazards, winds, waterY, letters, orbs};
})();
