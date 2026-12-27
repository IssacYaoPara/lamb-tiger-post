// Optional static deployment. The host sequences actions over a reliable
// WebRTC data channel. The signaling service never receives the game log.
(() => {
  'use strict';
  const namespace = 'lt-mail-v4-';
  const storageKey = 'lamb-tiger.direct.v3';
  const storage = () => window.TripStorage || window.sessionStorage;
  const codeOK = code => typeof code === 'string' && /^[1-9]\d{6}$/.test(code);
  const keyOK = value => typeof value === 'string' && /^[0-9a-f]{32}$/.test(value);
  const randomKey = () => Array.from(window.crypto.getRandomValues(new Uint8Array(16)),
    n => n.toString(16).padStart(2, '0')).join('');
  const newCode = () => String(1000000 + window.crypto.getRandomValues(new Uint32Array(1))[0] % 9000000);
  const maxEvents = 120000;
  const blockSize = 128;
  const eventKinds = ['control', 'tick', 'next', 'reset', 'ping', 'move', 'intent', 'look', 'freeze', 'thaw'];
  const transient = a => ['control', 'intent', 'tick', 'move'].includes(a.kind);
  const frameId = revision => revision.toString(16).padStart(32, '0');
  const logKey = (code, block) => storageKey + ':' + code + ':' + block;
  let active = null;
  const silenceLimit = 5000;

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
      const store = storage();
      const old = JSON.parse(store.getItem(storageKey) || 'null');
      if (old && (!r || old.code !== r.code || old.host !== r.host)) {
        for (let i = 0; i < Math.min(old.blocks, Math.ceil(maxEvents / blockSize)); i++) {
          store.removeItem(logKey(old.code, i));
        }
      }
      if (!r) return store.removeItem(storageKey);
      const { code, host, role, key, pending } = r;
      const blocks = Math.ceil(r.log.length / blockSize);
      // Rewrite only the tail of long games, keeping mobile input responsive.
      if (blocks) {
        store.setItem(logKey(code, blocks - 1), r.tail.join('\n'));
      }
      store.setItem(storageKey, JSON.stringify({ code, host, role, key, pending, blocks }));
    } catch {
      // A blocked storage API only affects resuming after a page reload.
    }
  }

  function saved() {
    try {
      const store = storage();
      const r = JSON.parse(store.getItem(storageKey));
      if (!codeOK(r?.code) || ![0, 1].includes(r.role) || typeof r.host !== 'boolean') return null;
      if (!keyOK(r.key) && !(r.host && !r.key)) return null;
      if (!Array.isArray(r.pending) || r.pending.length > 35 || !r.pending.every(a => validAction(a))) return null;
      if (!Number.isInteger(r.blocks) || r.blocks < 0 || r.blocks > Math.ceil(maxEvents / blockSize)) return null;
      r.log = [];
      for (let i = 0; i < r.blocks; i++) {
        const block = store.getItem(logKey(r.code, i));
        if (!block) return null;
        const events = [];
        for (const row of block.split('\n')) {
          if (events.length >= blockSize) return null;
          events.push(unpack(row, i * blockSize + events.length + 1, events.at(-1)));
        }
        if (i < r.blocks - 1 && events.length !== blockSize) return null;
        r.log.push(...events);
      }
      if (r.log.length <= maxEvents && r.log.every((e, i) => validAction(e, true) && [0, 1].includes(e.role) &&
          e.revision === i + 1 && Number.isSafeInteger(e.at) && e.at >= (r.log[i - 1]?.at || 0))) return r;
    } catch {}
    return null;
  }

  function issue(message, reason = 'retry') {
    return Object.assign(new Error(message), { reason });
  }

  function snapshot(r) {
    const both = r.host ? !!r.key : r.started;
    const waiting = r.away ? 'self' : r.catchingUp ? 'sync' : r.network ? 'network' :
      !both || r.peerAway || !r.link ? 'peer' :
      !r.live || r.probe || r.frozen ? 'sync' : undefined;
    return { code: r.code, role: r.role, both, online: !waiting, waiting };
  }

  function notify(r, connection, error) {
    const status = { ...snapshot(r), connection };
    if (error) Object.assign(status, { reason: error.reason, error: error.message });
    const signature = JSON.stringify(status);
    if (signature === r.lastStatus) return;
    r.lastStatus = signature;
    r.callbacks.onStatus?.(status);
  }

  function validAction(a, internal = false) {
    if (!a || !keyOK(a.id) || !Number.isInteger(a.level) || a.level < 0 || a.level > 999) return false;
    if (!Number.isInteger(a.dx) || !Number.isInteger(a.dy)) return false;
    if (a.kind === 'freeze' || a.kind === 'thaw') return internal && a.level === 999 && !a.dx && !a.dy;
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
    } else if (r === active) {
      r.catchingUp = false;
      completeSync(r);
    }
  }

  function mount(r) {
    if (r.started) return;
    r.started = true;
    r.catchingUp = r.log.length > 0;
    save(r);
    r.resolve(snapshot(r));
    setTimeout(() => {
      if (r !== active) return;
      r.mounted = true;
      notify(r, r.network ? 'reconnecting' : 'connected');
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
    r.live = false;
    r.link = null;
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
    if (!validAction(input, true)) return false;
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
    if (r.tail.length === blockSize) r.tail = [];
    r.tail.push(pack(event, r.tail.length ? r.log[revision - 2] : null));
    if (kind === 'freeze' || kind === 'thaw') {
      r.frozen = kind === 'freeze';
      r.pending = r.pending.filter(a => a.kind === 'look');
    }
    if (r.host) {
      if (role !== r.role && !transient(input)) r.guestActions.add(id);
      trackKeys(r, event);
    } else if (r.pending[0]?.id === id && r.role === role) {
      r.pending.shift();
    }
    save(r);
    if (r.host && r.live) write(r.link, { type: 'event', event });
    emit(r);
    return true;
  }

  function trackKeys(r, e) {
    if (e.kind === 'reset' || e.kind === 'next' || e.kind === 'freeze' || e.kind === 'thaw') {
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

  function marker(r, kind, role) {
    if (!r.host || !r.key || r.frozen === (kind === 'freeze')) return;
    append(r, { id: randomKey(), kind, level: 999, dx: 0, dy: 0 }, role);
  }

  function refresh(r) {
    if (r !== active || !r.started || !r.mounted) return;
    if (r.host && r.live && !r.away && !r.peerAway && !r.probe && !r.catchingUp) {
      marker(r, 'thaw', r.role);
    }
    if (!r.host && snapshot(r).online && r.retryPending) {
      r.retryPending = false;
      for (const action of r.pending) write(r.link, { type: 'action', action, since: r.log.length });
    }
    notify(r, r.network ? 'reconnecting' : 'connected');
  }

  function completeSync(r) {
    if (r !== active) return;
    // The receiving game must have applied every earlier frame before the
    // host resumes. Keeping the barrier in the log also handles a full reload.
    if (!r.host && r.syncTarget === r.delivered && r.link?.open) {
      r.syncTarget = null;
      write(r.link, { type: 'caughtUp', revision: r.delivered, away: r.away });
    }
    if (r.host && r.syncedThrough === r.log.length && !r.live && r.link?.open &&
        !r.catchingUp && r.delivered === r.log.length) {
      r.syncedThrough = null;
      if (!write(r.link, { type: 'ready', revision: r.log.length, away: r.away })) return;
      r.live = true;
      r.attempts = 0;
    }
    refresh(r);
  }

  function sendHistory(r, link, since) {
    let sent = since;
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
      write(link, { type: 'syncEnd', revision: sent });
    }
    pump();
  }

  function accept(r, link, msg) {
    if (msg?.type !== 'hello' || !keyOK(msg.key) || !Number.isInteger(msg.since) ||
        msg.since < 0 || msg.since > r.log.length) return link.close();
    if (r.key && r.key !== msg.key) {
      write(link, { type: 'full' });
      setTimeout(() => link.close(), 180);
      return;
    }
    const old = r.link;
    r.live = false;
    if (r.key) marker(r,'freeze',1-r.role);
    r.key = msg.key;
    r.link = link;
    r.network = false;
    r.syncedThrough = null;
    r.peerAway = !!msg.away;
    r.probe = null;
    r.seenAt = Date.now();
    old?.close();
    save(r);
    if (r.away || r.peerAway) marker(r, 'freeze', r.away ? r.role : 1-r.role);
    if (!write(link, { type: 'welcome', role: 1 - r.role, away: r.away })) return;
    sendHistory(r, link, msg.since);
    refresh(r);
  }

  function receive(r, link, msg) {
    if (r !== active || !msg || typeof msg !== 'object') return;
    if (r.link !== link) {
      if (r.host) accept(r, link, msg);
      return;
    }
    r.seenAt = Date.now();
    if (msg.type === 'bye') return shutdown(r, issue('对方已离开房间。', 'gone'), true);
    if (msg.type === 'presence' && (r.host || r.welcomed)) {
      r.peerAway = !!msg.away;
      if (r.peerAway) marker(r, 'freeze', 1-r.role);
      if (msg.ack && msg.ack === r.probe) r.probe = null;
      if (typeof msg.probe === 'number') {
        write(link, { type: 'presence', away: r.away, ack: msg.probe });
      }
      refresh(r);
      return;
    }
    if (r.host) {
      if (msg.type === 'caughtUp' && !r.live && Number.isInteger(msg.revision) &&
          msg.revision >= 0 && msg.revision <= r.log.length) {
        r.peerAway = !!msg.away;
        if (msg.revision < r.log.length) return sendHistory(r, link, msg.revision);
        r.syncedThrough = msg.revision;
        completeSync(r);
        return;
      }
      if (msg.type !== 'action' || !validAction(msg.action)) return link.close();
      if (!snapshot(r).online || (msg.action.kind !== 'look' && (!Number.isInteger(msg.since) ||
          msg.since < r.sceneRevision || msg.since > r.log.length))) return;
      if (!r.guestActions.has(msg.action.id)) append(r, msg.action, 1 - r.role);
      return;
    }
    if (msg.type === 'full') return shutdown(r, issue('房间已有两位玩家。', 'full'), r.started);
    if (msg.type === 'welcome' && [0, 1].includes(msg.role) && !r.welcomed) {
      if (r.started && r.role !== msg.role) return link.close();
      r.role = msg.role;
      r.welcomed = true;
      r.peerAway = !!msg.away;
      r.network = false;
      return;
    }
    if (!r.welcomed) return link.close();
    if (msg.type === 'syncEnd' && !r.live && msg.revision === r.log.length) {
      r.syncTarget = msg.revision;
      if (!r.started && r.log.length) mount(r);
      completeSync(r);
      return;
    }
    if (msg.type === 'ready' && !r.live && msg.revision === r.log.length) {
      r.live = true;
      r.attempts = 0;
      r.peerAway = !!msg.away;
      r.retryPending = true;
      mount(r);
      refresh(r);
      return;
    }
    if (msg.type !== (r.live ? 'event' : 'history')) return link.close();
    const batch = r.live ? [msg.event] : msg.items;
    if (!Array.isArray(batch) || batch.length > 40) return link.close();
    for (const e of batch) {
      if (!e || ![0, 1].includes(e.role) || e.revision !== r.log.length + 1 || !append(r, e, e.role)) {
        link.close();
        return;
      }
    }
  }

  function later(r, network = false) {
    if (r !== active) return;
    r.network = network;
    const delay = Math.min(9000, 350 * 2 ** Math.min(5, r.attempts++));
    r.nextAttempt = Date.now() + delay;
    refresh(r);
  }

  function drop(r, link, network = false) {
    if (r !== active || link !== r.link) return;
    r.link = null;
    r.live = false;
    r.syncTarget = r.syncedThrough = r.probe = null;
    r.pending = r.pending.filter(a => a.kind === 'look');
    marker(r, 'freeze', 1-r.role);
    if (r.started) save(r);
    link?.close();
    later(r, network);
  }

  function attach(r, link) {
    if (r !== active || !link || link.label !== namespace || link.serialization !== 'json') {
      link?.close();
      return;
    }
    if (!r.host) {
      r.link = link;
      r.welcomed = false;
      r.network = false;
      r.seenAt = Date.now();
      link.on('open', () => {
        if (r === active && r.link === link) {
          write(link, { type: 'hello', key: r.key, since: r.log.length, away: r.away });
        }
      });
    }
    let authenticated = false;
    const timeout = setTimeout(() => { if (!authenticated) link.close(); }, 10500);
    link.on('data', msg => {
      if (r !== active || (r.link !== link && (authenticated || !r.host))) return;
      receive(r, link, msg);
      if (r.link === link) {
        authenticated = true;
        clearTimeout(timeout);
      }
    });
    const lost = () => {
      clearTimeout(timeout);
      if (r.link === link) drop(r, link);
    };
    link.on('close', lost);
    link.on('error', lost);
  }

  function dial(r) {
    if (r.host || r.link || !r.peer?.open || r.away) return;
    try {
      attach(r, r.peer.connect(namespace + r.code, { label: namespace, reliable: true, serialization: 'json' }));
    } catch { later(r, true); }
  }

  function restart(r) {
    const old = r.peer;
    r.peer = null;
    if (r.link) drop(r, r.link, true);
    old?.destroy();
    later(r, true);
  }

  function signal(r) {
    if (r !== active || r.peer || r.away) return;
    const id = r.host ? namespace + r.code : namespace + 'guest-' + randomKey();
    let peer;
    try {
      peer = new window.Peer(id, {
        secure: true, debug: 0,
        config: { iceServers: [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }] },
      });
    } catch {
      if (r.started) later(r, true);
      else shutdown(r, issue('无法启动直连，请换用系统浏览器。'), false);
      return;
    }
    r.peer = peer;
    r.signalingAt = Date.now();
    const valid = () => r === active && r.peer === peer;
    peer.on('open', () => {
      if (!valid()) return;
      r.signalingAt = null;
      r.network = false;
      if (r.host) mount(r);
      else dial(r);
      refresh(r);
    });
    peer.on('connection', link => {
      if (r.host && valid()) attach(r, link);
      else link.close();
    });
    peer.on('call', call => call.close());
    peer.on('disconnected', () => {
      if (!valid() || r.live) return;
      later(r, true);
    });
    peer.on('close', () => { if (valid()) restart(r); });
    peer.on('error', error => {
      if (!valid()) return;
      if (error.type === 'peer-unavailable' && !r.host) {
        if (!r.started) return shutdown(r, issue('找不到房间，请核对房间码并确认房主在线。', 'gone'), false);
        if (r.link) drop(r,r.link);
        else later(r);
        return;
      }
      if (error.type === 'unavailable-id' && !r.started && r.host && r.attempts < 3) {
        r.code = newCode();
        restart(r);
        return;
      }
      if (r.live && !peer.destroyed) return;
      if (r.started) restart(r);
      else shutdown(r, issue('连接服务暂时不可用，请重试。'), false);
    });
  }

  function probe(r) {
    if (!r.live || !r.link?.open) return;
    r.probe = ++r.nonce;
    r.probeAt = Date.now();
    write(r.link, { type:'presence', away: r.away, probe: r.probe });
  }

  function tick(r) {
    if (r !== active || r.away) return;
    const now = Date.now();
    if (!r.started && now - r.createdAt > 16000) {
      return shutdown(r, issue('暂时无法直连，请切换网络后重试。'), false);
    }
    if (r.link) {
      if (r.live && (now - r.seenAt > silenceLimit || (r.probe && now - r.probeAt > silenceLimit))) {
        drop(r, r.link);
      } else if (!r.live && now - r.seenAt > 12000) {
        drop(r, r.link,true);
      } else if (r.live && now - r.heartbeatAt >= 1250) {
        r.heartbeatAt = now;
        write(r.link, { type:'presence', away: false });
      }
      return;
    }
    if (now < r.nextAttempt) return;
    if (!r.peer) signal(r);
    else if (r.peer.disconnected || r.peer.destroyed || (r.signalingAt && now - r.signalingAt > 12000)) restart(r);
    else dial(r);
  }

  function retry() {
    const r = active;
    if (!r || r.away) return false;
    if (r.live && r.link?.open && Date.now() - r.seenAt <= silenceLimit) {
      if (!snapshot(r).online) probe(r);
      return true;
    }
    if (r.peer?.disconnected || r.peer?.destroyed) restart(r);
    else if (r.link && Date.now() - r.seenAt > silenceLimit) drop(r, r.link);
    r.nextAttempt = 0;
    tick(r);
    refresh(r);
    return true;
  }

  function setAway(away) {
    const r = active;
    if (!r) return;
    const changed = r.away !== !!away;
    r.away = !!away;
    if (r.away) {
      if (!changed) return;
      r.pending = r.pending.filter(a => a.kind === 'look');
      marker(r, 'freeze', r.role);
      if (r.link?.open) write(r.link, { type:'presence', away: true });
      save(r);
      refresh(r);
    } else if (changed) {
      if (r.live && r.link?.open && Date.now() - r.seenAt <= silenceLimit) probe(r);
      else retry();
      refresh(r);
    } else if (!snapshot(r).online) retry();
  }

  function start(host, code, role, callbacks, old) {
    if (!window.Peer || !window.RTCPeerConnection) {
      return Promise.reject(issue('当前浏览器无法启动直连，请换用系统浏览器或选择同屏双人。'));
    }
    if (active) shutdown(active, null, false);
    return new Promise((resolve, reject) => {
      const log = old?.log || [];
      const r = {
        host, code, role, callbacks: callbacks || {}, resolve, reject,
        key: old?.key || (host ? null : randomKey()), pending: old?.pending?.filter(a => a.kind === 'look') || [],
        log, delivered: 0, tail: log.length ? log.slice(-((log.length-1)%blockSize+1))
          .map((e,i,block)=>pack(e,block[i-1])) : [],
        held: [{}, {}], guestActions: new Set(), sceneRevision: 0,
        createdAt: Date.now(), seenAt: Date.now(), nextAttempt: 0, heartbeatAt: 0, attempts: 0,
        started: false, live: false, network: false, away: !!window.document?.hidden,
      };
      active = r;
      if (host) {
        for (const e of log) {
          trackKeys(r,e);
          if (e.role !== role && !transient(e)) r.guestActions.add(e.id);
        }
      }
      r.frozen = log[log.length-1]?.kind === 'freeze';
      r.nonce = 0;
      if (old) {
        mount(r);
        marker(r, 'freeze', role);
      }
      r.timer = setInterval(() => tick(r), 500);
      if (host) r.watchdog = setInterval(() => {
        if (r === active && snapshot(r).online) releaseKeys(r, Date.now()-650);
      }, 80);
      signal(r);
    });
  }

  function send(input) {
    const r = active;
    if (!r?.started || !input || !snapshot(r).online) return false;
    const { kind, level, dx = 0, dy = 0 } = input;
    if (r.pending.length >= 32 && !transient(input)) return false;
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
    write(r.link, { type: 'action', action, since: r.log.length });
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
    resume, send, setAway, retry,
    async close(leave = true) {
      const r = active;
      if (leave) save(null);
      if (!r) return;
      if (!leave && r.started) setAway(true);
      if (leave && r.started && write(r.link, { type: 'bye' })) {
        active = null;
        clearInterval(r.timer);
        clearInterval(r.watchdog);
        clearTimeout(r.replayTimer);
        await new Promise(resolve => setTimeout(resolve, 140));
        r.peer?.destroy();
      } else shutdown(r, null, false);
    },
  };
})();
