// Hidden workshop scene. All artwork, including the typing mitt, lives in two sheets.
(() => {
  'use strict';

  const room = new Image();
  const cast = new Image();
  const url = window.artURL || (path => path);
  room.src = url('art/dev-room.webp');
  cast.src = url('art/dev-cast.png');

  const cells = {
    director: [7, 3, 176, 187],
    astra: [208, 2, 154, 187],
    keyboard: [394, 58, 182, 101],
    hand: [10, 223, 144, 128],
    token: [205, 213, 153, 153],
    hill: [383, 205, 193, 166],
  };
  const script = [
    ['就做个小游戏！', '好，我开工啦。'],
    ['让小羊的耳朵动一下！', '两只耳朵，分开动！'],
    ['手机和电脑得一起玩！', '第三只手也用上了！'],
    ['再多放几座山！', 'Token 山够吗？'],
    ['Swarm it！多开点子代理！', '小分队，全体出动！'],
    ['抱抱能不能久一点？', '给你们加到一辈子。'],
    ['这次真的只改一个字。', '我先加一台服务器。'],
    ['小羊说，还想玩一关。', '这个需求我喜欢！'],
    ['最后再优化一点点！', '这句话我听过！'],
  ];
  const ink = '#2b163a';
  const yellow = '#ffd46c';
  const cream = '#fff0d5';
  const mint = '#8ef4e3';
  const tau = Math.PI * 2;
  const { sin, cos, round, floor, min, max } = Math;
  let previous = -1;
  let changedAt = -10;
  let previousTime = -1;
  let startTime = 0;
  let clicksAtStart = 0;
  let typingPhase = 0;

  function stepBox(c, x, y, w, h, color, corner = 6) {
    c.fillStyle = color;
    c.fillRect(x + corner, y, w - 2 * corner, h);
    c.fillRect(x, y + corner, w, h - 2 * corner);
    c.fillRect(x + corner / 2, y + corner / 2, w - corner, h - corner);
  }

  function label(c, s, x, y, size, color, limit) {
    c.fillStyle = color;
    c.font = 'bold ' + size + 'px "Microsoft YaHei","PingFang SC",sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(s, x, y, limit);
  }

  function sprite(c, key, x, y, width, angle = 0, flip = false, height) {
    const [sx, sy, sw, sh] = cells[key];
    const w = round(width);
    const h = round(height || width * sh / sw);
    c.save();
    c.translate(round(x), round(y));
    if (angle) c.rotate(angle);
    if (flip) c.scale(-1, 1);
    c.drawImage(cast, sx, sy, sw, sh, -floor(w / 2), -floor(h / 2), w, h);
    c.restore();
  }

  function sparkle(c, x, y, r) {
    if (r < 1) return;
    x = round(x);
    y = round(y);
    r = round(r);
    c.fillStyle = '#fff8b3';
    c.fillRect(x - r, y - 1, r * 2, 3);
    c.fillRect(x - 1, y - r, 3, r * 2);
    c.fillStyle = '#fffde3';
    c.fillRect(x - 2, y - 2, 5, 5);
  }

  function speech(c, text, x, y, w, color, tail) {
    const h = 61;
    stepBox(c, x, y + 5, w, h, '#30173c99', 12);
    stepBox(c, x, y, w, h, ink, 12);
    stepBox(c, x + 4, y + 4, w - 8, h - 8, color, 9);
    for (let j = 0; j < 4; j++) {
      c.fillStyle = ink;
      c.fillRect(tail + j * 5, y + h - 3 + j * 4, 24 - j * 4, 6);
      c.fillStyle = color;
      c.fillRect(tail + 5 + j * 5, y + h - 5 + j * 4, 15 - j * 4, 5);
    }
    label(c, text, x + w / 2, y + h / 2 + 1, 28, ink, w - 28);
  }

  function nameplate(c, x, name, w, color) {
    stepBox(c, x - w / 2, 420, w, 38, ink, 6);
    label(c, name, x, 440, 24, color, w - 14);
  }

  function director(c, t, pulse) {
    const y = 295 + 4 * sin(t * 3.8) - 10 * pulse;
    const lean = 0.025 * sin(t * 2.7 + 1) + 0.05 * pulse;
    c.fillStyle = '#2b173d75';
    c.beginPath();
    c.ellipse(253, 411, 94, 14, 0, 0, tau);
    c.fill();
    c.save();
    c.translate(244, y);
    c.rotate(lean);
    // Tip pivots around the handle held in the tiger's raised paw.
    c.save();
    c.translate(87, 12);
    c.rotate(-0.7 + 0.34 * sin(t * 4.1) + 0.57 * pulse);
    c.fillStyle = ink;
    c.fillRect(0, -6, 139, 12);
    c.fillStyle = '#fff1b3';
    c.fillRect(0, -3, 137, 6);
    c.fillStyle = '#d47547';
    c.fillRect(0, -3, 43, 6);
    c.fillStyle = '#ed584c';
    c.fillRect(128, -4, 11, 8);
    sparkle(c, 140, 0, 4 + 6 * pulse);
    c.restore();
    sprite(c, 'director', 0, 0, 225);
    c.restore();
  }

  function coder(c, t, level, pulse) {
    const beat = typingPhase;
    const x = 655 + 2 * sin(beat) + 2.5 * pulse * sin(beat * 3);
    const y = 252 + 5 * cos(t * 3.6) - 7 * pulse;
    sprite(c, 'astra', x, y, 177);
    if (t % 3.85 < 0.14) {
      for (const offset of [-6, 36]) {
        c.fillStyle = '#242035';
        c.fillRect(round(x + offset - 11), round(y + 9), 24, 29);
        c.fillStyle = mint;
        c.fillRect(round(x + offset - 8), round(y + 22), 17, 4);
      }
    }
    sparkle(c, x + 3, y - 87, 4 + 3 * sin(t * 5));
    // The front of the desk cuts across the floating assistant's feet.
    stepBox(c, 492, 344, 327, 69, '#361935', 8);
    stepBox(c, 498, 349, 315, 48, '#9e4850', 6);
    c.fillStyle = '#ec905c';
    c.fillRect(499, 349, 313, 7);
    c.fillStyle = '#72334c';
    c.fillRect(501, 390, 309, 9);
    sprite(c, 'keyboard', 652, 363, 237, 0.055, false, 88);
    for (let i = 0; i < 3; i++) {
      const phase = beat * 1.46 + i * tau / 3;
      const hit = (1 + sin(phase)) / 2;
      const hx = 570 + i * 79 + sin(beat * 0.49 + i) * 9;
      const hy = 305 + 29 * hit - pulse * 12 - 5 * i;
      sprite(c, 'hand', hx, hy, 66, 0.24 * sin(phase + 1), i === 2);
      if (hit > 0.72) sparkle(c, hx + (i === 2 ? -15 : 15), hy + 30, 6 * hit);
    }
    if (level >= 4) {
      for (let j = 0; j < 4; j++) {
        const q = t * 4 + j;
        const dx = 446 + 65 * (j % 2) + 3 * sin(q);
        const dy = 330 + 58 * floor(j / 2) + 5 * sin(q * 1.5);
        sprite(c, 'astra', dx, dy, 47);
        sprite(c, 'keyboard', dx, dy + 25, 50, 0, false, 17);
        sprite(c, 'hand', dx + 10, dy + 17 + sin(q * 6) * 3, 15);
      }
    }
  }

  function tokenMountains(c, t, level, pulse) {
    // Each hill starts at its own elevation. Front coins cover lower machine seams.
    const rise = min(1, Math.log2(level + 1) / 4.7);
    for (const [x, width, baseline, boost] of [[25, 225, 503, 212], [907, 238, 518, 213], [408, 115, 505, 33]]) {
      const top = baseline - boost * rise - 7 * pulse;
      for (let y = baseline; y > top - 50; y -= 82) {
        sprite(c, 'hill', x + sin(y) * 6, y - width * 0.35, width);
      }
      sprite(c, 'hill', x, top - width * 0.39, width);
      sparkle(c, x + 16, top - width * 0.69, 4 + sin(4 * t + x) * 4);
    }
    for (let i = 0; i < 9 + min(level * 2, 19); i++) {
      const side = i % 2;
      const q = (t * (0.52 + (i % 4) * 0.04) + i * 0.383) % 1;
      const x = (side ? 902 : 52) + cos(i * 7) * 42 + 8 * sin(q * tau);
      const y = 240 + q * q * 236;
      const scale = 1.7 * Math.abs(cos(q * 10 + i));
      sprite(c, 'token', x, y, 7 + scale * 11, q * 3, false, 25);
    }
  }

  function burst(c, age, level) {
    if (age < 0 || age > 1.45 || !level) return;
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4 + level;
      const x = 461 + cos(a) * age * (220 + i * 11);
      const y = 413 - (540 + 116 * sin(i * 0.8)) * age + 500 * age * age;
      sprite(c, 'token', x, y, 6 + 24 * Math.abs(sin(age * 10 + a)), a + age * 4, false, 30);
    }
  }

  function draw(ctx, t, clicks = 0) {
    const level = Math.max(0, Math.floor(clicks));
    if (previous < 0 || t < previousTime || level < previous) {
      startTime = t;
      clicksAtStart = level;
      changedAt = -10;
      typingPhase = 0;
    } else if (level !== previous) {
      changedAt = t;
    }
    typingPhase += min(0.08, max(0, t - previousTime)) * (10 + min(12, level * 1.6));
    previous = level;
    previousTime = t;
    const age = t - changedAt;
    const pulse = age < 0.48 ? sin(age / 0.48 * Math.PI) : 0;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, 960, 540);
    if (room.naturalWidth) ctx.drawImage(room, 0, 0, 960, 540);
    for (let i = 0; i < 3; i++) {
      const n = (i * 3 + floor(t * 8)) % 7;
      ctx.fillStyle = ['#8ef4e3', '#ffbb76', '#a194fc'][i];
      ctx.fillRect(722, 182 + i * 9, 8 + n * 5, 3);
    }
    if (cast.naturalWidth) {
      director(ctx, t, pulse);
      coder(ctx, t, level, pulse);
      tokenMountains(ctx, t, level, pulse);
      burst(ctx, age, level);
    }
    nameplate(ctx, 238, '小老虎', 116, yellow);
    nameplate(ctx, 653, 'Astra 6.3', 150, mint);
    const index = level < script.length ? level : 1 + (level - 1) % (script.length - 1);
    speech(ctx, script[index][0], 55, 63, 401, cream, 206);
    speech(ctx, script[index][1], 502, 63, 402, '#b3f6ea', 642);
    stepBox(ctx, 83, 476, 794, 53, '#251a42', 8);
    if (cast.naturalWidth) sprite(ctx, 'token', 118, 502, 34);
    const elapsed = Math.max(0, t - startTime);
    const baseTokens = 121219 + level * (level + 8) * 6463;
    const tokens = baseTokens + floor(elapsed * 613) + (level - clicksAtStart) * 199;
    label(ctx, tokens.toLocaleString('en-US') + ' Tokens', 313, 504, 25, yellow, 326);
    ctx.fillStyle = '#79557c';
    ctx.fillRect(505, 489, 3, 28);
    label(ctx, '点一下，再加个需求', 684, 504, 26, cream, 320);
    ctx.restore();
  }

  window.Studio = { draw };
})();
