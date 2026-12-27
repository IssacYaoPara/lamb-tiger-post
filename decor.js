// Far-plane effects. Nothing in this layer is solid or collectible.
(() => {
  'use strict';
  const {sin, cos, round, floor, PI} = Math;
  const normalMotion = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  function bg(chapter, stage = 0) {
    const variation = floor(stage / 2) % 3;
    if (variation) return 'land-' + chapter + '-' + variation;
    return chapter === 6 ? 'commute' : 'world' + chapter;
  }

  function block(ctx, x, y, w, h) {
    ctx.fillRect(round(x), round(y), w, h);
  }

  function breeze(ctx, t, garden) {
    for (let j = 0; j < 14; j++) {
      const drift = t * (10 + j % 4) + 8 * sin(t * .76 + j);
      const x = (109 * j + drift + 100) % 1450 - 5;
      const y = (j * 83 + t * (8 + j % 7)) % 735 - 8;
      const flip = sin(t * 1.8 + j * 7.4);
      ctx.fillStyle = garden ? '#fff6aa44' : '#ffd7e760';
      block(ctx, x, y, 3 + round(4 * Math.abs(flip)), 3);
      block(ctx, x + 2, y + (flip > 0 ? -2 : 2), 3, 2);
    }
  }

  function glidingBirds(ctx, t) {
    ctx.fillStyle = '#fff4e560';
    const x = (t * 20) % 1640 - 100;
    for (let k = 0; k < 3; k++) {
      const px = x - k * 27;
      const py = 114 + sin(.55 * t) * 10 + (k === 1 ? -12 : k * 7);
      const lift = sin(t * 3.3 + k * 1.4) * 3;
      block(ctx, px, py, 5, 2);
      for (const d of [-1, 1]) {
        block(ctx, px + d * 4, py - 1 - lift * .45, 5, 2);
        block(ctx, px + d * 8, py - 2 - lift, 4, 2);
      }
    }
  }

  function water(ctx, t, top) {
    ctx.fillStyle = '#cff5ff43';
    for (let j = 0; j < 13; j++) {
      const k = sin(t * .82 + j * 5.7);
      if (k < .1) continue;
      const x = 90 + j * 101 + sin(t + j * 9) * 9;
      const y = top + (j * 37) % 85;
      block(ctx, x, y, round(k * 13), 2);
      block(ctx, x - 3, y + 3, round(k * 6), 1);
    }
  }

  function fireflies(ctx, t) {
    for (let j = 0; j < 17; j++) {
      const glow = .5 + .5 * sin(t * 1.34 + j * 1.37);
      const x = 32 + (j * 283) % 1370 + 11 * sin(.6 * t + j);
      const y = 120 + (j * 113) % 505 + 10 * cos(.74 * t + j * 3);
      ctx.fillStyle = 'rgba(148,255,206,' + glow * .11 + ')';
      block(ctx, x - 3, y - 3, 9, 9);
      ctx.fillStyle = 'rgba(255,253,193,' + glow * .5 + ')';
      block(ctx, x, y, 3, 3);
    }
  }

  function snow(ctx, t, city) {
    for (let j = 0; j < (city ? 22 : 34); j++) {
      const r = 2 + j % 3;
      const drift = t * (city ? 4 : 14) + sin(.9 * t + j) * 7;
      const x = (221 * j + drift + 43) % 1454 - 7;
      const y = (49 * j + t * (13 + j % 13)) % 728 - 4;
      ctx.fillStyle = city ? '#ffede848' : '#ecf6ff4a';
      block(ctx, x, y, r, r);
    }
  }

  function windows(ctx, t, variation) {
    // Fixed coordinates belong to the small openings in the skyline itself.
    const row = [
      [[118, 337], [249, 254], [334, 321], [1254, 408], [1331, 326]],
      [[132, 414], [356, 444], [451, 478], [771, 505], [1080, 493]],
      [[1123, 440], [1228, 414], [1310, 328], [1378, 340], [1073, 411]],
    ][variation];
    for (let i = 0; i < row.length; i++) {
      const [x, y] = row[i];
      const k = Math.max(0, sin(t * .5 + i * 9.3));
      ctx.fillStyle = 'rgba(255,192,128,' + (.22 * k) + ')';
      block(ctx, x, y, 5, 5);
    }
  }

  function draw(ctx, cfg, state, seconds) {
    const chapter = cfg.chapter ?? 0;
    const stage = cfg.stage ?? 0;
    const t = normalMotion ? seconds + stage * 11.3 : 0;
    ctx.save();
    if (chapter === 0) breeze(ctx, t, false);
    if (chapter === 1) {
      glidingBirds(ctx, t);
      water(ctx, t, 484);
    }
    if (chapter === 2) breeze(ctx, t, true);
    if (chapter === 3) {
      fireflies(ctx, t);
      water(ctx, t, 475);
    }
    if (chapter === 4 || chapter === 5) snow(ctx, t, chapter === 5);
    if (chapter === 6) windows(ctx, t, floor(stage / 2) % 3);
    ctx.restore();
  }
  window.Decor = { bg, draw };
})();
