(() => {
  'use strict';

  const HZ = 60;
  const MAX_GAP_MS = 2000;
  const LEASE_FRAMES = 39; // 650 ms; a live player renews every ~220 ms.
  const MAX_AHEAD = HZ * 1.2; // Covers the 700 ms heartbeat and a delayed response.
  const LEAD_ON_SYNC = HZ * 0.18;
  const copy = typeof structuredClone === 'function'
    ? structuredClone
    : value => JSON.parse(JSON.stringify(value));

  const newKeys = () => ({ dx: 0, jump: false, special: false, until: 0 });

  function edge(state, keys, role, dx, dy, frame = state.frames) {
    if (dy === 4) { window.Talents?.use(state,role); return; }
    const held = keys[role];
    held.dx = dx;
    if (dy === 1 || dy === -1) held.jump = dy === 1;
    if (dy === 2 || dy === 3) held.special = dy === 2;
    held.until = dx || held.jump || held.special ? frame + LEASE_FRAMES : 0;
    window.Physics.input(state, role, dx, dy);
  }

  function renew(state, keys, role, dx, mask) {
    const held = keys[role];
    // Heartbeats confirm an existing hold. Never revive a released direction
    // or turn an old packet into a new jump, dash, throw or lane switch.
    if (dx !== held.dx && dx !== 0) return;
    if (held.dx !== dx) edge(state, keys, role, dx, 0);
    if (held.jump && !(mask & 1)) edge(state, keys, role, dx, -1);
    if (held.special && !(mask & 2)) edge(state, keys, role, dx, 3);
    if (held.until) held.until = state.frames + LEASE_FRAMES;
  }

  function clearHolds(state, keys) {
    for (let role = 0; role < 2; role++) {
      if (keys[role].until) renew(state, keys, role, 0, 0);
    }
  }

  function runTo(state, cfg, frame, keys) {
    const target = Math.floor(frame + 1e-7);
    while (state.frames < target && !state.won && state.running !== false) {
      window.Physics.step(state, cfg);
      for (let role = 0; role < 2; role++) {
        const expiry = keys[role].until;
        if (expiry && state.frames >= expiry) renew(state, keys, role, 0, 0);
      }
    }
  }

  class RunnerSim {
    constructor(cfg, online = false, role = null, startEventAt = null) {
      this.cfg = cfg;
      this.online = online;
      this.role = role;
      this.paused = false;
      this.frozen = false;
      this.lastTime = null;
      this.lastAt = Number.isSafeInteger(startEventAt) ? startEventAt : null;
      this.elapsedMs = 0;
      this.cursor = 0;
      this.pending = [];
      this.confirmed = window.Physics.create(cfg);
      this.forecast = online ? copy(this.confirmed) : this.confirmed;
      this.keys = [newKeys(), newKeys()];
      this.predictedKeys = online ? copy(this.keys) : this.keys;
      this.state = this.forecast;
      this.correction = [];
    }

    get won() {
      return this.confirmed.won;
    }

    // The active room is reconstructed from ordered events by the transport.
    // A couch game has no peer, so retain its full current playfield instead.
    saveFrame() {
      if (this.online) return null;
      return { state: this.confirmed, keys: this.keys };
    }

    restoreFrame(snapshot) {
      const s=snapshot?.state;
      if (this.online || !s || !Array.isArray(s.p) || s.p.length!==2 ||
          !s.p.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)) ||
          !Number.isSafeInteger(s.frames) || s.frames<0 ||
          !!s.trial!==!!this.cfg.trial || !!s.battle!==!!this.cfg.battle ||
          (s.trial && s.mode!==this.cfg.mode) ||
          (!s.trial&&!s.battle&&s.collected?.length!==this.cfg.letters.length)) return false;
      const normal=copy(s);
      // A previously installed edition may have saved the frame before
      // animal powers, lane stamps or timers were introduced.
      if(!normal.trial&&this.cfg.avatars&&(!Array.isArray(normal.talents)||!Array.isArray(normal.pilots))){
        normal.superRoles=this.cfg.superRoles?.slice()||[false,false];
        window.Talents?.prepare(normal,this.cfg);
      }
      if(normal.trial&&!normal.tookOff)normal.tookOff=normal.p.map((p,i)=>!!p.y||!!normal.sealed[i]||!!normal.score[i]);
      this.state=this.forecast=this.confirmed=normal;
      this.keys=this.predictedKeys=[newKeys(),newKeys()];
      for(const r of [0,1])Object.assign(this.keys[r],snapshot.keys?.[r]||{});
      clearHolds(this.confirmed,this.keys);
      this.cursor=s.frames;
      this.lastTime=null;
      return true;
    }

    suspend() {
      this.lastTime=null;
      this.pending.length=0;
      if (this.online) {
        this.cursor=this.elapsedMs*HZ/1000;
        this.forecast=copy(this.confirmed);
        this.predictedKeys=copy(this.keys);
        this.correction.length=0;
      }
      clearHolds(this.forecast,this.predictedKeys);
      this.renderState();
    }

    control(role, dx, dy = 0) {
      if (this.online || this.paused || this.won) return;
      edge(this.confirmed, this.keys, role, dx, dy);
    }

    renew(role, dx, mask = 0) {
      if (this.won) return;
      renew(this.forecast, this.predictedKeys, role, dx, mask);
    }

    // Call before sending. The returned function cancels a refused send;
    // the host may already have received an echo by the time send returns.
    predict(role, dx, dy = 0) {
      if (!this.online || this.won || this.frozen || (this.role !== null && this.role !== role)) return () => {};
      const command = { role, dx, dy, frame: this.forecast.frames };
      this.pending.push(command);
      edge(this.forecast, this.predictedKeys, role, dx, dy);
      this.renderState();
      return () => {
        const index = this.pending.indexOf(command);
        if (index < 0) return;
        this.pending.splice(index, 1);
        this.reconcile();
      };
    }

    event(event) {
      if (!this.online || !Number.isSafeInteger(event.at)) return;
      if (event.kind==='freeze'||event.kind==='thaw') {
        // These events do not advance the game clock. This is also true
        // while replaying history after a tab is killed by the OS.
        this.frozen=event.kind==='freeze';
        this.lastAt=Math.max(this.lastAt??event.at,event.at);
        clearHolds(this.confirmed,this.keys);
        this.suspend();
        return;
      }
      if (this.won||this.frozen) return;
      if (this.lastAt === null) this.lastAt = event.at;
      // All peers use the same elapsed integer milliseconds. Quantize the
      // accumulated time only, preserving partial frames across input edges.
      const gap = Math.max(0, event.at - this.lastAt);
      this.elapsedMs += Math.min(MAX_GAP_MS, gap);
      this.lastAt = Math.max(this.lastAt, event.at);
      const boundary = this.elapsedMs * HZ / 1000;
      runTo(this.confirmed, this.cfg, boundary, this.keys);
      this.pending = this.pending.filter(p => p.frame + LEASE_FRAMES > this.confirmed.frames);
      if (event.kind === 'control'||event.kind==='ping'&&this.confirmed.talents) {
        const {role}=event,dx=event.dx||0,dy=event.kind==='ping'?4:(event.dy||0);
        // Equal timestamps still have distinct, ordered press/release edges.
        edge(this.confirmed, this.keys, role, dx, dy);
        const ack = this.pending.findIndex(p => p.role === role && p.dx === dx && p.dy === dy);
        if (ack >= 0) this.pending.splice(0, ack + 1);
      } else if (event.kind === 'intent') {
        renew(this.confirmed, this.keys, event.role, event.dx, event.dy);
      }
      this.cursor = Math.max(boundary, Math.min(this.cursor, boundary + LEAD_ON_SYNC));
      if (this.won) this.pending.length = 0;
      this.reconcile();
    }

    reconcile() {
      const previous = this.state;
      this.forecast = copy(this.confirmed);
      this.predictedKeys = this.keys.map(key => ({ ...key }));
      for (const command of this.pending) {
        runTo(this.forecast, this.cfg, Math.min(this.cursor, command.frame), this.predictedKeys);
        edge(this.forecast, this.predictedKeys, command.role, command.dx, command.dy, command.frame);
      }
      runTo(this.forecast, this.cfg, this.cursor, this.predictedKeys);
      // Decay small visual differences without feeding them into collision
      // detection. Respawns and larger corrections snap directly into place.
      this.correction = this.forecast.p.map((p, i) => {
        const old = previous.p[i];
        const x = old.x - p.x, y = old.y - p.y;
        return this.won || p.deaths !== old.deaths || x*x + y*y > 72*72 ? null : { x, y };
      });
      this.renderState();
    }

    renderState(dt = 0) {
      if (!this.online) return;
      const decay = Math.exp(-24 * dt);
      this.state = {
        ...this.forecast,
        // Visual prediction can touch the goal before the partner's input
        // arrives. Only an ordered, confirmed result unlocks the next level.
        won: this.won,
        p: this.forecast.p.map((p, i) => {
          const offset = this.correction[i];
          if (!offset) return p;
          offset.x *= decay;
          offset.y *= decay;
          if (Math.abs(offset.x) + Math.abs(offset.y) < 0.02) {
            this.correction[i] = null;
            return p;
          }
          return { ...p, x: p.x + offset.x, y: p.y + offset.y };
        }),
      };
    }

    advance(nowSeconds) {
      if (!Number.isFinite(nowSeconds)) return this.state;
      const elapsed = this.lastTime === null ? 0 : Math.max(0, nowSeconds - this.lastTime);
      const dt = Math.min(0.25, elapsed);
      this.lastTime = nowSeconds;
      if (this.won) return this.state;
      if (this.paused || this.frozen || elapsed >= LEASE_FRAMES / HZ) {
        clearHolds(this.forecast, this.predictedKeys);
        this.pending.length = 0;
        if (this.paused || this.frozen) return this.state;
      }
      this.cursor += dt * HZ;
      if (this.online) {
        this.cursor = Math.min(this.cursor, this.elapsedMs * HZ / 1000 + MAX_AHEAD);
      }
      runTo(this.forecast, this.cfg, this.cursor, this.predictedKeys);
      this.renderState(dt);
      return this.state;
    }
  }

  window.RunnerSim = RunnerSim;
})();
