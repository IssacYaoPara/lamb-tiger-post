(() => {
  'use strict';

  const HZ = 60;
  const MAX_GAP_MS = 2000;
  const MAX_AHEAD = HZ * 1.2; // Covers the 700 ms heartbeat and a delayed response.
  const LEAD_ON_SYNC = HZ * 0.18;
  const copy = typeof structuredClone === 'function'
    ? structuredClone
    : value => JSON.parse(JSON.stringify(value));

  function runTo(state, cfg, frame) {
    const target = Math.floor(frame + 1e-7);
    while (state.frames < target && !state.won && state.running !== false) {
      window.Physics.step(state, cfg);
    }
  }

  class RunnerSim {
    constructor(cfg, online = false, role = null, startEventAt = null) {
      this.cfg = cfg;
      this.online = online;
      this.role = role;
      this.paused = false;
      this.lastTime = null;
      this.lastAt = Number.isSafeInteger(startEventAt) ? startEventAt : null;
      this.elapsedMs = 0;
      this.cursor = 0;
      this.pending = [];
      this.confirmed = window.Physics.create(cfg);
      this.forecast = online ? copy(this.confirmed) : this.confirmed;
      this.state = this.forecast;
      this.correction = [];
    }

    get won() {
      return this.confirmed.won;
    }

    control(role, dx, dy = 0) {
      if (this.online || this.paused || this.won) return;
      window.Physics.input(this.confirmed, role, dx, dy);
    }

    // Call before sending. The returned function cancels a refused send;
    // the host may already have received an echo by the time send returns.
    predict(role, dx, dy = 0) {
      if (!this.online || this.won || (this.role !== null && this.role !== role)) return () => {};
      const command = { role, dx, dy, frame: this.forecast.frames };
      this.pending.push(command);
      window.Physics.input(this.forecast, role, dx, dy);
      this.renderState();
      return () => {
        const index = this.pending.indexOf(command);
        if (index < 0) return;
        this.pending.splice(index, 1);
        this.reconcile();
      };
    }

    event(event) {
      if (!this.online || this.won || !Number.isSafeInteger(event.at)) return;
      if (this.lastAt === null) this.lastAt = event.at;
      // All peers use the same elapsed integer milliseconds. Quantize the
      // accumulated time only, preserving partial frames across input edges.
      const gap = Math.max(0, event.at - this.lastAt);
      this.elapsedMs += Math.min(MAX_GAP_MS, gap);
      this.lastAt = Math.max(this.lastAt, event.at);
      const boundary = this.elapsedMs * HZ / 1000;
      runTo(this.confirmed, this.cfg, boundary);
      if (event.kind === 'control') {
        const { role, dx, dy = 0 } = event;
        // Equal timestamps still have distinct, ordered press/release edges.
        window.Physics.input(this.confirmed, role, dx, dy);
        const ack = this.pending.findIndex(p => p.role === role && p.dx === dx && p.dy === dy);
        if (ack >= 0) this.pending.splice(ack, 1);
      }
      this.cursor = Math.max(boundary, Math.min(this.cursor, boundary + LEAD_ON_SYNC));
      if (this.won) this.pending.length = 0;
      this.reconcile();
    }

    reconcile() {
      const previous = this.state;
      this.forecast = copy(this.confirmed);
      for (const command of this.pending) {
        runTo(this.forecast, this.cfg, Math.min(this.cursor, command.frame));
        window.Physics.input(this.forecast, command.role, command.dx, command.dy);
      }
      runTo(this.forecast, this.cfg, this.cursor);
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
      const dt = this.lastTime === null ? 0 : Math.max(0, Math.min(0.25, nowSeconds - this.lastTime));
      this.lastTime = nowSeconds;
      if (this.paused || this.won) return this.state;
      this.cursor += dt * HZ;
      if (this.online) {
        this.cursor = Math.min(this.cursor, this.elapsedMs * HZ / 1000 + MAX_AHEAD);
      }
      runTo(this.forecast, this.cfg, this.cursor);
      this.renderState(dt);
      return this.state;
    }
  }

  window.RunnerSim = RunnerSim;
})();
