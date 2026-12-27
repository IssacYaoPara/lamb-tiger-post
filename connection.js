(() => {
  'use strict';

  const endpoint = window.GAME_API || '/api/room';
  const storageKey = 'lamb-tiger.room.v3:' + endpoint;
  const transient = a => ['control', 'intent', 'tick', 'move'].includes(a.kind);
  const sample = a => a.kind === 'tick' || a.kind === 'intent';
  const neutral = a => (a.kind === 'intent' || a.kind === 'control') && !a.dx && !a.dy;
  const validKey = value => typeof value === 'string' && /^[0-9a-f]{32}$/.test(value);
  const validCode = code => typeof code === 'string' && /^[1-9][0-9]{6}$/.test(code);
  let current = null;
  let fallback = null;

  function randomId() {
    const bytes = window.crypto.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');
  }

  function savedRoom() {
    let room = fallback;
    try {
      room = JSON.parse(window.sessionStorage.getItem(storageKey)) || fallback;
    } catch {
      // Some in-app browsers make sessionStorage unavailable.
    }
    return validCode(room?.code) && validKey(room?.token) ? room : null;
  }

  function remember(room) {
    // Never re-send a previously held direction when iOS reopens the tab.
    fallback = room ? { code: room.code, token: room.token, queue: room.queue.filter(a => !transient(a)) } : null;
    try {
      if (room) window.sessionStorage.setItem(storageKey, JSON.stringify(fallback));
      else window.sessionStorage.removeItem(storageKey);
    } catch {
      // The current page can continue playing with the in-memory session.
    }
  }

  function problem(message, reason = 'retry') {
    return Object.assign(new Error(message), { reason });
  }

  async function request(body, controller, leaving = false) {
    const timeout = setTimeout(() => controller.abort(), leaving ? 2500 : body.action && transient(body.action) ? 1800 : 8500);
    try {
      const response = await fetch(endpoint, {
        method: 'POST', signal: controller.signal, keepalive: leaving || !!(body.action && neutral(body.action)),
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, protocol: 3 }),
        cache: 'no-store',
      });
      const data = await response.json();
      if (!response.ok || data.error) {
        throw problem(data.error || '房间连接失败，请稍后再试。', data.reason);
      }
      return data;
    } catch (error) {
      if (error.reason) throw error;
      throw problem('连不上游戏房间，请检查网络后重试。');
    } finally {
      clearTimeout(timeout);
    }
  }

  function stop(room) {
    if (!room) return;
    clearTimeout(room.timer);
    room.controller?.abort();
    if (current === room) current = null;
  }

  async function close(leave = true) {
    const previous = current?.token ? current : savedRoom();
    stop(current);
    if (!leave) return;
    remember(null);
    if (previous) {
      // Local shutdown is immediate even when the device is offline.
      await request({ op: 'leave', code: previous.code, token: previous.token }, new AbortController(), true)
        .catch(() => {});
    }
  }

  function snapshot(room) {
    const { code, role, both, online } = room;
    return { code, role, both, online };
  }

  function notify(room, connection, error) {
    const status = { ...snapshot(room), connection };
    if (error) Object.assign(status, { reason: error.reason, error: error.message });
    const signature = JSON.stringify(status);
    if (signature !== room.lastStatus) {
      room.lastStatus = signature;
      room.callbacks.onStatus?.(status);
    }
  }

  function checkBatch(room, data) {
    // An incomplete batch must not advance the cursor or acknowledge a move.
    if (data.code !== room.code || data.role !== room.role || !Array.isArray(data.events) ||
        data.revision !== room.revision + data.events.length ||
        !data.events.every((event, i) => event.revision === room.revision + i + 1 &&
          Number.isSafeInteger(event.at) && event.at >= (i ? data.events[i - 1].at : room.lastAt))) {
      throw problem('正在重新同步房间进度。');
    }
  }

  function deliver(room, data) {
    room.both = data.both;
    room.more = !!data.more;
    room.online = data.online && !room.more;
    room.failures = 0;
    notify(room, 'connected');
    for (const event of data.events) {
      if (room !== current) return;
      if (event.kind !== 'tick') room.activeAt = Date.now();
      if (event.kind === 'reset' || event.kind === 'next') {
        room.queue = room.queue.filter(a => !transient(a));
      }
      room.callbacks.onEvent?.(event);
      room.revision = event.revision;
      room.lastAt = event.at;
      if (event.role === room.role && room.queue[0]?.id === event.id) {
        room.queue.shift();
        if (!transient(event)) remember(room);
      }
    }
  }

  function delay(room) {
    if (room.failures) return Math.min(5500, 350 * 2 ** Math.min(4, room.failures - 1));
    if (room.more || room.queue.length) return 0;
    if (document.hidden) return 3500;
    if (!room.both) return 560;
    if (Date.now() - room.activeAt < 8500) return 62;
    return room.online ? 185 : 950;
  }

  function schedule(room, wait) {
    if (room !== current || room.pending) return;
    clearTimeout(room.timer);
    room.timer = setTimeout(() => poll(room), wait);
  }

  async function poll(room) {
    if (room !== current || room.pending) return;
    room.pending = true;
    room.controller = new AbortController();
    // A reconnect may happen many seconds later. Keep durable actions such
    // as a costume change, but never revive a stale walk or delayed jump.
    const now = Date.now();
    room.queue = room.queue.filter(a => !transient(a) || now - a.queuedAt <= 500);
    const first = room.more ? undefined : room.queue[0];
    room.preemptible = !room.more && (!first || sample(first));
    room.interrupted = false;
    try {
      // Only one request per player may be in flight. After network failure we
      // resend the same action ID, so the server can return its original echo.
      const data = await request({
        op: 'sync', code: room.code, token: room.token, since: room.revision,
        action: first,
      }, room.controller);
      if (room !== current || room.interrupted) return;
      checkBatch(room, data);
      deliver(room, data);
    } catch (error) {
      if (room !== current || room.interrupted) return;
      if (error.reason === 'gone' || error.reason === 'invalid') {
        stop(room);
        remember(null);
        notify(room, 'gone', error);
        return;
      }
      room.failures++;
      notify(room, 'reconnecting', error);
    } finally {
      room.preemptible = false;
      room.pending = false;
      schedule(room, delay(room));
    }
  }

  async function open(body, callbacks, saved) {
    stop(current);
    const room = {
      callbacks: callbacks || {}, revision: 0, lastAt: 0, pending: true,
      controller: new AbortController(), activeAt: Date.now(), failures: 0,
      queue: Array.isArray(saved?.queue) ? saved.queue.filter(a => !transient(a)) : [],
    };
    current = room;
    try {
      const data = await request(body, room.controller);
      if (room !== current) throw problem('已取消连接。', 'cancelled');
      Object.assign(room, {
        code: data.code, role: data.role, both: data.both, online: data.online && !data.more,
        more: !!data.more,
        token: saved?.token || data.token,
      });
      if (!validCode(room.code) || !validKey(room.token) || ![0, 1].includes(room.role)) {
        throw problem('房间服务返回了无效信息。');
      }
      checkBatch(room, data);
      remember(room);
      // Let the game mount the board before replaying an existing session.
      room.timer = setTimeout(() => {
        if (room !== current) return;
        deliver(room, data);
        room.pending = false;
        schedule(room, room.more || room.queue.length ? 0 : 100);
      }, 0);
      return snapshot(room);
    } catch (error) {
      if (room !== current) throw problem('已取消连接。', 'cancelled');
      stop(room);
      if (saved && ['gone', 'invalid'].includes(error.reason)) remember(null);
      throw error;
    }
  }

  function send(action) {
    const room = current;
    if (!room?.both || !action || room.more) return false;
    const { kind, level, dx = 0, dy = 0 } = action;
    if (!Number.isInteger(level) || level < 0 || level > 999) return false;
    if (!Number.isInteger(dx) || !Number.isInteger(dy)) return false;
    if (kind === 'look') {
      if (dx < 0 || dx > 999999 || dy !== 0) return false;
    } else if (kind === 'intent') {
      if (Math.abs(dx) > 1 || dy < 0 || dy > 3) return false;
    } else if (kind === 'control') {
      if (Math.abs(dx) > 1 || dy < -1 || dy > 3) return false;
    } else if (kind === 'move') {
      if (Math.abs(dx) + Math.abs(dy) !== 1) return false;
    } else if (!['ping', 'next', 'reset', 'tick'].includes(kind) || dx !== 0 || dy !== 0) {
      return false;
    }
    const stop = kind === 'intent' && !dx && !dy;
    if (sample(action) && !stop && (room.queue.length || room.failures)) return false;
    if (kind === 'intent' && !stop && document.hidden) return false;
    if (stop) room.queue = room.queue.filter(a => !sample(a));
    // An in-flight empty read or optional clock sample need not hold up a
    // directional input. Its response can be recovered by the next cursor.
    if (kind === 'control' || kind === 'intent' || kind === 'reset' || kind === 'next') {
      if (room.preemptible && !room.interrupted) {
        room.interrupted = true;
        room.controller.abort();
      }
      if (room.queue.length && sample(room.queue[0])) room.queue.shift();
    }
    // Reserve space for a key-up even during a temporary network stall.
    const release = stop || (kind === 'control' && (dy === -1 || dy === 3 || (dx === 0 && dy === 0)));
    if (room.queue.length >= (release ? 35 : 32)) return false;
    room.queue.push({ id: randomId(), kind, level, dx, dy, queuedAt: Date.now() });
    if (kind !== 'tick') room.activeAt = Date.now();
    if (!transient(action)) remember(room);
    if (!room.failures || stop) schedule(room, 0);
    return true;
  }

  function wake() {
    if (current && !document.hidden) schedule(current, 0);
  }
  function suspend() {
    if (!current) return;
    current.queue = current.queue.filter(a => !transient(a) || neutral(a));
    if (current.queue.length) schedule(current, 0);
  }
  document.addEventListener('visibilitychange', () => document.hidden ? suspend() : wake());
  window.addEventListener('pagehide', suspend);
  window.addEventListener('blur', suspend);
  window.addEventListener('online', wake);
  window.addEventListener('pageshow', wake);

  window.CoopNet = {
    create: (role, callbacks) => open({ op: 'create', role }, callbacks),
    join(code, callbacks) {
      const digits = String(code).trim();
      if (!validCode(digits)) return Promise.reject(problem('请输入 7 位数字房间码。', 'invalid'));
      const saved = savedRoom();
      if (saved?.code === digits) return this.resume(callbacks);
      return open({ op: 'join', code: digits }, callbacks);
    },
    resume(callbacks) {
      const saved = savedRoom();
      if (!saved) return Promise.reject(problem('没有可恢复的房间。', 'gone'));
      return open({ op: 'sync', code: saved.code, token: saved.token, since: 0 }, callbacks, saved);
    },
    hasSession: () => !!savedRoom(),
    close,
    send,
  };
})();
