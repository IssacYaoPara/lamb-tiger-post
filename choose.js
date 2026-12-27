// A transient draft picker. Only the caller decides when an outfit is saved.
(() => {
  'use strict';
  const launch = {local:'同屏出发', create:'创建双人房间', join:'一起出发'};
  const teams = ['金队', '粉队'];
  const moves = ['冲刺', '飘浮'];
  const colors = ['#ffd075', '#ff9dbf'];
  let session = null;

  function stop() {
    if (!session) return;
    const {root, handler, input, animation} = session;
    session = null;
    cancelAnimationFrame(animation);
    root.removeEventListener('click', handler);
    if (input) {
      input.oninput = null;
      input.onkeydown = null;
      input.onpaste = null;
    }
  }

  function code(value) {
    return String(value || '').normalize('NFKC').replace(/[^0-9]/g, '').slice(0, 7);
  }

  function open({container, mode, draft, close, guide, closet, go}) {
    stop();
    const w = window.Wardrobe;
    const list = w.list();
    const local = mode === 'local';
    const join = mode === 'join';
    const buttons = list.map((name, i) =>
      '<button type="button" data-choose="hero" data-index="' + i + '" aria-label="' + name + '">' +
      '<canvas aria-hidden="true" width="144" height="144"></canvas><span>' + name + '</span></button>'
    ).join('');
    const selector = join
      ? '<label class="pickCode"><span>房间码</span><input id="codeInput" autocomplete="off" autocapitalize="off" ' +
        'inputmode="numeric" pattern="[0-9]{7}" maxlength="7" enterkeyhint="go" spellcheck="false" placeholder="7 位数字"></label>'
      : '<div class="pickTeams" role="group" aria-label="选择队伍">' +
        teams.map((team, i) => '<button type="button" data-choose="team" data-index="' + i + '">' +
          '<i></i>' + team + ' · ' + moves[i] + '</button>').join('') + '</div>';
    const sceneLabels = local ? teams.map((team, i) =>
      '<button type="button" class="pickSpot" data-choose="spot" data-index="' + i + '" tabindex="-1">' +
      '<span></span></button>').join('') : '';
    container.innerHTML =
      '<div class="pickRoot" data-mode="' + mode + '" style="--roster:' + list.length + '">' +
        '<header class="pickHeader">' +
          '<h2><i class="mailicon" aria-hidden="true"></i>' + (join ? '加入房间' : '选搭档') + '</h2>' +
          '<button type="button" data-choose="guide"><i class="book" aria-hidden="true"></i>星光百科</button>' +
          '<button type="button" data-choose="close" aria-label="关闭">×</button>' +
        '</header>' +
        '<div class="pickBody">' +
          '<section class="pickProfile">' +
            '<div class="pickStage"><canvas width="660" height="360" aria-hidden="true"></canvas>' + sceneLabels + '</div>' +
            '<div class="pickInfo">' + selector +
              '<div class="pickTalent" aria-live="polite" aria-atomic="true">' +
                '<div class="pickTitle"><strong></strong><b></b><small></small></div>' +
                '<div class="pickDescription"></div>' +
              '</div>' +
            '</div>' +
          '</section>' +
          '<div class="pickRoster" role="group" aria-label="选择角色">' + buttons + '</div>' +
        '</div>' +
        '<div class="msg" role="status" aria-live="polite"></div>' +
        '<footer class="pickFooter">' +
          '<button type="button" data-choose="closet"><i class="toolIcon closetIcon" aria-hidden="true"></i>去衣橱</button>' +
          '<button type="button" class="pixel primary" data-choose="go">' + launch[mode] + '</button>' +
        '</footer>' +
      '</div>';
    const root = container.querySelector('.pickRoot');
    const input = root.querySelector('#codeInput');
    const canvas = root.querySelector('.pickStage canvas');
    const ctx = canvas.getContext('2d');
    const tiles = [...root.querySelectorAll('[data-choose="hero"]')];
    const selectors = [...root.querySelectorAll('[data-choose="team"],[data-choose="spot"]')];
    const detail = root.querySelector('.pickTalent');
    const submit = root.querySelector('[data-choose="go"]');
    const reduced = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const current = {root, input, handler: onClick, animation: 0};
    session = current;
    let leapAt = -Infinity;
    let drawn = -Infinity;

    function refresh() {
      if (session !== current) return;
      const slot = draft.slot;
      const selected = draft.looks[slot].hero;
      root.style.setProperty('--team', join ? '#92f4df' : colors[slot]);
      for (const button of selectors) {
        const i = Number(button.dataset.index);
        button.setAttribute('aria-pressed', String(i === slot));
        if (button.dataset.choose === 'spot') {
          const name = list[draft.looks[i].hero];
          button.querySelector('span').textContent = name;
          button.setAttribute('aria-label', '切换到' + teams[i] + '的' + name);
        }
      }
      for (const [i, tile] of tiles.entries()) {
        tile.setAttribute('aria-pressed', String(i === selected));
        w.thumb(tile.querySelector('canvas'), {...draft.looks[slot], hero:i}, 'hero', .93);
      }
      const talent = window.Talents.info(selected);
      detail.style.setProperty('--talent', talent.color || '#95ead6');
      detail.querySelector('strong').textContent = list[selected];
      detail.querySelector('b').textContent = talent.name;
      const cooldown = detail.querySelector('small');
      cooldown.hidden = !(talent.cooldown > 0);
      cooldown.textContent = talent.cooldown > 0 ? '冷却 ' + talent.cooldown + ' 秒' : '';
      detail.querySelector('.pickDescription').textContent = talent.tip;
      drawn = -Infinity;
    }

    function animate(stamp) {
      if (session !== current || !root.isConnected) return;
      current.animation = requestAnimationFrame(animate);
      if (document.hidden || stamp - drawn < (reduced ? 300 : 1000 / 30)) return;
      drawn = stamp;
      const width = Math.max(2, 2 * canvas.clientWidth);
      const height = Math.max(2, 2 * canvas.clientHeight);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width; canvas.height = height;
      }
      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = false;
      const t = reduced ? 0 : stamp / 1000;
      for (let n = 0; n < 15; n++) {
        const x = Math.round((n * 173 + 23) % width);
        const y = Math.round((n * 39 + 14) % (height * .6));
        const r = 1 + Math.round(2 * (1 + Math.sin(t * 2.5 + n * 4)));
        ctx.fillStyle = n % 3 ? '#fff5ceae' : '#ffe486ef';
        ctx.fillRect(x-r, y-1, r*2+2, 2);ctx.fillRect(x, y-r, 2, r*2);
      }
      const foot = height * (local ? .80 : .895);
      const size = Math.min(height * (local ? .56 : .65), width * (local ? .333 : .65));
      for (const r of local ? [0, 1] : [draft.slot]) {
        const x = local ? width * (r ? .74 : .26) : width / 2;
        const active = draft.slot === r;
        const delta = (stamp - leapAt) / 470;
        const jump = !reduced && active && delta >= 0 && delta < 1 ? 4 * delta * (1-delta) : 0;
        const y = foot - size * jump * .137;
        const look = draft.looks[r];
        ctx.fillStyle = '#130e36ae';
        ctx.beginPath();ctx.ellipse(x,foot,size*.40,size*.076,0,0,Math.PI*2);ctx.fill();
        if (local && active) {
          ctx.strokeStyle = colors[r];ctx.lineWidth = Math.max(2, size * .021);ctx.stroke();
        }
        w.draw(ctx,r,0,x,y,size,local && r ? -1 : 1,
          {look,t,air:jump>0,run:false,vy:(delta-.5)*580,demo:true});
      }
    }

    function onClick(event) {
      const button = event.target.closest('button[data-choose]');
      if (!button || button.disabled || session !== current) return;
      const i = Number(button.dataset.index);
      switch (button.dataset.choose) {
        case 'team':
        case 'spot':
          draft.slot = i;
          break;
        case 'hero':
          draft.looks[draft.slot] = {...draft.looks[draft.slot], hero:i};
          break;
        case 'closet': return closet();
        case 'guide': return guide();
        case 'close': return close();
        case 'go':
          if (input) draft.code = input.value = code(input.value);
          return go();
        default: return;
      }
      leapAt = performance.now();
      refresh();
    }

    if (input) {
      draft.code = input.value = code(draft.code);
      input.oninput = () => { draft.code = input.value = code(input.value); };
      input.onpaste = event => {
        const digits = code(event.clipboardData?.getData('text'));
        if (digits.length !== 7) return;
        event.preventDefault();
        draft.code = input.value = digits;
      };
      input.onkeydown = event => {
        if (event.key !== 'Enter' || event.isComposing) return;
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) submit.click();
      };
    }
    root.addEventListener('click', onClick);
    refresh();
    w.whenReady(refresh);
    current.animation = requestAnimationFrame(animate);
    if (!window.matchMedia?.('(pointer: coarse)').matches) {
      (input || tiles[draft.looks[draft.slot].hero])?.focus({preventScroll:true});
    }
  }
  window.Choose = {open, stop};
})();
