// Optional static deployment. The host sequences actions over a reliable
// WebRTC data channel. The signaling service never receives the game log.
(() => {
  'use strict';
  const namespace = 'lt-mail-v3-';
  const storageKey = 'lamb-tiger.direct.v3';
  const codeOK = code => typeof code === 'string' && /^[1-9]\d{6}$/.test(code);
  const keyOK = value => typeof value === 'string' && /^[0-9a-f]{32}$/.test(value);
  const randomKey = () => Array.from(window.crypto.getRandomValues(new Uint8Array(16)),
    n => n.toString(16).padStart(2, '0')).join('');
  const newCode = () => String(1000000 + window.crypto.getRandomValues(new Uint32Array(1))[0] % 9000000);
  const maxEvents = 120000;
  const blockSize = 128;
  const eventKinds = ['control', 'tick', 'next', 'reset', 'ping', 'move', 'intent', 'look'];
  const transient = a => ['control', 'intent', 'tick', 'move'].includes(a.kind);
  const frameId = revision => revision.toString(16).padStart(32, '0');
  const logKey = (code, block) => storageKey + ':' + code + ':' + block;
  let active = null;

  // The reliable ordered channel sends transient input once. Its ID follows
  // from the revision. Only durable actions need a separate retry key.
  // Each storage block begins with an absolute clock; the rest use deltas.
  function pack(event, previous) {
    const id = transient(event) ? '' : btoa(String.fromCharCode(...event.id.match(/../g).map(s => parseInt(s, 16)))).slice(0, 22);
    const elapsed = event.at - (previous?.at || 0);
    return [id, elapsed.toString(36), event.role, eventKinds.indexOf(event.kind),
      event.level.toString(36), event.dx, event.dy].join(',');
  }

  function unpack(line, revision, previous) {
    const [shortId, time, role, kind, level, dx, dy] = line.split(',');
    const id = shortId ? Array.from(atob(shortId + '=='), c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('') : frameId(revision);
    const at = (previous?.at || 0) + parseInt(time, 36);
    return { revision, at, id, level: parseInt(level, 36), kind: eventKinds[kind],
      dx: Number(dx), dy: Number(dy), role: Number(role) };
  }

  function save(r) {
    try {
      const old = JSON.parse(window.sessionStorage.getItem(storageKey) || 'null');
      if (old?.host && (!r || old.code !== r.code || !r.host)) {
        for (let i = 0; i < Math.min(old.blocks, Math.ceil(maxEvents / blockSize)); i++) {
          window.sessionStorage.removeItem(logKey(old.code, i));
        }
      }
      if (!r) return window.sessionStorage.removeItem(storageKey);
      const { code, host, role, key, pending } = r;
      const blocks = host ? Math.ceil(r.log.length / blockSize) : 0;
      // Rewrite only the tail of long games, keeping mobile input responsive.
      if (blocks) {
        window.sessionStorage.setItem(logKey(code, blocks - 1), r.tail.join('\n'));
      }
      window.sessionStorage.setItem(storageKey, JSON.stringify({ code, host, role, key, pending, blocks }));
    } catch {
      // A blocked storage API only affects resuming after a page reload.
    }
  }

  function saved() {
    try {
      const r = JSON.parse(window.sessionStorage.getItem(storageKey));
      if (!codeOK(r?.code) || ![0, 1].includes(r.role) || typeof r.host !== 'boolean') return null;
      if (!keyOK(r.key) && !(r.host && !r.key)) return null;
      if (!Array.isArray(r.pending) || r.pending.length > 35 || !r.pending.every(validAction)) return null;
      if (!Number.isInteger(r.blocks) || r.blocks < 0 || r.blocks > Math.ceil(maxEvents / blockSize)) return null;
      r.log = [];
      for (let i = 0; i < r.blocks; i++) {
        const block = window.sessionStorage.getItem(logKey(r.code, i));
        if (!block) return null;
        const events = [];
        for (const row of block.split('\n')) {
          if (events.length >= blockSize) return null;
          events.push(unpack(row, i * blockSize + events.length + 1, events.at(-1)));
        }
        if (i < r.blocks - 1 && events.length !== blockSize) return null;
        r.log.push(...events);
      }
      if (r.log.length <= maxEvents && r.log.every((e, i) => validAction(e) && [0, 1].includes(e.role) &&
          e.revision === i + 1 && Number.isSafeInteger(e.at) && e.at >= (r.log[i - 1]?.at || 0))) return r;
    } catch {}
    return null;
  }

  function issue(message, reason = 'retry') {
    return Object.assign(new Error(message), { reason });
  }

  function snapshot(r) {
    return { code: r.code, role: r.role, both: r.host ? !!r.key : r.started, online: r.online && !r.catchingUp };
  }

  function notify(r, connection, error) {
    const status = { ...snapshot(r), connection };
    if (error) Object.assign(status, { reason: error.reason, error: error.message });
    const signature = JSON.stringify(status);
    if (signature === r.lastStatus) return;
    r.lastStatus = signature;
    r.callbacks.onStatus?.(status);
  }

  function validAction(a) {
    if (!a || !keyOK(a.id) || !Number.isInteger(a.level) || a.level < 0 || a.level > 999) return false;
    if (!Number.isInteger(a.dx) || !Number.isInteger(a.dy)) return false;
    if (a.kind === 'look') return a.dx >= 0 && a.dx <= 999999 && a.dy === 0;
    if (a.kind === 'intent') return Math.abs(a.dx) <= 1 && a.dy >= 0 && a.dy <= 3;
    if (a.kind === 'control') return Math.abs(a.dx) <= 1 && a.dy >= -1 && a.dy <= 3;
    return a.kind === 'move' ? Math.abs(a.dx) + Math.abs(a.dy) === 1 :
      ['next', 'reset', 'ping', 'tick'].includes(a.kind) && a.dx === 0 && a.dy === 0;
  }

  function emit(r) {
    if (!r.mounted || r !== active || r.replayTimer) return;
    const limit = Math.min(r.log.length, r.delivered + 192);
    while (r.delivered < limit && r === active) {
      const event = r.log[r.delivered++];
      r.callbacks.onEvent?.(event);
    }
    if (r.delivered < r.log.length && r === active) {
      r.replayTimer = setTimeout(() => { r.replayTimer = null; emit(r); }, 0);
    } else if (r.catchingUp && r === active) {
      r.catchingUp = false;
      notify(r, 'connected');
    }
  }

  function ready(r) {
    r.online = !!r.link;
    r.catchingUp = r.log.length - r.delivered > 192;
    r.lostAt = 0;
    if (r.started) {
      notify(r, 'connected');
      emit(r);
      return;
    }
    r.started = true;
    save(r);
    r.resolve(snapshot(r));
    setTimeout(() => {
      if (r !== active) return;
      r.mounted = true;
      notify(r, 'connected');
      emit(r);
    }, 0);
  }

  function shutdown(r, error, forget) {
    if (r !== active) return;
    active = null;
    clearInterval(r.timer);
    clearInterval(r.watchdog);
    clearTimeout(r.replayTimer);
    if (forget) save(null);
    r.online = false;
    if (!r.started) r.reject(error || issue('已取消连接。', 'cancelled'));
    else if (error) notify(r, 'gone', error);
    r.peer?.destroy();
  }

  function write(link, data) {
    if (!link?.open) return false;
    try {
      link.send(data);
      return true;
    } catch {
      link.close();
      return false;
    }
  }

  function append(r, input, role) {
    if (!validAction(input)) return false;
    const { level, kind, dx, dy } = input;
    if (r.log.length >= maxEvents) {
      shutdown(r, issue('本局已到操作上限，请重新开房。', 'gone'), true);
      return false;
    }
    const previous = r.log[r.log.length - 1]?.at || 0;
    const at = r.host ? Math.max(Date.now(), previous) : input.at;
    if (!Number.isSafeInteger(at) || at < previous) return false;
    const revision = r.log.length + 1;
    const id = transient(input) ? frameId(revision) : input.id;
    const event = { revision, at, id, level, kind, dx, dy, role };
    r.log.push(event);
    if (r.host) {
      if (r.tail.length === blockSize) r.tail = [];
      r.tail.push(pack(event, r.tail.length ? r.log[revision - 2] : null));
      if (role !== r.role && !transient(input)) r.guestActions.add(id);
      trackKeys(r, event);
      save(r);
      if (r.online) write(r.link, { type: 'event', event });
    } else if (r.pending[0]?.id === id && r.role === role) {
      r.pending.shift();
      save(r);
    }
    emit(r);
    return true;
  }

  function trackKeys(r, e) {
    if (e.kind === 'reset' || e.kind === 'next') {
      r.held = [{}, {}];
      r.sceneRevision = e.revision;
    }
    if (e.kind !== 'control' && e.kind !== 'intent') return;
    const keys = r.held[e.role];
    keys.at = e.at;
    keys.level = e.level;
    if (e.kind === 'intent') {
      if (!e.dx) keys.dx = 0;
      if (!(e.dy & 1)) keys.jump = false;
      if (!(e.dy & 2)) keys.special = false;
      return;
    }
    keys.dx = e.dx;
    if (e.dy === 1 || e.dy === -1) keys.jump = e.dy === 1;
    if (e.dy === 2 || e.dy === 3) keys.special = e.dy === 2;
  }

  function releaseKeys(r, before = Infinity) {
    // The authority records releases, so a sleeping mobile browser cannot
    // leave either character moving forever. The guest replays them on return.
    r.held.forEach((keys, role) => {
      if (!(keys.at <= before)) return;
      const release = dy => append(r, { id: randomKey(), kind: 'control', dx: 0, dy, level: keys.level }, role);
      if (keys.jump) release(-1);
      if (keys.special) release(3);
      if (keys.dx) release(0);
    });
  }

  function accept(r, link, msg) {
    if (msg?.type !== 'hello' || !keyOK(msg.key) ||
        !Number.isInteger(msg.since) || msg.since < 0 || msg.since > r.log.length) return link.close();
    if (r.key && r.key !== msg.key) {
      write(link, { type: 'full' });
      setTimeout(() => link.close(), 180);
      return;
    }
    const old = r.link;
    r.key = msg.key;
    r.online = false;
    r.link = link;
    r.seenAt = Date.now();
    old?.close();
    save(r);
    write(link, { type: 'welcome', role: 1 - r.role });
    // Keep at most ~128 KiB queued, and yield to UI input between bursts.
    // No live event can overtake the final history message on the channel.
    let sent = msg.since;
    function pump() {
      if (active !== r || r.link !== link || !link.open) return;
      for (let burst = 0; burst < 6 && sent < r.log.length; burst++) {
        if (link.dataChannel?.bufferedAmount > 131072 || link.bufferSize > 0) break;
        const items = r.log.slice(sent, sent + 40);
        if (!write(link, { type: 'history', items })) return;
        sent += items.length;
        r.seenAt = Date.now();
      }
      if (sent < r.log.length) return setTimeout(pump, 12);
      if (write(link, { type: 'ready', revision: sent })) ready(r);
    }
    pump();
  }

  function receive(r, link, msg) {
    if (r !== active || !msg || typeof msg !== 'object') return;
    if (r.link !== link) {
      if (r.host) accept(r, link, msg);
      return;
    }
    r.seenAt = Date.now();
    if (msg.type === 'alive') return;
    if (msg.type === 'bye') return shutdown(r, issue('对方已离开房间。', 'gone'), true);
    if (r.host) {
      if (msg.type !== 'action' || !validAction(msg.action)) return link.close();
      if (transient(msg.action) && msg.since < r.sceneRevision) return;
      // A guest cannot claim the host role or supply its own revision.
      if (!r.guestActions.has(msg.action.id)) append(r, msg.action, 1 - r.role);
      return;
    }
    if (msg.type === 'full') return shutdown(r, issue('房间已有两位玩家。', 'full'), false);
    if (msg.type === 'welcome' && [0, 1].includes(msg.role) && !r.online) {
      if (r.started && r.role !== msg.role) return link.close();
      r.role = msg.role;
      r.welcomed = true;
      return;
    }
    if (!r.welcomed) return link.close();
    if (msg.type === 'ready' && !r.online && msg.revision === r.log.length) {
      ready(r);
      for (const action of r.pending) write(link, { type: 'action', action });
      return;
    }
    if (msg.type !== (r.online ? 'event' : 'history')) return link.close();
    const batch = r.online ? [msg.event] : msg.items;
    if (!Array.isArray(batch) || batch.length > 40) return link.close();
    for (const e of batch) {
      if (!e || ![0, 1].includes(e.role) || e.revision !== r.log.length + 1 || !append(r, e, e.role)) {
        link.close();
        return;
      }
    }
  }

  function attach(r, link) {
    if (r !== active || !link || link.label !== namespace || link.serialization !== 'json') {
      link?.close();
      return;
    }
    let timeout = setTimeout(function checkProgress() {
      if (r.link !== link || Date.now() - r.seenAt > 11500) link.close();
      else if (!r.online) timeout = setTimeout(checkProgress, 3000);
    }, 11500);
    if (!r.host) {
      r.link = link;
      r.welcomed = false;
      link.on('open', () => write(link, { type: 'hello', key: r.key, since: r.log.length }));
    }
    link.on('data', msg => {
      if (link !== r.link && !r.host) return;
      receive(r, link, msg);
      if (r.online && r.link === link) clearTimeout(timeout);
    });
    function lost() {
      clearTimeout(timeout);
      if (r !== active || r.link !== link) return;
      r.link = null;
      r.online = false;
      r.lostAt ||= Date.now();
      if (r.host) releaseKeys(r);
      if (r.started) notify(r, 'reconnecting', issue('直连中断，正在等待重连。'));
    }
    link.on('close', lost);
    link.on('error', lost);
  }

  function dial(r) {
    if (r.host || r.link || !r.peer.open) return;
    attach(r, r.peer.connect(namespace + r.code, { label: namespace, reliable: true, serialization: 'json' }));
  }

  function tick(r) {
    if (r !== active) return;
    const now = Date.now();
    if ((!r.started && now - r.seenAt > 15000) || (r.lostAt && now - Math.max(r.lostAt, r.seenAt) > 45000)) {
      return shutdown(r, issue('两台设备暂时无法直连，请切换网络重试或选择同屏双人。'), false);
    }
    if (r.online) {
      if (now - r.seenAt > 18000) r.link.close();
      else write(r.link, { type: 'alive' });
    }
    if (r.peer.disconnected && !r.peer.destroyed) {
      try { r.peer.reconnect(); } catch { /* Next tick will retry. */ }
    } else {
      dial(r);
    }
  }

  function start(host, code, role, callbacks, old) {
    if (!window.Peer || !window.RTCPeerConnection) {
      return Promise.reject(issue('当前浏览器无法启动直连，请换用系统浏览器或选择同屏双人。'));
    }
    if (active) shutdown(active, null, false);
    return new Promise((resolve, reject) => {
      const r = {
        host, code, role, callbacks: callbacks || {}, resolve, reject,
        key: old?.key || (host ? null : randomKey()),
        log: old?.log || [], pending: old?.pending || [], delivered: 0,
        tail: host && old?.log.length ? old.log.slice(-((old.log.length - 1) % blockSize + 1))
          .map((e, i, block) => pack(e, block[i - 1])) : [],
        held: [{}, {}], guestActions: new Set(), sceneRevision: 0,
        createdAt: Date.now(), seenAt: Date.now(), started: false, online: false,
      };
      active = r;
      const id = host ? namespace + code : namespace + 'guest-' + randomKey();
      try {
        r.peer = new window.Peer(id, {
          secure: true, debug: 0,
          config: { iceServers: [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }] },
        });
      } catch {
        return shutdown(r, issue('无法启动直连，请换用系统浏览器。'), false);
      }
      r.peer.on('open', () => {
        if (r !== active) return;
        if (host && !r.started) {
          for (const e of r.log) {
            trackKeys(r, e);
            if (e.role !== r.role && !transient(e)) r.guestActions.add(e.id);
          }
          releaseKeys(r);
        }
        if (host) ready(r);
        else dial(r);
      });
      r.peer.on('connection', link => {
        if (host && r === active) attach(r, link);
        else link.close();
      });
      r.peer.on('call', call => call.close());
      r.peer.on('disconnected', () => {
        if (r === active && !r.online && r.started) {
          r.lostAt ||= Date.now();
          notify(r, 'reconnecting', issue('正在重新连接信令服务。'));
        }
      });
      r.peer.on('error', e => {
        if (r !== active) return;
        if (e.type === 'unavailable-id') {
          return shutdown(r, issue('房间码被占用，请稍后重试。'), false);
        }
        if (e.type === 'peer-unavailable' && !r.host) {
          if (!r.started) return shutdown(r, issue('找不到房间，请核对房间码并让房主保持在线。', 'gone'), false);
          r.link?.close();
        } else if (r.peer.destroyed || !r.started) {
          shutdown(r, issue('连接服务暂时不可用，请换个网络或选择同屏双人。'), false);
        }
      });
      r.timer = setInterval(() => tick(r), 2200);
      if (host) r.watchdog = setInterval(() => {
        if (r === active && r.online) releaseKeys(r, Date.now() - 650);
      }, 80);
    });
  }

  function send(input) {
    const r = active;
    if (!r?.started || !input || r.catchingUp) return false;
    const { kind, level, dx = 0, dy = 0 } = input;
    if (!r.online || (r.pending.length >= 32 && !transient(input))) return false;
    if (kind === 'intent' && (dx || dy) && window.document?.hidden) return false;
    const action = { kind, level, dx, dy, id: randomKey() };
    if (!validAction(action)) return false;
    if (r.host) return append(r, action, r.role);
    // Reconnect only retries durable actions. Replaying a stale press after
    // iOS resumes Safari would resume running with no finger on the screen.
    if (transient(action)) {
      if ((kind === 'tick' || (kind === 'intent' && (dx || dy))) && r.link?.dataChannel?.bufferedAmount > 8192) return false;
      return write(r.link, { type: 'action', action, since: r.log.length });
    }
    r.pending.push(action);
    save(r);
    if (r.online) write(r.link, { type: 'action', action });
    return true;
  }

  function resume(callbacks) {
    const old = saved();
    if (!old) return Promise.reject(issue('没有可恢复的直连房间。', 'gone'));
    return start(old.host, old.code, old.role, callbacks, old);
  }

  window.DirectNet = {
    create: (role, callbacks) => [0, 1].includes(role)
      ? start(true, newCode(), role, callbacks)
      : Promise.reject(issue('请先选择角色。', 'invalid')),
    join(code, callbacks) {
      const digits = String(code).trim();
      if (!codeOK(digits)) return Promise.reject(issue('请输入 7 位数字房间码。', 'invalid'));
      return saved()?.code === digits ? resume(callbacks) : start(false, digits, null, callbacks);
    },
    hasSession: () => !!saved(),
    resume, send,
    async close(leave = true) {
      const r = active;
      if (leave) save(null);
      if (!r) return;
      if (leave && r.started && write(r.link, { type: 'bye' })) {
        active = null;
        clearInterval(r.timer);
        clearInterval(r.watchdog);
        await new Promise(resolve => setTimeout(resolve, 140));
        r.peer.destroy();
      } else shutdown(r, null, false);
    },
  };
})();
