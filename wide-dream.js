// Short landscape screens share the same Dream simulation and input coordinates.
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
  const top = 82;
  const team = (r, role) => role === r ? '我' : roleName(r);
  function sky(c, t, h) {
    // Continue twinkling past the safe area, including under translucent controls.
    const field = h - top;
    const tint = c.createLinearGradient(0, top, 0, h + 200);
    tint.addColorStop(0, '#1b14429c');
    tint.addColorStop(.55, '#212555a3');
    tint.addColorStop(1, '#251746ed');
    box(c, -120, top, 1680, field + 200, tint);
    for (let i = 0; i < 105; i++) {
      const x = i * 16 - 120;
      const y = top + field * (.34 + .13 * sin(t * .38 + i * .086) + .10 * cos(i * .14));
      const len = field * (.11 + .06 * sin(i * .30));
      box(c, x, y - len, 16, len, '#70f5db0d');
      box(c, x, y, 16, 6, '#aedbeb1c');
      box(c, x, y + 6, 16, len * .52, '#be8afa11');
    }
    for (let i = 0; i < 95; i++) {
      const x = ((i * 433 + 1680 - t * 8 % 1680) % 1680) - 120;
      const y = top + 12 + ((i * 317 + i * i * 29) % (field + 170));
      if (i % 7) box(c, x, y, 4, 4, '#e9e7ff75');
      else spark(c, x, y, 5 + 3 * cos(i + t * 2), '#fbe1b9aa');
    }
  }
  function controls(c, h) {
    box(c, 0, h - 55, 1440, 55, '#181634ed');
    box(c, 0, h - 55, 1440, 3, '#c9bce944');
    for (const x of [476, 964]) box(c, x - 2, h - 43, 4, 30, '#c9bce966');
  }
  function signal(c, s, r, role, h, label, done) {
    const powered = window.RelaySkills?.active(s, r);
    const skill = s.mode === 0 ? '增压' : '聚焦';
    const name = team(r, role) + (powered ? ' · ' + skill : '');
    const hint = s.superRoles[r] ? '自动' : label;
    const x = r ? 1202 : 238;
    text(c, x, h - 26, name + ' · ' + hint, 32, done ? mint : colors[r], 448);
  }

  function cockpit(c, hero, x, y, s, t, shield, scale) {
    c.save();
    c.translate(round(x), round(y));
    c.scale(scale, scale);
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
          window.RelaySkills?.active(s,side < 0 ? 0 : 1) ? mint : i < 2 ? '#fff3a4' : i === 2 ? '#ff9565' : '#fa718b');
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
    // Preserve both gameplay axes, including the true storm and gate hit areas.
    const scale = clamp((h - top) / 435, .79, 1);
    const lower = h - 59 - 85 * scale, upper = top + 113 * scale;
    const sy = (lower - upper) / (605 - 196);
    const Y = y => upper + (y - 196) * sy;
    const tx = s.target.x, ty = Y(s.target.y), x = s.ship.x, y = Y(s.ship.y);
    const assist = s.superRoles.some(Boolean);
    const rx = 83 - 23 * s.d + (assist ? 39 : 0), ry = rx * .85 * sy;
    const locked = s.aligned > 0, goal = locked ? mint : colors[0];
    stroke(c, [[tx, top], [tx, h - 55]], 3, '#ffd26966');
    stroke(c, [[0, ty], [1440, ty]], 3, '#ff9db766');
    c.setLineDash([9, 14]);
    stroke(c, [[x, y], [tx, ty]], 5, '#fff6dcac');
    c.setLineDash([]);
    oval(c, tx, ty, rx, ry, 14, ink);
    oval(c, tx, ty, rx, ry, 7, goal);
    for (let j = 0; j < 8; j++) {
      const a = j * PI / 4 + .7 * t;
      spark(c, tx + rx * sin(a), ty + ry * cos(a), j % 2 ? 4 : 9, cream);
    }
    star(c, tx, ty, 23 + 3 * sin(3 * t), goal);
    if (!assist) {
      const cx = s.storm.x, cy = Y(Dream.cloudY(s)), dy = 62 * sy;
      box(c, cx - 92, cy - dy, 184, 2 * dy, '#eb598951');
      c.setLineDash([8, 6]);
      c.lineWidth = 3;
      c.strokeStyle = '#ff9bb7bf';
      c.strokeRect(cx - 92, cy - dy, 184, 2 * dy);
      c.setLineDash([]);
      for (const [off, size] of [[-43, 37], [43, 37], [0, 57]]) {
        const yy = cy - size / 2 - (off ? 0 : 9);
        panel(c, cx + off - 31, yy, 62, size, ink, 9);
        panel(c, cx + off - 26, yy + 5, 52, size - 10, '#996eb5', 6);
      }
      const bolt = [[cx+7,cy-25],[cx-10,cy+2],[cx+8,cy+2],[cx-4,cy+29]];
      stroke(c, bolt, 15, ink);
      stroke(c, bolt, 8, colors[0]);
    }
    cockpit(c, hero, x, y, s, t, !!s.shield || assist, scale);
    if (s.flash && s.good) burst(c, x, y, s.flash);
    if (locked) oval(c, x, y - 13 * scale, 98 * scale, 94 * scale, 7, mint, tau * min(1, s.aligned / 11));
    const nearX = locked || abs(x - tx) < rx * .65;
    const nearY = locked || abs(y - ty) < ry * .65;
    controls(c, h);
    signal(c, s, 0, role, h, nearX ? '停住' : x < tx ? '向右' : '向左', nearX);
    signal(c, s, 1, role, h, nearY ? '停住' : y < ty ? '按降' : '按升', nearY);
    const status = s.stun ? '碰到雷云 · 减速中' : s.wait ? '穿过星环啦！' : locked ? '一起稳住！' :
      s.shield || assist ? '护盾开启' : s.cooldown ? '护盾充能中' : '遇到雷云按开盾';
    text(c, 720, h - 26, status, 31, s.stun ? colors[1] : mint);
    if (s.cooldown) meter(c, 720, h - 60, 204, 1 - s.cooldown / 165, mint);
  }

  function prism(c, s, hero, h, role, t) {
    const field = h - top;
    const cy = h - 106, reach = cy - top - 43;
    const flower = [720 + (s.flowerX - 720) * .21, top + .38 * field];
    const passed = s.p.map(p => Dream.lit(s, p));
    controls(c, h);
    for (let r = 0; r < 2; r++) {
      const p = s.p[r], col = colors[r], good = passed[r];
      const cx = r ? 1090 : 350;
      const point = a => [cx + 261 * sin(a), cy - reach * cos(a)];
      const aim = point(p.goal), tip = point(p.angle);
      for (let j = 0; j <= 50; j++) {
        const rad = -1.08 + 2.16 * j / 50;
        const [x,y] = point(rad);
        const match = abs(rad - p.goal) <= Dream.tolerance(s, r);
        const w = match ? 8 : 5;
        box(c, x - w / 2, y - 3, w, j % 5 ? 5 : 10, match ? col : '#e5cdffa6');
      }
      if (good) {
        stroke(c, [aim, flower], 21, col + '69');
        stroke(c, [aim, flower], 8, col);
        stroke(c, [aim, flower], 2, cream);
      } else {
        c.setLineDash([7, 11]);
        stroke(c, [aim, flower], 3, '#ede0ffa3');
        c.setLineDash([]);
      }
      stroke(c, [[cx, cy], tip], 24, col + '52');
      stroke(c, [[cx, cy], tip], 9, col);
      stroke(c, [[cx, cy], tip], 3, cream);
      oval(c, ...aim, 31, 31, 12, ink);
      oval(c, ...aim, 31, 31, 6, good ? mint : col);
      star(c, ...aim, 24, good ? mint : col);
      spark(c, ...tip, 15, cream);
      c.save();
      c.translate(cx, cy);
      c.rotate(p.angle * .49);
      const corners = [[0,-54],[-52,25],[52,25],[0,-54]];
      stroke(c, corners, 13, ink);
      c.fillStyle = col;
      c.fill();
      stroke(c, [[-37,14],[0,-39],[3,21]], 6, cream);
      c.restore();
      const size = clamp(field * .23, 82, 130);
      const x = r ? 1247 : 193, y = h - 76;
      panel(c, x - 66, y, 132, 19, ink, 5);
      box(c, x - 59, y + 3, 118, 6, col);
      hero(r, x, y, size, t, false, r ? -1 : 1, '', 0, false);
      const action = good ? '已对准' : p.goal < p.angle ? '向左转' : '向右转';
      signal(c, s, r, role, h, action, good);
    }
    const [x,y] = flower;
    for (let j = 0; j < 8; j++) {
      const a = j * PI / 4 + .24 * t;
      const distance = 30 + 10 * s.aligned / 42;
      const col = passed[j%2] ? colors[j%2] : '#8367af';
      const px = x + distance * cos(a), py = y + distance * sin(a);
      panel(c, px - 17, py - 17, 34, 34, ink, 8);
      panel(c, px - 12, py - 12, 24, 24, col, 6);
    }
    star(c, x, y, 27, s.aligned ? mint : colors[0]);
    oval(c, x, y, 63, 63, 6, '#b8aeef8a');
    if (s.aligned) oval(c, x, y, 63, 63, 7, mint, tau * min(1, s.aligned / 42));
    if (s.flash) burst(c, x, y, s.flash);
    const caption = s.wait ? '花开啦！' : passed.every(Boolean) ? '松手，保持住！' : '光点对准星标后松手';
    text(c, 720, h - 26, caption, 31, s.aligned ? mint : cream);
  }

  function letter(c,x,y,angle,scale=1) {
    c.save();c.translate(round(x),round(y));c.rotate(angle);
    c.scale(scale,scale);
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
  function delivery(c, s, hero, h, role, t) {
    const size = clamp((h - top) * .217, 78, 124);
    const rows = [h - 79, top + size * 1.29 + 33];
    const b = s.pack, receiver = 1 - s.owner;
    const radius = Dream.catchRadius(s);
    const ready = b && s.p[receiver].moved && abs(b.to - s.p[receiver].x) < radius;
    const color = ready ? mint : colors[receiver];
    for (let r = 0; r < 2; r++) {
      const y = rows[r], p = s.p[r], x = p.x;
      panel(c, 26, y, 1388, 24, ink, 5);
      box(c, 33, y + 3, 1374, 6, colors[r]);
      for (let j = 0; j < 38; j++) box(c, 43 + 36 * j, y + 13, 21, 6, shade[r]);
      if (b && r === receiver) {
        const at = b.to;
        panel(c, at - radius, y - size - 8, 2 * radius, size + 19, color + '48', 7);
        oval(c, at, y - 3, radius, 13, 8, color);
        for (const j of [-1,1]) box(c, at + j * radius - 3, y - size, 6, size - 4, color);
        const pointer = y - size * 1.24 - 24 + 4 * sin(t * 5);
        for (let i = 0; i < 4; i++) box(c, at - 16 + 4 * i, pointer + i * 4, 32 - i * 8, 4, color);
        meter(c, at, y + 11, 2 * radius, 1 - b.age / b.span, color);
      }
      const moving = !!p.dx;
      const face = p.dx || ((b ? b.to : 720) < x ? -1 : 1);
      hero(r, x, y - 3, size, t, moving, face, '', moving ? 2 + Number(sin(t * 16) > 0) : 0, false);
      if (!b && s.owner === r) letter(c, x + (x > 720 ? -1 : 1) * size * .93, y - size * .53 + 3 * sin(t * 4), .12 * sin(t * 3));
      if (s.flash && s.good && s.owner === r) burst(c, x, y - size * .6, s.flash);
    }
    box(c, 0, h - 55, 1440, 55, '#181634ed');
    if (b) {
      const ratio = b.age / b.span;
      // Launch from the same hand that held the envelope. Settle low at the
      // receiver's feet so the incoming envelope never hides their face.
      const hand = b.from + (b.from > 720 ? -1 : 1) * size * .93;
      const path = u => [hand + (b.to - hand) * u,
        rows[s.owner] + (rows[receiver] - rows[s.owner]) * u - size * .53 -
        27 * sin(PI * u) + (size * .53 - 17) * u ** 5];
      for (let i = 0; i < 21; i++) {
        const [x,y] = path(ratio + (1 - ratio) * i / 21);
        box(c, x - 3, y - 3, 7, 7, '#fff1d9bd');
      }
      const [x,y] = path(ratio);
      letter(c, x, y, .23 * sin(tau * ratio), 1 - .4 * ratio ** 5);
      const dir = b.to < s.p[receiver].x ? '向左' : '向右';
      const prompt = ready ? '停稳，等信落下' : dir + '移到亮圈';
      const slow = window.RelaySkills?.shared(s);
      const eta = (slow ? '滞空中 · ' : '') + '还剩 ' + Dream.deliveryETA(s).toFixed(1) + ' 秒';
      text(c, 478, h - 26, team(receiver, role) + '接信 · ' + prompt, 32, color);
      text(c, 1010, h - 26, eta, 31, slow ? mint : cream);
    } else {
      const label = s.wait ? (s.good ? '接住啦！' : '再寄一次！') :
        (role === s.owner ? '请你' : roleName(s.owner)) + '按「发信」';
      const next = s.wait && !s.good ? '持信人重新发信' : '接到信后交换任务';
      text(c, 485, h - 26, label, 32, colors[s.owner]);
      text(c, 955, h - 26, next, 31, cream);
    }
  }

  function draw(c, s, cfg, hero, h, role) {
    const scene = s.extra, t = scene.frames / 60;
    c.save();
    c.imageSmoothingEnabled = false;
    c.lineJoin = 'round';
    sky(c, t, h);
    c.beginPath();
    c.rect(0, top, 1440, h - top);
    c.clip();
    if (scene.mode === 0) flight(c, scene, hero, h, role, t);
    else if (scene.mode === 1) prism(c, scene, hero, h, role, t);
    else delivery(c, scene, hero, h, role, t);
    c.restore();
  }
  window.WideDream = {draw};
})();
