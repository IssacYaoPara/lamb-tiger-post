// Portrait layout for the 900-unit arcade. It only reads the shared workshop.
(() => {
  'use strict';
  const { min, max, round, sin, cos, PI } = Math;
  const clamp = (n, lo, hi) => min(hi, max(lo, n));
  const W = 900, HUD = 90;

  function rect(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(round(x), round(y), round(w), round(h));
  }

  function frame(c, a, x, y, w, h, edge, fill = '#271936ee', thickness = 4) {
    a.plate(c, x + 3, y + 6, w, h, '#180f2e80', 14);
    a.plate(c, x, y, w, h, edge, 14);
    a.plate(c, x + thickness, y + thickness, w - 2 * thickness, h - 2 * thickness, fill, 10);
  }

  function word(c, text, x, y, size, color = '#fff3de', limit = 840) {
    c.font = 'bold ' + round(size) + 'px "Microsoft YaHei","PingFang SC",sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.strokeStyle = '#2d193e';
    c.lineJoin = 'round';
    c.lineWidth = 5;
    c.strokeText(text, round(x), round(y), limit);
    c.fillStyle = color;
    c.fillText(text, round(x), round(y), limit);
  }

  function heroAt(c, a, hero, role, x, y, size, time) {
    const foot = round(y + 2.7 * sin(time * 3.1 + role));
    if (hero) hero(role, x, foot, size, time, false, role ? -1 : 1, '', 0, false);
    else a.avatar(c, role, x, foot, size);
  }

  function backdrop(c, a, id, h, visible) {
    const sheet = a.image('workshop-sets.webp');
    if (sheet?.naturalWidth) {
      // Keep the kitchen skyline and cabinet fascia at their original proportions.
      const scale = max(W / 574, visible / 322);
      const sw = W / scale, sh = visible / scale;
      const sx = id % 2 * 576 + 1 + (574 - sw) / 2;
      const sy = Math.floor(id / 2) * 324 + 1 + (322 - sh) / 2;
      c.drawImage(sheet, sx, sy, sw, sh, 0, HUD, W, visible);
    }
    rect(c, 0, HUD, W, visible, '#190f3328');
    if (visible < h - HUD) rect(c, 0, HUD + visible, W, h - HUD - visible, '#2a1a38');
  }

  function order(c, a, s, y, h, size) {
    frame(c, a, 42, y, W - 84, h, '#ffd283', '#291935f5');
    word(c, '第 ' + (s.round + 1) + ' 单  ·  ' + a.dishes[s.recipe], 450, y + h * .255, size + 7);
    const line = y + h * .69;
    const icon = min(72, h * .465);
    for (let i = 0; i < 2; i++) {
      const id = s.menu[i];
      const x = 106 + 254 * i;
      a.icon(c, id, x, line, icon, true);
      const col = i < s.cut ? a.mint : s.cut === i ? a.colors[0] : a.white;
      word(c, a.ingredients[id], x + 101, line, size, col, 145);
      if (i < s.cut) a.tick(c, x - 20, line - icon * .27);
    }
    word(c, '+', 296, line, size + 3, '#e5cda7');
    rect(c, 577, line - size * .62, 3, size * 1.24, '#947083');
    word(c, '火候  ' + a.flames[s.heat], 714, line, size, a.colors[1], 232);
  }

  function flames(c, a, x, y, size, count, t) {
    const w = size * .22;
    for (let n = 0; n < count; n++) {
      const cx = x + (n - (count - 1) / 2) * w * 1.29;
      const height = size * (.44 + .05 * sin(t * 7 + n * 1.7));
      const bottom = y + size * .24;
      a.plate(c, cx - w / 2, bottom - height, w, height, '#ff6f30', w * .25);
      rect(c, cx - w * .24, bottom - height - w * .28, w * .45, w * .40, '#ff9843');
      a.plate(c, cx - w * .23, bottom - height * .67, w * .45, height * .6, '#ffdd61', 4);
    }
  }

  function kitchen(c, a, s, hero, h, role) {
    const t = s.frames / 60, usable = h - HUD;
    const margin = clamp(usable * .021, 12, 28);
    const orderH = min(196, usable * .184);
    const rowH = min(344, usable * .266);
    const rowStart = h - 2 * rowH - 2 * margin;
    const start = HUD + margin, end = start + orderH;
    const roomH = rowStart - end;
    const font = clamp(usable * .035, 33, 41);
    backdrop(c, a, s.round % 2 ? 3 : 0, h, rowStart - HUD + margin * .45);
    order(c, a, s, start, orderH, font);
    const potSize = min(310, roomH * .94);
    const foot = rowStart - 8;
    for (let r = 0; r < 2; r++) {
      heroAt(c, a, hero, r, r ? 719 : 181, foot, min(224, roomH * .73), t);
    }
    const ready = s.cut === 2 && !s.cook;
    const dish = s.served ? 4 + s.recipe : s.cut === 2 ? 7 : 6;
    const potY = foot - potSize * .49 + 3 * sin(t * 3);
    a.icon(c, dish, 450, potY, potSize, true);
    const q = (s.frames - s.lastCut) / 27;
    if (q >= 0 && q < 1) {
      a.icon(c, s.lastFood, 215 + q * 235, potY + 10 - roomH * .36 * sin(PI * q), 68, true);
    }
    if (s.cook) {
      rect(c, 338, foot - 12, 224, 12, a.ink);
      rect(c, 338, foot - 12, 224 * (1 - s.cook / round(36 + 13 * s.difficulty)), 12, a.mint);
    }
    if (s.served) {
      a.burst(c, 450, potY, s);
      word(c, '上菜啦！', 450, max(end + 26, potY - potSize * .42), font + 6, a.mint);
    }
    for (let r = 0; r < 2; r++) {
      const p = s.players[r], y = rowStart + r * (rowH + margin);
      const color = a.colors[r];
      const focused = role == null || role === r;
      const fireReady = p.slot === s.heat;
      const gold = p.locked ? '食材齐了' : s.tray[p.slot] === s.menu[s.cut] ? '按跳跃下料' : '选' + a.ingredients[s.menu[s.cut]];
      const pink = !fireReady ? '调到' + a.flames[s.heat] : ready ? '按跳跃上菜' : s.cook ? '快煮好了' : '等金队下料';
      const hint = s.served ? '完成' : p.message || (r ? pink : gold);
      const done = s.served || (r ? fireReady && ready : p.locked);
      const titleH = min(76, max(54, rowH * .28));
      frame(c, a, 22, y, 856, rowH, focused ? color : '#9a7b97', r ? '#3d2341' : '#42273b');
      word(c, r ? '粉队掌勺' : '金队备菜', 152, y + titleH / 2 + 2, font, color);
      word(c, hint, 666, y + titleH / 2 + 2, font, done ? a.mint : a.white, 358);
      const n = s.range[r], pitch = 828 / n;
      const cellH = rowH - titleH - 15;
      const iconSize = min(147, cellH - font - 6);
      for (let i = 0; i < n; i++) {
        const x = 450 + (i - (n - 1) / 2) * pitch;
        const selected = p.slot === i;
        const right = r ? i === s.heat : s.tray[i] === s.menu[s.cut];
        const top = y + titleH;
        const w = pitch - 12;
        frame(c, a, x - w / 2, top, w, cellH, selected ? color : '#774765',
              selected ? '#774351' : '#361f37', selected ? 6 : 3);
        const cy = top + (cellH - font) / 2 + 1;
        if (r) flames(c, a, x, cy, iconSize, i + 1, t);
        else a.icon(c, s.tray[i], x, cy, iconSize, true);
        word(c, r ? a.flames[i] : a.ingredients[s.tray[i]], x, top + cellH - font * .65 - 7,
             font - 2, selected ? color : a.white, w - 14);
        if (selected && right) a.tick(c, x + w / 2 - 20, top + 19);
      }
    }
  }

  function status(c, a, title, y, h, success = false) {
    frame(c, a, 73, y, W - 146, h, success ? a.mint : '#b78bb5', '#28193ef3');
    word(c, title, W / 2, y + h / 2, clamp(h * .44, 35, 46), success ? a.mint : a.white, W - 191);
  }

  function claw(c, x, y, radius, closed, a) {
    a.plate(c, x - 24, y - radius * 1.18, 48, 28, a.ink);
    a.plate(c, x - 18, y - radius * 1.18 + 4, 36, 18, a.mint, 5);
    for (const side of [-1, 1]) {
      const joint = x + side * radius;
      const tip = x + side * radius * (closed ? .34 : .66);
      for (const [stroke, color] of [[19, a.ink], [9, a.white]]) {
        c.strokeStyle = color; c.lineWidth = stroke; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(x, y - radius * .91);
        c.lineTo(joint, y - radius * .49);
        c.lineTo(joint, y + radius * .31);
        c.lineTo(tip, y + radius * .65);
        c.stroke();
      }
    }
  }

  function crane(c, a, s, hero, h, role) {
    const t = s.frames / 60, usable = h - HUD;
    const margin = clamp(usable * .018, 11, 29);
    const header = clamp(usable * .11, 72, 115);
    const footer = clamp(usable * .193, 134, 263);
    const top = HUD + header + margin * 2;
    const bottom = h - footer - margin * 2;
    const total = bottom - top;
    const [cols, rows] = s.range;
    const [gold, pink] = s.players;
    const w = 808 / cols, cellH = (total - 35) / rows;
    const radius = min(69, w * .374, cellH * .389);
    const xAt = i => 450 + (i - (cols - 1) / 2) * w;
    const yAt = j => top + 26 + cellH * (j + .5);
    const x = xAt(gold.cursor), y = yAt(pink.cursor);
    const tx = xAt(s.target[0]), ty = yAt(s.target[1]);
    const lift = s.wait ? min(110, ty - top - radius) * (1 - s.wait / 56) : 0;
    backdrop(c, a, 1, h, usable);
    status(c, a, s.served ? '夹到啦！' : gold.locked ? '粉队对准后按跳跃' : pink.locked ? '金队对准后按跳跃' : '对准金色光圈里的礼物',
           HUD + margin, header, s.served);
    frame(c, a, 27, top, 846, total, '#725682', '#241537b6');
    rect(c, x - 4, top + 7, 8, total - 13, gold.locked ? a.mint : a.colors[0]);
    rect(c, 33, y - 4, 835, 8, pink.locked ? a.mint : a.colors[1]);
    a.plate(c, x - 39, top + 7, 78, 21, a.ink, 6);
    a.plate(c, x - 32, top + 11, 64, 12, gold.locked ? a.mint : a.colors[0], 4);
    for (const end of [34, 846]) {
      a.plate(c, end, y - 26, 23, 52, a.ink, 5);
      a.plate(c, end + 5, y - 21, 13, 42, pink.locked ? a.mint : a.colors[1], 5);
    }
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const gx = xAt(col), gy = yAt(row);
        const lit = s.target[0] === col && s.target[1] === row;
        if (lit) {
          c.beginPath(); c.arc(gx, gy, radius + 4 * sin(t * 4), 0, 2 * PI);
          c.fillStyle = '#593451'; c.fill();
          c.lineWidth = 8; c.strokeStyle = '#ffe482'; c.stroke();
          for (let j = 0; j < 4; j++) {
            const theta = t + j * Math.PI / 2;
            const sx = gx + (radius + 7) * cos(theta), sy = gy + (radius + 7) * sin(theta);
            rect(c, sx - 6, sy - 2, 12, 4, a.white);
            rect(c, sx - 2, sy - 6, 4, 12, a.white);
          }
        }
        c.globalAlpha = lit ? 1 : .67;
        a.icon(c, s.craneItems[row * cols + col], gx, gy - (lit ? lift : 0), round(radius * (lit ? 1.69 : 1.27)));
        c.globalAlpha = 1;
      }
    }
    claw(c, x, y - lift, radius * .97, s.served, a);
    a.burst(c, tx, ty - lift, s);
    for (let r = 0; r < 2; r++) {
      const p = s.players[r], ux = r ? 663 : 237;
      const aligned = p.slot === s.target[r];
      const hint = p.message || (p.locked ? '已锁定' : aligned ? '按跳跃' : r ? '左升右降' : '左右选列');
      const y0 = bottom + margin;
      const edge = role == null || role === r ? a.colors[r] : '#906f97';
      frame(c, a, ux - 207, y0, 414, footer, edge);
      const portrait = min(143, footer * .69);
      heroAt(c, a, hero, r, ux - 115, y0 + (footer + portrait) / 2, portrait, t);
      word(c, r ? '粉队 · 高度' : '金队 · 方向', ux + 68, y0 + footer * .32, 31, a.colors[r], 248);
      word(c, hint, ux + 68, y0 + footer * .68, min(43, footer * .28), aligned ? a.mint : a.white, 244);
    }
  }

  function memory(c, a, s, hero, h, role) {
    const t = s.frames / 60, usable = h - HUD;
    const mid = HUD + usable / 2;
    const band = clamp(usable * .112, 76, 134);
    const margin = clamp(usable * .024, 15, 40);
    const zone = (usable - band) / 2;
    const count = s.range[0], pitch = min(254, 852 / count);
    const cardW = pitch - 14, cardH = min(zone * .595, cardW * 1.62);
    const artSize = min(cardH * .71, cardW * .81);
    backdrop(c, a, 2, h, usable);
    const message = s.preview ? '记住两排图案！' : s.wait ? (s.served ? '配成一对！' : '记住位置，再试一次')
      : s.players[0].locked ? '等粉队翻牌' : s.players[1].locked ? '等金队翻牌' : '找出上下相同的图案';
    status(c, a, message, mid - band / 2, band, s.served);
    if (s.preview) {
      const full = s.frames >= 2040 ? 100 : round(158 - 48 * s.difficulty);
      rect(c, 101, mid + band / 2 - 15, 698 * min(1, s.preview / full), 7, a.mint);
    }
    for (let r = 0; r < 2; r++) {
      const p = s.players[r], sign = r ? 1 : -1;
      const y = mid + sign * (band / 2 + margin * 1.55 + cardH / 2);
      const headSpace = zone - cardH - margin * 1.55;
      const center = y + sign * (cardH + headSpace) / 2;
      const portrait = min(192, headSpace * .68);
      const focused = role == null || role === r;
      heroAt(c, a, hero, r, r ? 699 : 200, center + portrait * .49, portrait, t);
      const title = r ? '粉队 · 下排' : '金队 · 上排';
      const hint = s.preview ? '先看牌' : p.locked ? '已翻开' : '按跳跃翻牌';
      const textCenter = r ? 351 : 549;
      if (headSpace >= 142) {
        word(c, title, textCenter, center - 27, 41, a.colors[r]);
        word(c, hint, textCenter, center + 31, 35, focused ? a.white : '#ccbbdc');
      } else {
        word(c, title + '   ' + hint, textCenter, center, 33, a.colors[r], 520);
      }
      for (let j = 0; j < count; j++) {
        const x = 450 + (j - (count - 1) / 2) * pitch;
        const suit = s.deck[r][j];
        const matched = s.matched.includes(suit), chosen = p.slot === j && !matched;
        const reveal = s.preview || matched || (chosen && p.locked);
        const edge = matched ? a.mint : chosen ? a.colors[r] : '#9e84b7';
        frame(c, a, x - cardW / 2, y - cardH / 2, cardW, cardH,
              edge, reveal ? '#4d3459' : '#483771', chosen ? 7 : 4);
        if (reveal) a.icon(c, suit, x, y, round(artSize));
        else {
          a.plate(c, x - cardW / 2 + 14, y - cardH / 2 + 14, cardW - 28, cardH - 28, '#68579d');
          word(c, '?', x, y, min(87, cardH * .45), '#eee1ff');
        }
        if (matched) a.tick(c, x + cardW / 2 - 24, y - cardH / 2 + 23);
        if (chosen) {
          for (const dy of [-1, 1]) rect(c, x - cardW * .36, y + dy * cardH / 2 - 5, cardW * .72, 11, edge);
        }
        if (s.served && p.slot === j) a.burst(c, x, y, s);
      }
    }
  }

  function draw(c, state, cfg, hero, h, role) {
    const s = state.extra;
    c.save();
    c.imageSmoothingEnabled = false;
    c.beginPath(); c.rect(0, HUD, W, h - HUD); c.clip();
    [kitchen, crane, memory][s.mode](c, window.Workshop.art, s, hero, h, role);
    c.restore();
  }
  window.PocketWorkshop = { draw };
})();
