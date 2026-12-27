// Portrait layouts for the three shared machines. Only the projection changes.
(() => {
  'use strict';
  const { sin, cos, abs, round, min, max, PI } = Math;
  const tau = PI * 2;
  const ink = '#20193f', cream = '#fff5d6', mint = '#77f2d2';
  const colors = ['#ffcf62', '#ff94b7'];
  const shade = ['#994e3c', '#9f4168'];
  const clamp = (v, a, b) => min(b, max(a, v));
  const roleName = r => r ? '粉队' : '金队';

  function box(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(round(x), round(y), round(w), round(h));
  }
  function panel(c, x, y, w, h, color, cut = 8) {
    box(c, x + cut, y, w - cut * 2, h, color);
    box(c, x, y + cut, w, h - cut * 2, color);
  }
  function text(c, x, y, value, size, color = cream, limit = 780) {
    c.font = '900 ' + size + 'px "Microsoft YaHei", "PingFang SC", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 6;
    c.lineJoin = 'round';
    c.strokeStyle = ink;
    c.strokeText(value, x, y, limit);
    c.fillStyle = color;
    c.fillText(value, x, y, limit);
  }
  function stroke(c, points, width, color) {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(round(x), round(y));
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  }
  function oval(c, x, y, rx, ry, w, color, arc = tau) {
    c.beginPath();
    if (arc>=tau) c.ellipse(x, y, rx, ry, 0, 0, tau);
    else c.ellipse(x, y, rx, ry, 0, -PI / 2, arc - PI / 2);
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
  }
  function spark(c, x, y, r, color) {
    box(c, x - r, y - 2, 2 * r, 4, color);
    box(c, x - 2, y - r, 4, 2 * r, color);
    box(c, x - 3, y - 3, 6, 6, cream);
  }
  function star(c, x, y, r, color) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const radius = r * (i % 2 ? .53 : 1);
      c.lineTo(round(x + sin(i * PI / 5) * radius), round(y - cos(i * PI / 5) * radius));
    }
    c.closePath();
    c.lineWidth = 7;
    c.strokeStyle = ink;
    c.stroke();
    c.fillStyle = color;
    c.fill();
    box(c, x - r * .27, y - r * .24, r * .27, r * .29, cream);
  }
  function burst(c, x, y, n) {
    if (n <= 0) return;
    for (let j = 0; j < 12; j++) {
      const a = j * PI / 6;
      const d = 63 + (1 - n / 32) * 77;
      spark(c, x + d * sin(a), y + d * cos(a), 3 + n / 4, j % 2 ? mint : colors[0]);
    }
  }
  function meter(c, x, y, w, progress, color) {
    panel(c, x - w / 2 - 4, y - 4, w + 8, 18, ink, 4);
    box(c, x - w / 2, y, w, 10, '#655379');
    box(c, x - w / 2, y, w * clamp(progress, 0, 1), 10, color);
  }
  function signal(c, r, x, y, label, role, done) {
    const color = done ? mint : colors[r];
    panel(c, x - 133, y - 28, 266, 56, role === r ? color : '#9783a9');
    panel(c, x - 130, y - 25, 260, 50, ink);
    text(c, x, y, (role === r ? '我' : roleName(r)) + ' · ' + label, 31, color, 239);
  }
  function night(c, t, h) {
    box(c, 0, 90, 900, h - 90, '#19163843');
    for (let i = 0; i < 42; i++) {
      const x = (i * 173 + 900 - (t * 8) % 900) % 900;
      const y = 105 + (i * 137) % (h - 120);
      if (i % 6) box(c, x, y, 4, 4, '#e9e7ff75');
      else spark(c, x, y, 5 + 3 * cos(i + t * 2), '#fbe1b9aa');
    }
  }

  function cockpit(c, hero, x, y, s, t, shield) {
    c.save();
    c.translate(round(x), round(y));
    c.rotate(s.p[0].dx * .045);
    if (shield) {
      oval(c, 0, -16, 99, 91, 15, '#57e1cf3f');
      oval(c, 0, -16, 99, 91, 4, mint);
    }
    for (const side of [-1, 1]) {
      const xx = side * 36;
      const flame = 39 + 7 * sin(t * 23 + side);
      for (let i = 0; i < 5; i++) {
        box(c, xx - 14 + i * 3, 26 + i * flame / 5, 28 - i * 6, 10,
          i < 2 ? '#fff3a4' : i === 2 ? '#ff9565' : '#fa718b');
      }
      panel(c, xx - 21, 13, 42, 24, ink, 5);
      box(c, xx - 14, 21, 28, 9, '#94d3ef');
    }
    panel(c, -77, -80, 154, 94, ink, 20);
    panel(c, -70, -73, 140, 78, '#64a1cb', 17);
    panel(c, -62, -63, 124, 62, '#b3ecff', 12);
    hero(0, -36, 1, 83, t, false, 1, '', 0, false);
    hero(1, 36, 1, 83, t, false, -1, '', 0, false);
    panel(c, -93, -10, 186, 42, ink, 9);
    panel(c, -86, -4, 172, 30, '#b25e92', 6);
    box(c, -79, -3, 158, 8, cream);
    for (let r = 0; r < 2; r++) {
      for (let j = 0; j < 3; j++) box(c, (r ? 1 : -1) * (32 + j * 17) - 5, 12, 11, 6, colors[r]);
    }
    panel(c, -20, -13, 40, 47, ink, 7);
    spark(c, 0, 9, 13, mint);
    c.restore();
  }

  function flight(c, s, hero, h, role, t) {
    // Match the game limits and the real elliptical hit test on a tall screen.
    const sx = 678 / (1341 - 99), sy = (h - 442) / (605 - 196);
    const X = x => 111 + (x - 99) * sx;
    const Y = y => 269 + (y - 196) * sy;
    const tx = X(s.target.x), ty = Y(s.target.y);
    const x = X(s.ship.x), y = Y(s.ship.y);
    const assist = s.superRoles.some(Boolean);
    const radius = 83 - 23 * s.d + (assist ? 39 : 0);
    const rx = radius * sx, ry = radius * .85 * sy;
    const locked = s.aligned > 0;
    const goal = locked ? mint : colors[0];
    const inside = ((x - tx) / rx) ** 2 + ((y - ty) / ry) ** 2 <= 1;
    stroke(c, [[tx, 142], [tx, h - 98]], 3, '#ffd26967');
    stroke(c, [[24, ty], [876, ty]], 3, '#ff9db76e');
    c.setLineDash([9, 14]);
    stroke(c, [[x, y], [tx, ty]], 5, '#fff6dcac');
    c.setLineDash([]);
    oval(c, tx, ty, rx, ry, 16, ink);
    oval(c, tx, ty, rx, ry, 8, goal);
    for (let j = 0; j < 8; j++) {
      const a = j * PI / 4 + .7 * t;
      spark(c, tx + rx * sin(a), ty + ry * cos(a), j % 2 ? 5 : 10, cream);
    }
    star(c, tx, ty, 23 + 3 * sin(3 * t), goal);
    if (!assist) {
      const cx = X(s.storm.x), cy = Y(Dream.cloudY(s));
      const w = 184 * sx, height = 124 * sy;
      panel(c, cx - w / 2, cy - height / 2, w, height, '#e7699042');
      c.setLineDash([7, 6]);
      c.lineWidth = 3; c.strokeStyle = '#ff9bb7b8';
      c.strokeRect(cx - w / 2, cy - height / 2, w, height);
      c.setLineDash([]);
      for (const [dx, dy, size] of [[-31, 0, 43], [1, -12, 57], [31, 1, 42]]) {
        panel(c, cx + dx - size / 2, cy + dy - size / 2, size, size, ink, 9);
        panel(c, cx + dx - size / 2 + 5, cy + dy - size / 2 + 5, size - 10, size - 10, '#9b75b9', 8);
      }
      const bolt = [[cx+6,cy-22],[cx-10,cy+3],[cx+8,cy+3],[cx-4,cy+29]];
      stroke(c, bolt, 15, ink);stroke(c, bolt, 8, colors[0]);
    }
    cockpit(c, hero, x, y, s, t, !!s.shield || assist);
    if (s.flash && s.good) burst(c, x, y, s.flash);
    if (inside && locked) {
      oval(c, x, y - 13, 98, 94, 8, mint, tau * min(1, s.aligned / 11));
    }
    const status = s.stun ? '减速中' : s.wait ? '穿过星环！' : locked ? '稳住！' :
      s.shield || assist ? '护盾中' : s.cooldown ? '护盾充能' : '按开盾';
    text(c, 450, 128, status, 34, s.stun ? colors[1] : mint);
    if (s.cooldown) meter(c, 450, 154, 158, 1-s.cooldown/165, mint);
    const nearX = locked || abs(s.ship.x-s.target.x) < radius * .65;
    const nearY = locked || abs(s.ship.y-s.target.y) < radius * .55;
    const dx = s.ship.x < s.target.x ? '向右' : '向左';
    const dy = s.ship.y < s.target.y ? '按降' : '按升';
    signal(c, 0, 225, h-48, s.superRoles[0] ? '自动' : nearX ? '停住' : dx, role, nearX);
    signal(c, 1, 675, h-48, s.superRoles[1] ? '自动' : nearY ? '停住' : dy, role, nearY);
  }

  function prism(c, s, hero, h, role, t) {
    const half = (h - 90) / 2;
    const flower = [450 + (s.flowerX - 720) * .43, 90 + half];
    const passed = s.p.map(p => Dream.lit(s,p));
    for (let r = 0; r < 2; r++) {
      const p = s.p[r], col = colors[r], good = passed[r];
      const direction = r ? -1 : 1;
      const margin = clamp(half * .24, 91, 130);
      const cy = r ? h - margin : 90 + margin;
      const reach = half - margin - 78;
      const span = clamp(reach * 1.24, 290, 399);
      const point = a => [450 + span * sin(a), cy + direction * reach * cos(a)];
      const aim = point(p.goal), tip = point(p.angle);
      for (let j = 0; j <= 50; j++) {
        const rad = -1.08 + 2.16 * j / 50;
        const [x,y] = point(rad);
        const match = abs(rad - p.goal) <= Dream.tolerance(s, r);
        const w = match ? 8 : 5;
        box(c, x - w / 2, y - 3, w, j % 5 ? 5 : 10, match ? col : '#e5cdffa6');
      }
      c.setLineDash([7,11]);
      stroke(c, [aim,flower], 3, '#ede0ffa3');
      c.setLineDash([]);
      if (good) {
        stroke(c, [aim,flower], 21, col+'69');
        stroke(c, [aim,flower], 8, col);
        stroke(c, [aim,flower], 2, cream);
      }
      stroke(c, [[450,cy],tip], 24, col+'52');
      stroke(c, [[450,cy],tip], 9, col);
      stroke(c, [[450,cy],tip], 3, cream);
      oval(c, ...aim, 31, 31, 12, ink);
      oval(c, ...aim, 31, 31, 6, good ? mint : col);
      star(c, ...aim, 24, good ? mint : col);
      spark(c, ...tip, 15, cream);
      c.save();c.translate(450,cy);c.scale(1,direction);c.rotate(-p.angle*.49);
      const corners=[[0,55],[-55,-27],[55,-27],[0,55]];
      stroke(c,corners,13,ink);c.fillStyle=col;c.fill();
      stroke(c,[[-39,-15],[0,39],[3,-23]],6,cream);
      c.restore();
      const action = s.superRoles[r] ? '自动' : good ? '已对准' : p.goal < p.angle ? '向左转' : '向右转';
      signal(c, r, r ? 167 : 733, cy - direction * 25, action, role, good);
      const size = clamp(half * .235, 87, 135);
      const x = r ? 755 : 145, y = cy + size*.39;
      panel(c, x-69,y,138,19,ink,5);box(c,x-62,y+3,124,6,col);
      hero(r,x,y,size,t,false,r?-1:1,'',0,false);
    }
    const [x,y] = flower;
    for (let j = 0; j < 8; j++) {
      const a = j * PI / 4 + .24 * t;
      const distance = 29 + 11 * s.aligned / 42;
      const col = passed[j%2] ? colors[j%2] : '#8367af';
      const px = x + distance * cos(a), py = y + distance * sin(a);
      panel(c,px-17,py-17,34,34,ink,8);
      panel(c,px-12,py-12,24,24,col,6);
    }
    star(c,x,y,28,s.aligned ? mint : colors[0]);
    oval(c,x,y,63,63,6,'#b8aeef8a');
    if (s.aligned) oval(c,x,y,63,63,7,mint,tau*min(1,s.aligned/42));
    if (s.flash) burst(c,x,y,s.flash);
    const caption=s.wait?'花开啦！':s.aligned?'保持住':'双光入花';
    text(c,x>450?182:718,y,caption,36,s.aligned?mint:cream);
  }

  function letter(c,x,y,angle) {
    c.save();c.translate(round(x),round(y));c.rotate(angle);
    panel(c,-39,-28,78,56,ink,5);
    box(c,-33,-22,66,44,cream);
    stroke(c,[[-32,-19],[0,3],[32,-19]],5,'#ad5b72');
    for (const [dy,w] of [[-4,6],[0,18],[4,14],[8,8],[12,4]]) {
      if (dy === -4) {
        box(c,-8,dy,w,4,'#df4e6b');box(c,2,dy,w,4,'#df4e6b');
      } else box(c,-w/2,dy,w,4,'#df4e6b');
    }
    c.restore();
  }
  function delivery(c,s,hero,h,role,t) {
    const field=h-90;
    const size=clamp(field*.148,100,148);
    const rows=[h-87,90+size*1.40+34];
    const scale=(900-184)/(1350-90);
    const X=x=>92+(x-90)*scale;
    const b=s.pack,receiver=1-s.owner;
    const radius=Dream.catchRadius(s);
    const ready=b&&s.p[receiver].moved&&abs(b.to-s.p[receiver].x)<radius;
    const color=ready?mint:colors[receiver];
    const middle=(rows[0]+rows[1])/2-size*.28;
    for (let r=0;r<2;r++) {
      const y=rows[r],p=s.p[r],x=X(p.x);
      panel(c,28,y,844,31,ink);
      box(c,37,y+4,826,7,colors[r]);
      for (let j=0;j<23;j++) box(c,47+36*j,y+17,21,6,shade[r]);
      if (b&&r===receiver) {
        const at=X(b.to), w=radius*scale;
        panel(c,at-w,y-size-8,2*w,size+19,color+'48',7);
        oval(c,at,y-3,w,15,8,color);
        for (let j of [-1,1])box(c,at+j*w-3,y-size,6,size-4,color);
        const pointer=y-size-25+4*sin(t*5);
        for(let i=0;i<4;i++)box(c,at-16+4*i,pointer+i*4,32-i*8,4,color);
        meter(c,at,y+16,min(152,w*2+30),1-b.age/b.span,color);
      }
      const moving=!!p.dx;
      hero(r,x,y-3,size,t,moving,p.dx||((b?b.to:720)<p.x?-1:1),'',moving?2+Number(sin(t*16)>0):0,false);
      if (!b&&s.owner===r)letter(c,x+(x>450?-1:1)*size*.79,y-size*.53+3*sin(t*4),.12*sin(t*3));
      if(s.flash&&s.good&&s.owner===r)burst(c,x,y-size*.6,s.flash);
    }
    if (b) {
      const ratio=b.age/b.span;
      const path=u=>[X(b.from+(b.to-b.from)*u),rows[s.owner]+(rows[receiver]-rows[s.owner])*u-size*.56-33*sin(PI*u)];
      for(let i=0;i<18;i++) {
        const [x,y]=path(ratio+(1-ratio)*i/18);
        box(c,x-3,y-3,7,7,'#fff1d9bd');
      }
      const [x,y]=path(ratio);
      letter(c,x,y,.23*sin(tau*ratio));
      const dir=b.to<s.p[receiver].x?'向左':'向右';
      const prompt=ready?'停稳，等信落下':role===s.owner?'等搭档接信':dir+'移到亮圈';
      const labelX=x>450?197:703;
      text(c,labelX,middle,prompt,34,color,350);
    } else {
      const owner=s.owner;
      const label=s.wait?(s.good?'接住啦！':'再寄一次！'):
        (role===owner?'你':roleName(owner))+'按发信';
      panel(c,216,middle-40,468,80,'#21183fe8',12);
      text(c,450,middle,label,38,s.wait?cream:colors[owner]);
    }
    const bottom=!b?'接到信后，两人交换任务。':
      (role===receiver?'你':roleName(receiver))+'接信  ·  还剩 '+Dream.deliveryETA(s).toFixed(1)+' 秒';
    text(c,450,h-29,bottom,30,b?color:cream);
  }

  function draw(c,s,cfg,hero,h,role) {
    const scene=s.extra,t=scene.frames/60;
    c.save();c.beginPath();c.rect(0,90,900,h-90);c.clip();
    c.imageSmoothingEnabled=false;c.lineJoin='round';
    night(c,t,h);
    if (scene.mode===0) flight(c,scene,hero,h,role,t);
    else if (scene.mode===1) prism(c,scene,hero,h,role,t);
    else delivery(c,scene,hero,h,role,t);
    c.restore();
  }
  window.PocketDream={draw};
})();
