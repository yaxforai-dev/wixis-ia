(() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // ../moodbots/packages/core/src/distance.ts
  var SLACK = 1e-6;
  var CELL = 4;
  var TILE = 16;
  var stamp = new Int32Array(0);
  var tags = 0;
  var lists = new Int32Array(0);
  var d2 = new Float64Array(0);
  var vx = new Float64Array(0);
  var vy = new Float64Array(0);
  var EdgeIndex = class {
    constructor(polys, b) {
      /** ax, ay, dx, dy, dx² + dy² per edge: the terms of segDist2 that do not depend on the point. */
      __publicField(this, "e");
      __publicField(this, "start");
      __publicField(this, "items");
      __publicField(this, "ox");
      __publicField(this, "oy");
      __publicField(this, "span");
      __publicField(this, "count");
      /** The last survey's vector to the nearest point of all. */
      __publicField(this, "bx", 0);
      __publicField(this, "by", 0);
      // The grid being walked.
      __publicField(this, "x0", 0);
      __publicField(this, "y0", 0);
      __publicField(this, "step", 0);
      __publicField(this, "nx", 0);
      let count = 0;
      for (const poly of polys) count += poly.length;
      this.count = count;
      const e = this.e = new Float64Array(5 * count);
      this.ox = b.minX - 4;
      this.oy = b.minY - 4;
      const span = this.span = Math.ceil((Math.max(b.maxX - b.minX, b.maxY - b.minY) + 8) / CELL) + 1;
      const start = this.start = new Int32Array(span * span + 1);
      let items = this.items = new Int32Array(0), next = start;
      for (const place of [false, true]) {
        if (place) {
          for (let q = 0; q < span * span; q++) start[q + 1] += start[q];
          items = this.items = new Int32Array(start[span * span]);
          next = start.slice(0, span * span);
        }
        let k = 0;
        for (const poly of polys) {
          for (let i = 0, j = poly.length - 1; i < poly.length; j = i++, k += 5) {
            const ax = poly[j][0], ay = poly[j][1], bx = poly[i][0], by = poly[i][1];
            const dx = bx - ax, dy = by - ay;
            e[k] = ax;
            e[k + 1] = ay;
            e[k + 2] = dx;
            e[k + 3] = dy;
            e[k + 4] = dx * dx + dy * dy;
            const cy0 = this.cy(Math.min(ay, by)), cy1 = this.cy(Math.max(ay, by));
            for (let cy = cy0; cy <= cy1; cy++) {
              let x0 = Math.min(ax, bx), x1 = Math.max(ax, bx);
              if (cy0 < cy1 && cy > 0 && cy < span - 1) {
                const t0 = Math.min(1, Math.max(0, (this.oy + cy * CELL - SLACK - ay) / dy));
                const t1 = Math.min(1, Math.max(0, (this.oy + (cy + 1) * CELL + SLACK - ay) / dy));
                x0 = Math.min(ax + t0 * dx, ax + t1 * dx) - SLACK;
                x1 = Math.max(ax + t0 * dx, ax + t1 * dx) + SLACK;
              }
              for (let cx = this.cx(x0), end = this.cx(x1); cx <= end; cx++) {
                if (place) items[next[cy * span + cx]++] = k;
                else start[cy * span + cx + 1]++;
              }
            }
          }
        }
      }
    }
    /** Makes the shared scratch large enough for a walk over this index's edges. */
    ready() {
      if (stamp.length >= this.count) return;
      stamp = new Int32Array(2 * this.count);
      lists = new Int32Array((2 + Math.ceil(Math.log2(TILE))) * stamp.length);
      d2 = new Float64Array(stamp.length);
      vx = new Float64Array(stamp.length);
      vy = new Float64Array(stamp.length);
    }
    cx(x) {
      return Math.max(0, Math.min(this.span - 1, Math.floor((x - this.ox) / CELL)));
    }
    cy(y) {
      return Math.max(0, Math.min(this.span - 1, Math.floor((y - this.oy) / CELL)));
    }
    /** Distance to the nearest edge, searching rings of buckets outward until no closer edge can exist. */
    distance(x, y) {
      const { e, items, start, span } = this;
      const bx = this.cx(x), by = this.cy(y);
      let best = Infinity;
      for (let r = 0; r < span; r++) {
        for (let cy = by - r; cy <= by + r; cy++) {
          if (cy < 0 || cy >= span) continue;
          const edgeRow = cy === by - r || cy === by + r;
          for (let cx = bx - r; cx <= bx + r; cx += edgeRow ? 1 : 2 * r || 1) {
            if (cx < 0 || cx >= span) continue;
            const b = cy * span + cx;
            for (let q = start[b], end = start[b + 1]; q < end; q++) {
              const k = items[q];
              const ax = e[k], ay = e[k + 1], dx = e[k + 2], dy = e[k + 3], len = e[k + 4];
              let t = len > 0 ? ((x - ax) * dx + (y - ay) * dy) / len : 0;
              t = t < 0 ? 0 : t > 1 ? 1 : t;
              const ex = ax + t * dx - x, ey = ay + t * dy - y;
              const d = ex * ex + ey * ey;
              if (d < best) best = d;
            }
          }
        }
        const reach = r * CELL - SLACK;
        if (reach > 0 && best <= reach * reach) break;
      }
      return Math.sqrt(best);
    }
    /** Distance to the nearest edge at every sample of a grid, row-major. */
    distances(g) {
      const out = new Float64Array(g.nx * g.ny);
      this.ready();
      this.x0 = g.x0;
      this.y0 = g.y0;
      this.step = g.step;
      this.nx = g.nx;
      for (let j0 = 0; j0 < g.ny; j0 += TILE) {
        for (let i0 = 0; i0 < g.nx; i0 += TILE) {
          const i1 = Math.min(g.nx, i0 + TILE) - 1, j1 = Math.min(g.ny, j0 + TILE) - 1;
          const im = i0 + i1 >> 1, jm = j0 + j1 >> 1;
          const x = g.x0 + im * g.step, y = g.y0 + jm * g.step;
          this.fill(out, i0, i1, j0, j1, 0, this.collect(x, y, this.distance(x, y) + 2 * radiusOf(g.step, i0, i1, j0, j1) + SLACK));
        }
      }
      return out;
    }
    /**
     * The largest distance to the nearest edge over the grid's samples that are inside the fill
     * (`insideRow` of each sample's row), or 0 if none is. Same as the largest inside value of
     * `distances`, but most of the grid is ruled out without being measured.
     */
    widest(g, rows) {
      this.ready();
      this.x0 = g.x0;
      this.y0 = g.y0;
      this.step = g.step;
      this.nx = g.nx;
      const tiles = [];
      for (let j0 = 0; j0 < g.ny; j0 += TILE) {
        for (let i0 = 0; i0 < g.nx; i0 += TILE) tiles.push(i0, Math.min(g.nx, i0 + TILE) - 1, j0, Math.min(g.ny, j0 + TILE) - 1);
      }
      const middles = new Float64Array(tiles.length / 4);
      let best = 0;
      for (let k = 0; k < tiles.length; k += 4) {
        const x = g.x0 + (tiles[k] + tiles[k + 1] >> 1) * g.step, y = g.y0 + (tiles[k + 2] + tiles[k + 3] >> 1) * g.step;
        const d = middles[k / 4] = this.distance(x, y);
        if (d > best && rows.insideRowAt(x, y)) best = d;
      }
      for (let k = 0; k < tiles.length; k += 4) {
        const i0 = tiles[k], i1 = tiles[k + 1], j0 = tiles[k + 2], j1 = tiles[k + 3];
        const x = g.x0 + (i0 + i1 >> 1) * g.step, y = g.y0 + (j0 + j1 >> 1) * g.step;
        const d = middles[k / 4], radius = radiusOf(g.step, i0, i1, j0, j1);
        if (d + radius + SLACK < best) continue;
        const whole = d > radius + SLACK;
        if (whole && !rows.insideRowAt(x, y)) continue;
        best = this.peak(rows, best, whole, i0, i1, j0, j1, 0, this.collect(x, y, d + 2 * radius + SLACK));
      }
      return best;
    }
    /** Lists every edge with a point in the square of `reach` around (x, y) at the start of `lists`. */
    collect(x, y, reach) {
      const { items, start, span } = this;
      if (tags >= 2147483392) {
        stamp.fill(0);
        tags = 0;
      }
      const tag = ++tags;
      let n = 0;
      const cx1 = this.cx(x + reach), cy1 = this.cy(y + reach);
      for (let cy = this.cy(y - reach); cy <= cy1; cy++) {
        for (let cx = this.cx(x - reach); cx <= cx1; cx++) {
          const b = cy * span + cx;
          for (let q = start[b], end = start[b + 1]; q < end; q++) {
            const k = items[q];
            if (stamp[k / 5] === tag) continue;
            stamp[k / 5] = tag;
            lists[n++] = k;
          }
        }
      }
      return n;
    }
    /** Squared distance from (x, y) to the nearest of the edges `lists[lo..hi)`. */
    nearest(lo, hi, x, y) {
      const e = this.e;
      let best = Infinity;
      for (let q = lo; q < hi; q++) {
        const k = lists[q];
        const ax = e[k], ay = e[k + 1], dx = e[k + 2], dy = e[k + 3], len = e[k + 4];
        let t = len > 0 ? ((x - ax) * dx + (y - ay) * dy) / len : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = ax + t * dx - x, ey = ay + t * dy - y;
        const d = ex * ex + ey * ey;
        if (d < best) best = d;
      }
      return best;
    }
    /** `nearest`, keeping for `narrow` each edge's squared distance and the vector to its nearest point. */
    survey(lo, hi, x, y) {
      const e = this.e;
      let best = Infinity;
      for (let q = lo; q < hi; q++) {
        const k = lists[q];
        const ax = e[k], ay = e[k + 1], dx = e[k + 2], dy = e[k + 3], len = e[k + 4];
        let t = len > 0 ? ((x - ax) * dx + (y - ay) * dy) / len : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = ax + t * dx - x, ey = ay + t * dy - y;
        const d = ex * ex + ey * ey;
        d2[q - lo] = d;
        vx[q - lo] = ex;
        vy[q - lo] = ey;
        if (d < best) {
          best = d;
          this.bx = ex;
          this.by = ey;
        }
      }
      return best;
    }
    /**
     * After a survey of `lists[lo..hi)` from a point at distance `d` from the nearest edge: lists,
     * from `hi` on, the edges that can be nearest to some point within `radius` of it. Returns the
     * end of that list.
     *
     * An edge nearest to such a point p is no farther from p than the surveyed point's nearest point
     * n is. With u and w the unit directions from n and from the edge's nearest point to the
     * surveyed point m, and v = p - m, that gives D + w·v ≤ |p - n| ≤ d + u·v + |v|² / 2d. So the
     * edge's distance D from m exceeds d by at most |u - w| r + r² / 2d, and never by more than 2r.
     */
    narrow(lo, hi, d, radius) {
      const ball = d + 2 * radius + SLACK;
      const bend = d > 0 ? radius * radius / (2 * d) : Infinity;
      const ux = d > 0 ? this.bx / d : 0, uy = d > 0 ? this.by / d : 0;
      let end = hi;
      for (let q = lo; q < hi; q++) {
        const far2 = d2[q - lo];
        if (far2 > ball * ball) continue;
        if (bend < 2 * radius) {
          const far = Math.sqrt(far2);
          const wx = vx[q - lo] / far - ux, wy = vy[q - lo] / far - uy;
          if (far - d > Math.sqrt(wx * wx + wy * wy) * radius + bend + SLACK) continue;
        }
        lists[end++] = lists[q];
      }
      return end;
    }
    /**
     * Measures the samples i0..i1 × j0..j1 into `out`. `lists[lo..hi)` holds every edge that is
     * nearest to some point of the block. The block's middle sample is measured against all of
     * them; that rules most of them out for the rest of the block, and each quarter goes on with
     * the shorter list.
     */
    fill(out, i0, i1, j0, j1, lo, hi) {
      const { x0, y0, step, nx } = this;
      if (i1 - i0 < 2 && j1 - j0 < 2 || hi - lo < 2) {
        for (let j = j0; j <= j1; j++) {
          for (let i = i0; i <= i1; i++) out[j * nx + i] = Math.sqrt(this.nearest(lo, hi, x0 + i * step, y0 + j * step));
        }
        return;
      }
      const im = i0 + i1 >> 1, jm = j0 + j1 >> 1;
      const d = out[jm * nx + im] = Math.sqrt(this.survey(lo, hi, x0 + im * step, y0 + jm * step));
      const end = this.narrow(lo, hi, d, radiusOf(step, i0, i1, j0, j1));
      this.fill(out, i0, im, j0, jm, hi, end);
      if (im < i1) this.fill(out, im + 1, i1, j0, jm, hi, end);
      if (jm < j1) {
        this.fill(out, i0, im, jm + 1, j1, hi, end);
        if (im < i1) this.fill(out, im + 1, i1, jm + 1, j1, hi, end);
      }
    }
    /**
     * `fill` for `widest`: returns the larger of `best` and the largest distance of an inside sample
     * of the block, skipping blocks that cannot hold one. `whole`: the block is known to be inside.
     */
    peak(rows, best, whole, i0, i1, j0, j1, lo, hi) {
      const { x0, y0, step } = this;
      if (i1 - i0 < 2 && j1 - j0 < 2 || hi - lo < 2) {
        for (let j = j0; j <= j1; j++) {
          for (let i = i0; i <= i1; i++) {
            const x2 = x0 + i * step, y2 = y0 + j * step;
            const d3 = Math.sqrt(this.nearest(lo, hi, x2, y2));
            if (d3 > best && (whole || rows.insideRowAt(x2, y2))) best = d3;
          }
        }
        return best;
      }
      const im = i0 + i1 >> 1, jm = j0 + j1 >> 1;
      const x = x0 + im * step, y = y0 + jm * step;
      const d = Math.sqrt(this.survey(lo, hi, x, y)), radius = radiusOf(step, i0, i1, j0, j1);
      if (d + radius + SLACK < best) return best;
      if (!whole && d > radius + SLACK) {
        if (!rows.insideRowAt(x, y)) return best;
        whole = true;
      }
      if (d > best && (whole || rows.insideRowAt(x, y))) best = d;
      const end = this.narrow(lo, hi, d, radius);
      best = this.peak(rows, best, whole, i0, im, j0, jm, hi, end);
      if (im < i1) best = this.peak(rows, best, whole, im + 1, i1, j0, jm, hi, end);
      if (jm < j1) {
        best = this.peak(rows, best, whole, i0, im, jm + 1, j1, hi, end);
        if (im < i1) best = this.peak(rows, best, whole, im + 1, i1, jm + 1, j1, hi, end);
      }
      return best;
    }
  };
  function radiusOf(step, i0, i1, j0, j1) {
    const im = i0 + i1 >> 1, jm = j0 + j1 >> 1;
    return step * Math.hypot(Math.max(im - i0, i1 - im), Math.max(jm - j0, j1 - jm));
  }

  // ../moodbots/packages/core/src/path.ts
  var PATH_LIMITS = {
    maxChars: 6e3,
    maxSegments: 400,
    maxSubpaths: 16,
    coordMin: -20,
    coordMax: 120
  };
  var ARG_COUNT = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
  var PathError = class extends Error {
  };
  function tokenize(d) {
    if (/[^MmLlHhVvCcSsQqTtAaZz0-9.,eE+\-\s]/.test(d)) {
      const bad = d.match(/[^MmLlHhVvCcSsQqTtAaZz0-9.,eE+\-\s]/)[0];
      throw new PathError(`unsupported character ${JSON.stringify(bad)} (allowed commands: M L H V C S Q T A Z)`);
    }
    const tokens = [];
    const re = /([MmLlHhVvCcSsQqTtAaZz])|([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)|([\s,]+)/y;
    let i = 0;
    while (i < d.length) {
      re.lastIndex = i;
      const m = re.exec(d);
      if (!m) throw new PathError(`cannot parse path near ${JSON.stringify(d.slice(i, i + 12))}`);
      if (m[1]) tokens.push(m[1]);
      else if (m[2]) tokens.push(Number(m[2]));
      i = re.lastIndex;
    }
    return tokens;
  }
  function parsePath(d, bounded = true) {
    if (typeof d !== "string" || d.trim() === "") throw new PathError("path is empty");
    if (d.length > PATH_LIMITS.maxChars) throw new PathError(`path longer than ${PATH_LIMITS.maxChars} characters`);
    const tokens = tokenize(d);
    const out = [];
    let i = 0;
    let cx = 0, cy = 0, sx = 0, sy = 0;
    let prevC = null;
    let prevQ = null;
    let cmd = "";
    let subpaths = 0;
    let open = false;
    while (i < tokens.length) {
      const t = tokens[i];
      if (typeof t === "string") {
        cmd = t;
        i++;
        if (cmd === "Z" || cmd === "z") {
          if (!open) throw new PathError("Z without an open subpath");
          out.push({ c: "Z" });
          cx = sx;
          cy = sy;
          prevC = prevQ = null;
          open = false;
          continue;
        }
      } else if (!cmd) {
        throw new PathError("path must start with M");
      } else if (cmd === "Z" || cmd === "z") {
        throw new PathError("numbers after Z");
      }
      const up = cmd.toUpperCase();
      const rel = cmd !== up;
      if (out.length === 0 && up !== "M") throw new PathError("path must start with M");
      const n = ARG_COUNT[up];
      const args = [];
      for (let k = 0; k < n; k++) {
        const v = tokens[i + k];
        if (typeof v !== "number") throw new PathError(`command ${cmd} expects ${n} numbers`);
        if (!Number.isFinite(v)) throw new PathError("non-finite number");
        args.push(v);
      }
      i += n;
      const ox = rel ? cx : 0, oy = rel ? cy : 0;
      let nextC = null;
      let nextQ = null;
      switch (up) {
        case "M": {
          if (open) out.push({ c: "Z" });
          cx = args[0] + ox;
          cy = args[1] + oy;
          sx = cx;
          sy = cy;
          out.push({ c: "M", x: cx, y: cy });
          subpaths++;
          open = true;
          cmd = rel ? "l" : "L";
          break;
        }
        case "L":
          cx = args[0] + ox;
          cy = args[1] + oy;
          out.push({ c: "L", x: cx, y: cy });
          break;
        case "H":
          cx = args[0] + ox;
          out.push({ c: "L", x: cx, y: cy });
          break;
        case "V":
          cy = args[0] + oy;
          out.push({ c: "L", x: cx, y: cy });
          break;
        case "C": {
          const s = { c: "C", x1: args[0] + ox, y1: args[1] + oy, x2: args[2] + ox, y2: args[3] + oy, x: args[4] + ox, y: args[5] + oy };
          out.push(s);
          nextC = [s.x2, s.y2];
          cx = s.x;
          cy = s.y;
          break;
        }
        case "S": {
          const x1 = prevC ? 2 * cx - prevC[0] : cx, y1 = prevC ? 2 * cy - prevC[1] : cy;
          const s = { c: "C", x1, y1, x2: args[0] + ox, y2: args[1] + oy, x: args[2] + ox, y: args[3] + oy };
          out.push(s);
          nextC = [s.x2, s.y2];
          cx = s.x;
          cy = s.y;
          break;
        }
        case "Q": {
          const s = { c: "Q", x1: args[0] + ox, y1: args[1] + oy, x: args[2] + ox, y: args[3] + oy };
          out.push(s);
          nextQ = [s.x1, s.y1];
          cx = s.x;
          cy = s.y;
          break;
        }
        case "T": {
          const x1 = prevQ ? 2 * cx - prevQ[0] : cx, y1 = prevQ ? 2 * cy - prevQ[1] : cy;
          const s = { c: "Q", x1, y1, x: args[0] + ox, y: args[1] + oy };
          out.push(s);
          nextQ = [x1, y1];
          cx = s.x;
          cy = s.y;
          break;
        }
        case "A": {
          const [rx, ry, rot, la, sw] = args;
          if (rx < 0 || ry < 0) throw new PathError("arc radii must be non-negative");
          if (la !== 0 && la !== 1 || sw !== 0 && sw !== 1) throw new PathError("arc flags must be 0 or 1, written as separate numbers");
          cx = args[5] + ox;
          cy = args[6] + oy;
          out.push({ c: "A", rx, ry, rot, large: la, sweep: sw, x: cx, y: cy });
          break;
        }
        default:
          throw new PathError(`unsupported command ${cmd}`);
      }
      prevC = nextC;
      prevQ = nextQ;
      if (out.length > PATH_LIMITS.maxSegments) throw new PathError(`more than ${PATH_LIMITS.maxSegments} segments`);
    }
    if (open) out.push({ c: "Z" });
    if (subpaths > PATH_LIMITS.maxSubpaths) throw new PathError(`more than ${PATH_LIMITS.maxSubpaths} subpaths`);
    for (const s of bounded ? out : []) {
      for (const [k, v] of Object.entries(s)) {
        if (k === "c" || typeof v !== "number") continue;
        if (k === "rot" || k === "large" || k === "sweep") continue;
        if (v < PATH_LIMITS.coordMin || v > PATH_LIMITS.coordMax) throw new PathError(`coordinate ${v} far outside the 0..100 viewBox`);
      }
    }
    return out;
  }
  function fmt(n) {
    const r = Math.round(n * 100) / 100;
    return (Object.is(r, -0) ? 0 : r).toString();
  }
  function serializePath(segs) {
    const parts = [];
    for (const s of segs) {
      switch (s.c) {
        case "M":
          parts.push(`M${fmt(s.x)} ${fmt(s.y)}`);
          break;
        case "L":
          parts.push(`L${fmt(s.x)} ${fmt(s.y)}`);
          break;
        case "C":
          parts.push(`C${fmt(s.x1)} ${fmt(s.y1)} ${fmt(s.x2)} ${fmt(s.y2)} ${fmt(s.x)} ${fmt(s.y)}`);
          break;
        case "Q":
          parts.push(`Q${fmt(s.x1)} ${fmt(s.y1)} ${fmt(s.x)} ${fmt(s.y)}`);
          break;
        case "A":
          parts.push(`A${fmt(s.rx)} ${fmt(s.ry)} ${fmt(s.rot)} ${s.large} ${s.sweep} ${fmt(s.x)} ${fmt(s.y)}`);
          break;
        case "Z":
          parts.push("Z");
          break;
      }
    }
    return parts.join("");
  }
  function sampleArc(x0, y0, s, out) {
    let { rx, ry } = s;
    const { x, y } = s;
    if (rx === 0 || ry === 0 || x0 === x && y0 === y) {
      out.push([x, y]);
      return;
    }
    const phi = s.rot * Math.PI / 180;
    const cos = Math.cos(phi), sin = Math.sin(phi);
    const dx = (x0 - x) / 2, dy = (y0 - y) / 2;
    const x1p = cos * dx + sin * dy, y1p = -sin * dx + cos * dy;
    rx = Math.abs(rx);
    ry = Math.abs(ry);
    const lambda = x1p * x1p / (rx * rx) + y1p * y1p / (ry * ry);
    if (lambda > 1) {
      const k = Math.sqrt(lambda);
      rx *= k;
      ry *= k;
    }
    const num2 = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
    const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
    let coef = Math.sqrt(Math.max(0, num2 / den));
    if (s.large === s.sweep) coef = -coef;
    const cxp = coef * rx * y1p / ry, cyp = -coef * ry * x1p / rx;
    const cx = cos * cxp - sin * cyp + (x0 + x) / 2;
    const cy = sin * cxp + cos * cyp + (y0 + y) / 2;
    const ang = (ux, uy, vx2, vy2) => Math.atan2(ux * vy2 - uy * vx2, ux * vx2 + uy * vy2);
    const t1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
    let dt = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
    if (!s.sweep && dt > 0) dt -= 2 * Math.PI;
    if (s.sweep && dt < 0) dt += 2 * Math.PI;
    const step = 2 * Math.acos(Math.max(-1, 1 - FLATNESS / Math.max(rx, ry)));
    const steps = Math.min(256, Math.max(4, Math.ceil(Math.abs(dt) / step)));
    for (let k = 1; k <= steps; k++) {
      const t = t1 + dt * k / steps;
      const ex = rx * Math.cos(t), ey = ry * Math.sin(t);
      out.push([cos * ex - sin * ey + cx, sin * ex + cos * ey + cy]);
    }
  }
  var FLATNESS = 0.02;
  function flattenPath(segs) {
    const polys = [];
    let cur = [];
    let px = 0, py = 0;
    for (const s of segs) {
      switch (s.c) {
        case "M":
          if (cur.length) polys.push(cur);
          cur = [[s.x, s.y]];
          px = s.x;
          py = s.y;
          break;
        case "L":
          cur.push([s.x, s.y]);
          px = s.x;
          py = s.y;
          break;
        case "C": {
          const m = Math.max(Math.hypot(px - 2 * s.x1 + s.x2, py - 2 * s.y1 + s.y2), Math.hypot(s.x1 - 2 * s.x2 + s.x, s.y1 - 2 * s.y2 + s.y));
          const n = Math.min(128, Math.max(2, Math.ceil(Math.sqrt(0.75 * m / FLATNESS))));
          for (let k = 1; k <= n; k++) {
            const t = k / n, u = 1 - t;
            cur.push([
              u * u * u * px + 3 * u * u * t * s.x1 + 3 * u * t * t * s.x2 + t * t * t * s.x,
              u * u * u * py + 3 * u * u * t * s.y1 + 3 * u * t * t * s.y2 + t * t * t * s.y
            ]);
          }
          px = s.x;
          py = s.y;
          break;
        }
        case "Q": {
          const n = Math.min(128, Math.max(2, Math.ceil(Math.sqrt(0.25 * Math.hypot(px - 2 * s.x1 + s.x, py - 2 * s.y1 + s.y) / FLATNESS))));
          for (let k = 1; k <= n; k++) {
            const t = k / n, u = 1 - t;
            cur.push([u * u * px + 2 * u * t * s.x1 + t * t * s.x, u * u * py + 2 * u * t * s.y1 + t * t * s.y]);
          }
          px = s.x;
          py = s.y;
          break;
        }
        case "A":
          sampleArc(px, py, s, cur);
          px = s.x;
          py = s.y;
          break;
        case "Z":
          if (cur.length) {
            polys.push(cur);
            px = cur[0][0];
            py = cur[0][1];
          }
          cur = [];
          break;
      }
    }
    if (cur.length) polys.push(cur);
    return polys.filter((p) => p.length >= 3);
  }
  function winding(polys, x, y) {
    let w = 0;
    for (const poly of polys) {
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i];
        const [xj, yj] = poly[j];
        if (yj <= y) {
          if (yi > y && (xi - xj) * (y - yj) - (x - xj) * (yi - yj) > 0) w++;
        } else if (yi <= y && (xi - xj) * (y - yj) - (x - xj) * (yi - yj) < 0) w--;
      }
    }
    return w;
  }
  function isInside(polys, x, y) {
    return winding(polys, x, y) !== 0;
  }
  var EdgeBands = class {
    constructor(polys) {
      /** xj, yj, xi, yi per edge, in the order `winding` visits them. */
      __publicField(this, "e");
      __publicField(this, "start");
      __publicField(this, "items");
      __publicField(this, "y0");
      __publicField(this, "inv");
      __publicField(this, "n");
      __publicField(this, "hitX", new Float64Array(16));
      __publicField(this, "hitDir", new Int8Array(16));
      let count = 0;
      for (const poly of polys) count += poly.length;
      const e = this.e = new Float64Array(4 * count);
      let k = 0, lo = Infinity, hi = -Infinity, climb = 0;
      for (const poly of polys) {
        for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
          const yj = poly[j][1], yi = poly[i][1];
          e[k] = poly[j][0];
          e[k + 1] = yj;
          e[k + 2] = poly[i][0];
          e[k + 3] = yi;
          k += 4;
          if (yj < lo) lo = yj;
          if (yj > hi) hi = yj;
          climb += Math.abs(yi - yj);
        }
      }
      const tall = climb > 0 ? Math.floor(3 * count * (hi - lo) / climb) : Infinity;
      const n = this.n = Math.max(1, Math.min(512, Math.ceil(count / 4), tall));
      this.y0 = count ? lo : 0;
      this.inv = hi > lo ? n / (hi - lo) : 0;
      const start = this.start = new Int32Array(n + 1);
      for (k = 0; k < e.length; k += 4) {
        const a = this.band(Math.min(e[k + 1], e[k + 3])), b = this.band(Math.max(e[k + 1], e[k + 3]));
        for (let q = a; q <= b; q++) start[q + 1]++;
      }
      for (let q = 0; q < n; q++) start[q + 1] += start[q];
      const items = this.items = new Int32Array(start[n]);
      const next = start.slice(0, n);
      for (k = 0; k < e.length; k += 4) {
        const a = this.band(Math.min(e[k + 1], e[k + 3])), b = this.band(Math.max(e[k + 1], e[k + 3]));
        for (let q = a; q <= b; q++) items[next[q]++] = k;
      }
    }
    /** Monotonic in y, so an edge is listed in the band of every y between its ends. */
    band(y) {
      const q = Math.floor((y - this.y0) * this.inv);
      return q >= this.n ? this.n - 1 : q > 0 ? q : 0;
    }
    /** Same as `winding(polys, x, y)`. */
    winding(x, y) {
      const { e, items } = this;
      const b = this.band(y);
      let w = 0;
      for (let q = this.start[b], end = this.start[b + 1]; q < end; q++) {
        const k = items[q];
        const xj = e[k], yj = e[k + 1], xi = e[k + 2], yi = e[k + 3];
        if (yj <= y) {
          if (yi > y && (xi - xj) * (y - yj) - (x - xj) * (yi - yj) > 0) w++;
        } else if (yi <= y && (xi - xj) * (y - yj) - (x - xj) * (yi - yj) < 0) w--;
      }
      return w;
    }
    /** The row's crossings, sorted by x, left in hitX and hitDir. Returns how many. */
    crossings(y) {
      const { e, items } = this;
      const b = this.band(y);
      const end = this.start[b + 1];
      if (end - this.start[b] > this.hitX.length) {
        this.hitX = new Float64Array(2 * (end - this.start[b]));
        this.hitDir = new Int8Array(this.hitX.length);
      }
      const hx = this.hitX, hd = this.hitDir;
      let n = 0;
      for (let q = this.start[b]; q < end; q++) {
        const k = items[q];
        const xj = e[k], yj = e[k + 1], xi = e[k + 2], yi = e[k + 3];
        let dir = 0;
        if (yj <= y && yi > y) dir = 1;
        else if (yi <= y && yj > y) dir = -1;
        else continue;
        const x = xj + (y - yj) * (xi - xj) / (yi - yj);
        let m = n++;
        for (; m > 0 && hx[m - 1] > x; m--) {
          hx[m] = hx[m - 1];
          hd[m] = hd[m - 1];
        }
        hx[m] = x;
        hd[m] = dir;
      }
      return n;
    }
    /** Same as `insideRow(polys, y, xs, out)`. */
    insideRow(y, xs, out) {
      const n = this.crossings(y);
      const hx = this.hitX, hd = this.hitDir;
      let w = 0, h = 0;
      for (let k = 0; k < xs.length; k++) {
        while (h < n && hx[h] < xs[k]) w += hd[h++];
        out[k] = w !== 0 ? 1 : 0;
      }
    }
    /** One flag of `insideRow`: what it reports for a row at `y` with `x` among its points. */
    insideRowAt(x, y) {
      const n = this.crossings(y);
      let w = 0;
      for (let h = 0; h < n && this.hitX[h] < x; h++) w += this.hitDir[h];
      return w !== 0;
    }
  };
  var bands = /* @__PURE__ */ new WeakMap();
  function edgeBands(polys) {
    let index = bands.get(polys);
    if (!index) bands.set(polys, index = new EdgeBands(polys));
    return index;
  }
  function bounds(polys) {
    const b = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
    for (const p of polys) for (let k = 0; k < p.length; k++) {
      const x = p[k][0], y = p[k][1];
      if (x < b.minX) b.minX = x;
      if (y < b.minY) b.minY = y;
      if (x > b.maxX) b.maxX = x;
      if (y > b.maxY) b.maxY = y;
    }
    return b;
  }
  function filledArea(polys, b = bounds(polys)) {
    let n = 0;
    const xs = [];
    for (let x = Math.floor(b.minX) + 0.5; x < b.maxX; x += 1) xs.push(x);
    const row = new Uint8Array(xs.length);
    const index = edgeBands(polys);
    for (let y = Math.floor(b.minY) + 0.5; y < b.maxY; y += 1) {
      index.insideRow(y, xs, row);
      for (const v of row) n += v;
    }
    return n;
  }
  function splitSubpaths(segs) {
    var _a;
    const out = [];
    for (const s of segs) {
      if (s.c === "M") out.push([]);
      (_a = out[out.length - 1]) == null ? void 0 : _a.push(s);
    }
    return out;
  }

  // ../moodbots/packages/core/src/validate.ts
  var EYE_W = 4;
  var EYE_H = 11;
  var GAZE_X = 1.5;
  var GAZE_Y = 1.1;
  var HAPPY_ARC = { halfWidth: 0.72, base: 0.1, peak: 0.42, stroke: 0.6 };
  function eyeOutline(cx, cy, scale, margin) {
    const hw = EYE_W * scale / 2 + margin;
    const hh = EYE_H * scale / 2 + margin;
    const pts = [];
    const straight = hh - hw;
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2;
      const x = Math.cos(a) * hw;
      const y = Math.sin(a) * hw + Math.sign(Math.sin(a)) * Math.max(0, straight);
      pts.push([cx + x, cy + y]);
    }
    for (const f of [-0.5, 0, 0.5]) {
      pts.push([cx - hw, cy + f * straight], [cx + hw, cy + f * straight]);
    }
    pts.push([cx, cy]);
    return pts;
  }
  function drawnEyeOutline(cx, cy, scale, margin) {
    const pts = eyeOutline(cx, cy, scale, margin);
    const w = EYE_W * scale, h = EYE_H * scale;
    const x0 = cx - HAPPY_ARC.halfWidth * w, x1 = cx + HAPPY_ARC.halfWidth * w;
    const yb = cy + HAPPY_ARC.base * h, yc = cy - HAPPY_ARC.peak * h;
    const r = HAPPY_ARC.stroke * w / 2 + margin;
    for (let i = 0; i <= 8; i++) {
      const t = i / 8, m = 1 - t;
      const x = m * m * x0 + 2 * m * t * cx + t * t * x1;
      const y = (m * m + t * t) * yb + 2 * m * t * yc;
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * Math.PI * 2;
        pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
      }
    }
    return pts;
  }
  function eyeCenters(eyes) {
    return [[eyes.x - eyes.spacing / 2, eyes.y], [eyes.x + eyes.spacing / 2, eyes.y]];
  }
  function drawnEyesFit(polys, eyes, dx, dy, margin) {
    const index = edgeBands(polys);
    for (const [cx, cy] of eyeCenters(eyes)) {
      for (const [x, y] of drawnEyeOutline(cx + dx, cy + dy, eyes.scale, margin)) {
        if (index.winding(x, y) === 0) return [x, y];
      }
    }
    return null;
  }
  function analyzeBody(path, bounded = true) {
    const segs = parsePath(path, bounded);
    const polys = flattenPath(segs);
    const b = bounds(polys);
    const whole = edgeBands(polys);
    const holes = [];
    const subpaths = [];
    for (const sub of splitSubpaths(segs)) {
      const own = flattenPath(sub);
      if (!own.length) continue;
      const ob = bounds(own);
      let inside = 0, cut = 0;
      let probe = null, cutProbe = null;
      const step = (ob.maxX - ob.minX) * (ob.maxY - ob.minY) < 900 ? 0.5 : 1;
      const alone = own.length === polys.length;
      const xs = [];
      for (let x = Math.floor(ob.minX) + step / 2; x < ob.maxX; x += step) xs.push(x);
      const mine = new Uint8Array(xs.length), all = new Uint8Array(xs.length);
      const self = edgeBands(own);
      for (let y = Math.floor(ob.minY) + step / 2; y < ob.maxY; y += step) {
        self.insideRow(y, xs, mine);
        if (!alone) whole.insideRow(y, xs, all);
        for (let k = 0; k < xs.length; k++) {
          if (!mine[k]) continue;
          inside++;
          probe != null ? probe : probe = [xs[k], y];
          if (!alone && !all[k]) {
            cut++;
            cutProbe != null ? cutProbe : cutProbe = [xs[k], y];
          }
        }
      }
      cut *= step * step * 4;
      inside *= step * step * 4;
      const d = serializePath(sub);
      const hole = inside > 0 && cut / inside > 0.6;
      if (hole) holes.push({ d, area: Math.round(cut / 4) });
      subpaths.push({ d, polys: own, hole, probe: hole ? cutProbe : probe });
    }
    return { polys, bounds: b, area: filledArea(polys, b), holes, subpaths };
  }

  // ../moodbots/packages/core/src/dom/materials/shape.ts
  function halfDepth(shape) {
    return "radius" in shape ? shape.radius : Math.max(0.5, ...shape.parts.map((part) => part.depth / 2));
  }

  // ../moodbots/packages/core/src/dom/materials/socket.ts
  var SOCKET_PAD = 3.8;

  // ../moodbots/packages/core/src/dom/fluffy/mesh.ts
  var isCapsule = (shape) => "radius" in shape;
  var STEP = 1.05;
  var PAD = 3 * STEP;
  var ROOT_PASSES = 8;
  var ROOT_DENSITY = 3.3;
  var SOCKET_LEVELS = 2;
  function emptyGrid(shape) {
    const b = shape.bounds, half = halfDepth(shape);
    const nx = Math.ceil((b.maxX - b.minX + 2 * PAD) / STEP) + 1;
    const ny = Math.ceil((b.maxY - b.minY + 2 * PAD) / STEP) + 1;
    const nz = Math.ceil((2 * half + 2 * PAD) / STEP) + 1;
    return { x0: b.minX - PAD, y0: b.minY - PAD, z0: -half - PAD, nx, ny, nz, field: new Float32Array(nx * ny * nz).fill(-1e3) };
  }
  function addCapsule(g, { bounds: bounds2, radius }) {
    const halfStem = bounds2.maxY - radius;
    for (let j = 0; j < g.ny; j++) {
      const dy = Math.max(0, Math.abs(g.y0 + j * STEP) - halfStem);
      for (let i = 0; i < g.nx; i++) {
        const radial = (g.x0 + i * STEP) ** 2 + dy ** 2;
        for (let k = 0; k < g.nz; k++) g.field[i + j * g.nx + k * g.nx * g.ny] = radius - Math.sqrt(radial + (g.z0 + k * STEP) ** 2);
      }
    }
  }
  function addPart(g, part) {
    const { field, nx } = g, plane = nx * g.ny;
    const rounded = part.kind === "inflate" && part.rxy > 0 && part.rz > 0;
    const distances = new EdgeIndex(part.polys, part.bounds).distances({ x0: g.x0, y0: g.y0, step: STEP, nx, ny: g.ny });
    const outline = edgeBands(part.polys);
    const zAt = Float64Array.from({ length: g.nz }, (_, k) => Math.abs(g.z0 + k * STEP));
    const topAt = rounded ? zAt.map((z) => Math.max(0, (z - part.depth / 2 + part.rz) / part.rz)) : null;
    const scale = Math.min(part.rxy, part.rz);
    for (let j = 0; j < g.ny; j++) {
      const y = g.y0 + j * STEP;
      for (let i = 0; i < nx; i++) {
        const x = g.x0 + i * STEP;
        const inside = outline.winding(x, y) !== 0;
        const sd = inside ? distances[i + j * nx] : -distances[i + j * nx];
        const h = part.kind === "inflate" || !inside ? 0 : part.height(x, y);
        const side = rounded ? Math.max(0, (part.rxy - sd) / part.rxy) : 0;
        for (let k = 0; k < g.nz; k++) {
          let d;
          if (topAt) {
            const top = topAt[k];
            d = (1 - (side === 0 ? top : top === 0 ? side : Math.hypot(side, top))) * scale;
          } else d = Math.min(sd, Math.max(0.55, h) - zAt[k]);
          const at = i + j * nx + k * plane;
          if (d > field[at]) field[at] = d;
        }
      }
    }
  }
  function surfaceNets(g) {
    const { field, nx, ny, nz } = g, plane = nx * ny;
    const corners2 = [0, 1, nx, nx + 1, plane, plane + 1, plane + nx, plane + nx + 1];
    const strides = [1, nx, plane];
    const ids = new Int32Array(field.length).fill(-1);
    const vertices = [], indices = [], turned = [];
    for (let k = 1; k < nz - 2; k++) for (let j = 1; j < ny - 2; j++) for (let i = 1; i < nx - 2; i++) {
      const cell = i + j * nx + k * plane, inside = field[cell] > 0;
      let crossed = false;
      for (let c = 1; c < 8 && !crossed; c++) crossed = field[cell + corners2[c]] > 0 !== inside;
      if (!crossed) continue;
      let sx = 0, sy = 0, sz = 0, count = 0, gx = 0, gy = 0, gz = 0;
      for (let c = 0; c < 8; c++) {
        const a = cell + corners2[c];
        for (let axis = 0; axis < 3; axis++) {
          if (c & 1 << axis) continue;
          const other = a + strides[axis];
          if (field[a] > 0 === field[other] > 0) continue;
          const t = field[a] / (field[a] - field[other]);
          sx += (c & 1) + (axis === 0 ? t : 0);
          sy += (c >> 1 & 1) + (axis === 1 ? t : 0);
          sz += (c >> 2 & 1) + (axis === 2 ? t : 0);
          gx += (field[a - 1] - field[a + 1]) * (1 - t) + (field[other - 1] - field[other + 1]) * t;
          gy += (field[a - nx] - field[a + nx]) * (1 - t) + (field[other - nx] - field[other + nx]) * t;
          gz += (field[a - plane] - field[a + plane]) * (1 - t) + (field[other - plane] - field[other + plane]) * t;
          count++;
        }
      }
      const norm = Math.hypot(gx, gy, gz) || 1;
      const id = vertices.length / 6;
      ids[cell] = id;
      vertices.push(g.x0 + (i + sx / count) * STEP, g.y0 + (j + sy / count) * STEP, g.z0 + (k + sz / count) * STEP, gx / norm, gy / norm, gz / norm);
      for (let axis = 0; axis < 3; axis++) {
        if (field[cell + strides[axis]] > 0 === inside) continue;
        const u = strides[(axis + 1) % 3], v = strides[(axis + 2) % 3];
        const p = ids[cell - u], q = ids[cell - u - v], r = ids[cell - v];
        if (Math.min(p, q, r) < 0) continue;
        if (!inside) turned.push(indices.length, indices.length + 3);
        indices.push(id, p, q, id, q, r);
      }
    }
    return { vertices, indices, turned };
  }
  function wind(indices, turned) {
    for (const t of turned) {
      const b = indices[t + 1];
      indices[t + 1] = indices[t + 2];
      indices[t + 2] = b;
    }
  }
  function fieldAt(g, x, y, z) {
    const fx = Math.min(g.nx - 1.001, Math.max(0, (x - g.x0) / STEP));
    const fy = Math.min(g.ny - 1.001, Math.max(0, (y - g.y0) / STEP));
    const fz = Math.min(g.nz - 1.001, Math.max(0, (z - g.z0) / STEP));
    const i = Math.floor(fx), j = Math.floor(fy), k = Math.floor(fz), u = fx - i, v = fy - j, w = fz - k;
    const f = g.field, plane = g.nx * g.ny, at = i + j * g.nx + k * plane;
    const a = f[at] * (1 - u) + f[at + 1] * u, b = f[at + g.nx] * (1 - u) + f[at + g.nx + 1] * u;
    const c = f[at + plane] * (1 - u) + f[at + plane + 1] * u, d = f[at + plane + g.nx] * (1 - u) + f[at + plane + g.nx + 1] * u;
    return (a * (1 - v) + b * v) * (1 - w) + (c * (1 - v) + d * v) * w;
  }
  function mergeMesh(g, vertices, indices, cell) {
    const count = vertices.length / 6;
    const across = Math.ceil(g.nx * STEP / cell) + 1, down = Math.ceil(g.ny * STEP / cell) + 1;
    const ids = new Int32Array(count), known = /* @__PURE__ */ new Map();
    const sums = [];
    for (let i = 0; i < count; i++) {
      const o = 6 * i, nx = vertices[o + 3], ny = vertices[o + 4], nz = vertices[o + 5];
      const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
      const facing = ax >= ay && ax >= az ? nx > 0 ? 0 : 1 : ay >= az ? ny > 0 ? 2 : 3 : nz > 0 ? 4 : 5;
      const at = Math.floor((vertices[o] - g.x0) / cell) + across * (Math.floor((vertices[o + 1] - g.y0) / cell) + down * Math.floor((vertices[o + 2] - g.z0) / cell));
      const key = at * 6 + facing;
      let id = known.get(key);
      if (id === void 0) {
        id = sums.length / 7;
        known.set(key, id);
        sums.push(0, 0, 0, 0, 0, 0, 0);
      }
      ids[i] = id;
      for (let k = 0; k < 6; k++) sums[7 * id + k] += vertices[o + k];
      sums[7 * id + 6]++;
    }
    const total = sums.length / 7, half = STEP / 2;
    const merged = [];
    for (let id = 0; id < total; id++) {
      const n = sums[7 * id + 6];
      let x = sums[7 * id] / n, y = sums[7 * id + 1] / n, z = sums[7 * id + 2] / n;
      let nx = sums[7 * id + 3], ny = sums[7 * id + 4], nz = sums[7 * id + 5];
      const length = Math.hypot(nx, ny, nz) || 1;
      nx /= length, ny /= length, nz /= length;
      for (let pass = 0; pass < 2; pass++) {
        const slope = (fieldAt(g, x - nx * half, y - ny * half, z - nz * half) - fieldAt(g, x + nx * half, y + ny * half, z + nz * half)) / STEP;
        if (slope < 0.3) break;
        const out = Math.max(-cell / 2, Math.min(cell / 2, fieldAt(g, x, y, z) / slope));
        x += nx * out, y += ny * out, z += nz * out;
      }
      merged.push(x, y, z, nx, ny, nz);
    }
    const seen = /* @__PURE__ */ new Set(), triangles = [];
    for (let t = 0; t < indices.length; t += 3) {
      const a = ids[indices[t]], b = ids[indices[t + 1]], c = ids[indices[t + 2]];
      if (a === b || b === c || a === c) continue;
      const low = Math.min(a, b, c), high = Math.max(a, b, c);
      const key = (low * total + (a + b + c - low - high)) * total + high;
      if (seen.has(key)) continue;
      seen.add(key);
      triangles.push(a, b, c);
    }
    return { vertices: merged, indices: triangles };
  }
  function randomFrom(seed) {
    return () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  }
  function scatterRoots(vertices, indices) {
    const random = randomFrom(51821);
    const perPass = 256, blockRoots = ROOT_PASSES * perPass;
    const blocks = [];
    let total = 0;
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i] * 6, b = indices[i + 1] * 6, c = indices[i + 2] * 6;
      const abx = vertices[b] - vertices[a], aby = vertices[b + 1] - vertices[a + 1], abz = vertices[b + 2] - vertices[a + 2];
      const acx = vertices[c] - vertices[a], acy = vertices[c + 1] - vertices[a + 1], acz = vertices[c + 2] - vertices[a + 2];
      const area = 0.5 * Math.hypot(aby * acz - abz * acy, abz * acx - abx * acz, abx * acy - aby * acx);
      const count = Math.floor(area * ROOT_DENSITY + random());
      for (let n = 0; n < count; n++) {
        const u = Math.sqrt(random()), v = u * random();
        const local = total++ % blockRoots;
        if (local === 0) blocks.push(new Float32Array(blockRoots * 8));
        const block = blocks[blocks.length - 1];
        const at2 = (local % ROOT_PASSES * perPass + Math.floor(local / ROOT_PASSES)) * 8;
        for (let k = 0; k < 6; k++) block[at2 + k] = (1 - u) * vertices[a + k] + (u - v) * vertices[b + k] + v * vertices[c + k];
        block[at2 + 6] = random();
        block[at2 + 7] = random();
      }
    }
    const passes = new Float32Array(total * 8);
    let at = 0;
    for (let pass = 0; pass < ROOT_PASSES; pass++) {
      const start = pass * perPass * 8;
      for (let i = 0; i < blocks.length; i++) {
        const count = Math.min(perPass, Math.ceil((total - i * blockRoots - pass) / ROOT_PASSES));
        passes.set(blocks[i].subarray(start, start + count * 8), at);
        at += count * 8;
      }
    }
    return passes;
  }
  function refineSockets(vertices, indices, vol, cell) {
    const pad = SOCKET_PAD + 2 * cell;
    const reachX = vol.eyeScale * (EYE_W * (HAPPY_ARC.halfWidth + HAPPY_ARC.stroke / 2) + GAZE_X) + pad;
    const reachY = vol.eyeScale * (EYE_H / 2 + GAZE_Y) + pad;
    const refined = [];
    const midpoints = /* @__PURE__ */ new Map();
    const midpoint = (a, b) => {
      const key = Math.min(a, b) * 2 ** 26 + Math.max(a, b);
      let id = midpoints.get(key);
      if (id === void 0) {
        id = vertices.length / 6;
        for (let k = 0; k < 6; k++) vertices.push((vertices[6 * a + k] + vertices[6 * b + k]) / 2);
        midpoints.set(key, id);
      }
      return id;
    };
    const split = (a, b, c, level) => {
      if (level === 0) {
        refined.push(a, b, c);
        return;
      }
      const ab = midpoint(a, b), bc = midpoint(b, c), ca = midpoint(c, a);
      split(a, ab, ca, level - 1);
      split(ab, b, bc, level - 1);
      split(ca, bc, c, level - 1);
      split(ab, bc, ca, level - 1);
    };
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i], x = vertices[6 * a], y = vertices[6 * a + 1], z = vertices[6 * a + 2];
      const near = z >= -2 * STEP && vol.eyePlanes.some((eye) => Math.abs(eye.x - x) <= reachX && Math.abs(eye.y - y) <= reachY);
      split(a, indices[i + 1], indices[i + 2], near ? SOCKET_LEVELS : 0);
    }
    return refined;
  }
  function buildMesh(shape, options = {}) {
    var _a;
    const cell = Math.max(STEP, (_a = options.cell) != null ? _a : STEP);
    const grid = emptyGrid(shape);
    if (isCapsule(shape)) addCapsule(grid, shape);
    else for (const part of shape.parts) addPart(grid, part);
    const full = surfaceNets(grid);
    const roots = options.roots === false ? new Float32Array(0) : scatterRoots(full.vertices, full.indices);
    wind(full.indices, full.turned);
    const { vertices, indices } = cell > STEP ? mergeMesh(grid, full.vertices, full.indices, cell) : full;
    const coarse = { start: 0, count: indices.length };
    if (isCapsule(shape) || options.sockets === false) return { vertices: new Float32Array(vertices), indices: new Uint32Array(indices), coarse, fine: coarse, roots };
    const refined = refineSockets(vertices, indices, shape, cell);
    const all = new Uint32Array(indices.length + refined.length);
    all.set(indices);
    all.set(refined, indices.length);
    return { vertices: new Float32Array(vertices), indices: all, coarse, fine: { start: indices.length, count: refined.length }, roots };
  }

  // ../moodbots/packages/core/src/contour.ts
  var RUN = 8;
  var runsOf = (nx) => Math.ceil((nx - 1) / RUN);
  function runRange(values, nx, ny) {
    const runs = runsOf(nx);
    const lo = new Float64Array(runs * ny), hi = new Float64Array(runs * ny);
    for (let j = 0; j < ny; j++) {
      for (let r = 0; r < runs; r++) {
        let a = Infinity, b = -Infinity;
        for (let k = j * nx + r * RUN, end = j * nx + Math.min(nx - 1, (r + 1) * RUN); k <= end; k++) {
          const v = values[k];
          if (v < a) a = v;
          if (v > b) b = v;
        }
        lo[j * runs + r] = a;
        hi[j * runs + r] = b;
      }
    }
    const min = new Float64Array(runs * Math.max(0, ny - 1)), max = new Float64Array(min.length);
    for (let k = 0; k < min.length; k++) {
      min[k] = Math.min(lo[k], lo[k + runs]);
      max[k] = Math.max(hi[k], hi[k + runs]);
    }
    return { min, max };
  }
  var linkA = new Int32Array(0);
  var linkB = new Int32Array(0);
  var passed = new Uint8Array(0);
  var order = new Int32Array(256);
  var traced = new Float64Array(1024);
  var ends = new Int32Array(16);
  function trace(field, level, flat) {
    const { values, nx, ny, x0, y0, step } = field;
    if (linkA.length < 2 * nx * ny) {
      linkA = new Int32Array(2 * nx * ny).fill(-1);
      linkB = new Int32Array(2 * nx * ny).fill(-1);
      passed = new Uint8Array(2 * nx * ny);
    }
    const a = linkA, b = linkB;
    let count = 0;
    const join = (p, q) => {
      if (a[p] < 0) {
        if (count === order.length) {
          const grown = new Int32Array(2 * count);
          grown.set(order);
          order = grown;
        }
        order[count++] = p;
        a[p] = q;
      } else b[p] = q;
    };
    const link = (p, q) => {
      join(p, q);
      join(q, p);
    };
    const runs = runsOf(nx);
    for (let j = 0; j < ny - 1; j++) {
      const row = j * nx;
      for (let r = 0; r < runs; r++) {
        if (flat && flat[j * runs + r]) continue;
        let i = r * RUN;
        const end = Math.min(nx - 1, i + RUN);
        let tl = values[row + i] - level >= 0, bl = values[row + nx + i] - level >= 0;
        for (; i < end; i++) {
          const tr = values[row + i + 1] - level >= 0, br = values[row + nx + i + 1] - level >= 0;
          if (tl !== tr || tr !== br || br !== bl) {
            const top = 2 * (row + i), bottom = 2 * (row + nx + i), left = top + 1, right = top + 3;
            if (tl === br && tr === bl) {
              const center = (values[row + i] - level + (values[row + i + 1] - level) + (values[row + nx + i + 1] - level) + (values[row + nx + i] - level)) / 4 >= 0;
              if (tl === center) {
                link(top, right);
                link(bottom, left);
              } else {
                link(left, top);
                link(right, bottom);
              }
            } else if (tl !== tr) link(top, tr !== br ? right : br !== bl ? bottom : left);
            else if (tr !== br) link(right, br !== bl ? bottom : left);
            else link(bottom, left);
          }
          tl = tr;
          bl = br;
        }
      }
    }
    if (traced.length < 2 * count) traced = new Float64Array(4 * count);
    const xy = traced;
    let n = 0, loops = 0;
    for (let k = 0; k < count; k++) {
      if (passed[order[k]]) continue;
      let prev = -1, cur = order[k];
      while (!passed[cur]) {
        passed[cur] = 1;
        const idx = cur >> 1, i = idx % nx, j = (idx - i) / nx;
        const v = values[idx] - level;
        if (cur & 1) {
          const t = v / (v - (values[idx + nx] - level));
          xy[n++] = x0 + i * step;
          xy[n++] = y0 + (j + t) * step;
        } else {
          const t = v / (v - (values[idx + 1] - level));
          xy[n++] = x0 + (i + t) * step;
          xy[n++] = y0 + j * step;
        }
        let next = a[cur];
        if (next === prev || passed[next]) {
          next = b[cur];
          if (next < 0 || next === prev || passed[next]) break;
        }
        prev = cur;
        cur = next;
      }
      if (loops === ends.length) {
        const grown = new Int32Array(2 * loops);
        grown.set(ends);
        ends = grown;
      }
      ends[loops++] = n;
    }
    for (let k = 0; k < count; k++) {
      a[order[k]] = b[order[k]] = -1;
      passed[order[k]] = 0;
    }
    return loops;
  }
  function pointsOf(xy, start, end, keep) {
    const loop = [];
    for (let k = start; k < end; k += 2) if (!keep || keep[k - start >> 1]) loop.push([xy[k], xy[k + 1]]);
    return loop;
  }
  function contourOutlines(field, level, tolerance, flat) {
    const loops = [];
    for (let k = 0, n = trace(field, level, flat), start = 0; k < n; start = ends[k++]) {
      const points = ends[k] - start >> 1;
      if (points < 3) continue;
      if (points <= 8) {
        loops.push(pointsOf(traced, start, ends[k]));
        continue;
      }
      const keep = simplify(traced, start, points, tolerance);
      let kept2 = 0;
      for (let q = 0; q < points; q++) kept2 += keep[q];
      if (kept2 >= 3) loops.push(pointsOf(traced, start, ends[k], keep));
    }
    return loops;
  }
  var CLEAR = 1e-9;
  var kept = new Uint8Array(256);
  var chains = new Int32Array(64);
  function simplify(xy, start, n, tolerance) {
    if (kept.length < n) kept = new Uint8Array(2 * n);
    const keep = kept.fill(0, 0, n);
    const x0 = xy[start], y0 = xy[start + 1];
    let far = 0, top = -1, next = -1;
    for (let k = 1; k < n; k++) {
      const dx = xy[start + 2 * k] - x0, dy = xy[start + 2 * k + 1] - y0, d = dx * dx + dy * dy;
      if (d > top) {
        next = top;
        top = d;
        far = k;
      } else if (d > next) next = d;
    }
    if (next >= top * (1 - CLEAR)) {
      let best = -1;
      far = 0;
      for (let k = 1; k < n; k++) {
        const d = Math.hypot(xy[start + 2 * k] - x0, xy[start + 2 * k + 1] - y0);
        if (d > best) {
          best = d;
          far = k;
        }
      }
    }
    keep[0] = keep[far] = 1;
    let open = 0;
    chains[open++] = 0;
    chains[open++] = far;
    chains[open++] = far;
    chains[open++] = n;
    while (open) {
      const e = chains[--open], s = chains[--open];
      const ax = xy[start + 2 * s], ay = xy[start + 2 * s + 1];
      const dx = xy[start + 2 * (e % n)] - ax, dy = xy[start + 2 * (e % n) + 1] - ay;
      let idx = -1, lead = -1, second = -1;
      for (let k = s + 1; k < e; k++) {
        const d = Math.abs(dx * (ay - xy[start + 2 * k + 1]) - dy * (ax - xy[start + 2 * k]));
        if (d > lead) {
          second = lead;
          lead = d;
          idx = k;
        } else if (d > second) second = d;
      }
      const bar = tolerance * Math.sqrt(dx * dx + dy * dy);
      if (lead <= bar * (1 - CLEAR) && bar > 0) idx = -1;
      else if (!(lead > bar * (1 + CLEAR) && second < lead * (1 - CLEAR))) {
        const len = Math.hypot(dx, dy);
        let max = tolerance;
        idx = -1;
        for (let k = s + 1; k < e; k++) {
          const px = xy[start + 2 * k], py = xy[start + 2 * k + 1];
          const d = len === 0 ? Math.hypot(px - ax, py - ay) : Math.abs(dx * (ay - py) - dy * (ax - px)) / len;
          if (d > max) {
            max = d;
            idx = k;
          }
        }
      }
      if (idx >= 0) {
        keep[idx] = 1;
        if (open + 4 > chains.length) {
          const grown = new Int32Array(2 * chains.length);
          grown.set(chains);
          chains = grown;
        }
        chains[open++] = s;
        chains[open++] = idx;
        chains[open++] = idx;
        chains[open++] = e;
      }
    }
    return keep;
  }
  function simplifiedLoop(xy, n, tolerance) {
    return n <= 8 ? pointsOf(xy, 0, 2 * n) : pointsOf(xy, 0, 2 * n, simplify(xy, 0, n, tolerance));
  }
  var UNIT = 100;
  var write = (k) => {
    const a = Math.abs(k), whole = Math.floor(a / UNIT), frac = a % UNIT;
    const f = frac === 0 ? "" : frac % 10 === 0 ? `.${frac / 10}` : frac < 10 ? `.0${frac}` : `.${frac}`;
    return (k < 0 ? "-" : "") + (whole || !f ? whole : "") + f;
  };
  var NEAR = 4096;
  var written = new Array(2 * NEAR + 1);
  var num = (k) => {
    var _a, _b;
    return Number.isInteger(k) && k >= -NEAR && k <= NEAR ? (_b = written[_a = k + NEAR]) != null ? _b : written[_a] = write(k) : write(k);
  };
  var CORNER = 0.6;
  var SAG = 0.1;
  var TAN_CORNER = Math.tan(CORNER);
  var snapped = new Float64Array(512);
  var corners = new Uint8Array(256);
  function loopsToPath(loops) {
    let d = "", cmd = "", last = "";
    const emit = (c, x, y) => {
      if (c !== cmd) {
        d += c;
        cmd = c;
        last = "";
      }
      for (let k = 0; k < 2; k++) {
        const t = num(k ? y : x);
        if (last && t[0] !== "-" && !(t[0] === "." && last.includes("."))) d += " ";
        d += t;
        last = t;
      }
    };
    for (const loop of loops) {
      const n = loop.length;
      if (snapped.length < 2 * n) {
        snapped = new Float64Array(4 * n);
        corners = new Uint8Array(2 * n);
      }
      const v = snapped, corner = corners;
      for (let k = 0; k < n; k++) {
        const p = loop[k], a = loop[(k + n - 1) % n], b = loop[(k + 1) % n];
        v[2 * k] = 2 * Math.round(p[0] * UNIT / 2);
        v[2 * k + 1] = 2 * Math.round(p[1] * UNIT / 2);
        const cross = (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]);
        const dot = (p[0] - a[0]) * (b[0] - p[0]) + (p[1] - a[1]) * (b[1] - p[1]);
        const turn = Math.abs(cross), steep = dot * TAN_CORNER;
        if (dot > 0 ? turn > steep * (1 + CLEAR) || turn >= steep * (1 - CLEAR) && Math.abs(Math.atan2(cross, dot)) > CORNER : Math.abs(Math.atan2(cross, dot)) > CORNER) {
          corner[k] = 1;
          continue;
        }
        const chord = (4 * SAG) ** 2 * ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2);
        corner[k] = turn * turn > chord * (1 + CLEAR) || turn * turn >= chord * (1 - CLEAR) && turn > 4 * SAG * Math.hypot(b[0] - a[0], b[1] - a[1]) ? 1 : 0;
      }
      let cx = (v[0] + v[2 * (1 % n)]) / 2, cy = (v[1] + v[2 * (1 % n) + 1]) / 2;
      emit("M", cx, cy);
      let smooth = false;
      for (let k = 1; k <= n; k++) {
        const at = 2 * (k % n), after = 2 * ((k + 1) % n);
        const px = v[at], py = v[at + 1];
        const mx = (px + v[after]) / 2, my = (py + v[after + 1]) / 2;
        if (corner[k % n]) {
          emit("l", px - cx, py - cy);
          cx = px;
          cy = py;
          if (k < n && !corner[(k + 1) % n]) {
            emit("l", mx - cx, my - cy);
            cx = mx;
            cy = my;
          }
          smooth = false;
        } else {
          if (smooth) emit("t", mx - cx, my - cy);
          else {
            emit("q", px - cx, py - cy);
            emit("q", mx - cx, my - cy);
          }
          cx = mx;
          cy = my;
          smooth = true;
        }
      }
      d += "Z";
      cmd = "Z";
      last = "";
    }
    return d;
  }

  // ../moodbots/packages/core/src/volume.ts
  var MAX_PART_DEPTH = 30;
  var EYE_BOOST = 1.45;
  var EYE_BOOST_PAD = 3;
  var MAX_X_SLICES = 40;
  var THIN = 4;
  var THIN_REACH = 5;
  var THIN_MARGIN = 2;
  var FINE_Z = 0.6;
  function insetAt(part, level) {
    const half = part.depth / 2;
    if (part.rxy <= 0 || part.rz <= 0 || level <= half - part.rz) return 0;
    if (level >= half) return part.rxy;
    const s = (level - (half - part.rz)) / part.rz;
    return part.rxy * (1 - Math.sqrt(Math.max(0, 1 - s * s)));
  }
  function surfaceZ(part, dist) {
    const half = part.depth / 2;
    if (part.rxy <= 0 || dist >= part.rxy) return half;
    const k = 1 - Math.max(0, dist) / part.rxy;
    return half - part.rz + Math.sqrt(Math.max(0, 1 - k * k)) * part.rz;
  }
  function partDepth(thickness, b, volume) {
    const long = Math.max(b.maxX - b.minX, b.maxY - b.minY);
    const raw = 0.8 * Math.max(thickness, Math.min(0.4 * long, 2.4 * thickness));
    return Math.min(MAX_PART_DEPTH, Math.max(3, raw)) * volume;
  }
  function crossings(polys, rows, s) {
    const out = [];
    const a = rows ? 1 : 0, b = rows ? 0 : 1;
    for (const poly of polys) {
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const p = poly[j], q = poly[i];
        if (p[a] <= s && q[a] > s || q[a] <= s && p[a] > s) out.push(p[b] + (s - p[a]) * (q[b] - p[b]) / (q[a] - p[a]));
      }
    }
    return out.sort((m, n) => m - n);
  }
  function revolveProfile(polys, rows, lo, hi, center) {
    const step = 0.2;
    const n = Math.max(2, Math.ceil((hi - lo) / step) + 1);
    const r = new Float64Array(n);
    let span = 0;
    const mids = [];
    for (let k = 0; k < n; k++) {
      const s = Math.min(hi - 0.01, Math.max(lo + 0.01, lo + k * step));
      const xs = crossings(polys, rows, s);
      if (xs.length === 0) continue;
      if (xs.length !== 2) return null;
      r[k] = (xs[1] - xs[0]) / 2;
      span = Math.max(span, xs[1] - xs[0]);
      mids.push((xs[0] + xs[1]) / 2);
    }
    const tol = Math.max(0.8, 0.04 * span);
    if (!mids.length || mids.some((m) => Math.abs(m - center) > tol)) return null;
    return { start: lo, step, r };
  }
  function radiusAt(p, s) {
    const t = (s - p.start) / p.step;
    if (t < 0 || t > p.r.length - 1) return 0;
    const k = Math.min(p.r.length - 2, Math.floor(t));
    return p.r[k] + (p.r[k + 1] - p.r[k]) * (t - k);
  }
  function surfaceHeight(s, x, y, sd) {
    if (s.kind === "inflate") return surfaceZ(s.fillet, sd);
    const p = s.profile;
    return s.kind === "revolve-x" ? s.v * Math.sqrt(Math.max(0, radiusAt(p, x) ** 2 - (y - s.axis) ** 2)) : s.v * Math.sqrt(Math.max(0, radiusAt(p, y) ** 2 - (x - s.axis) ** 2));
  }
  function revolveAxis(body) {
    const b = body.bounds;
    const outlines = body.subpaths.filter((s) => !s.hole);
    if (outlines.length < 2 || b.maxX - b.minX < 1.1 * (b.maxY - b.minY)) return null;
    const axis = (b.minY + b.maxY) / 2;
    for (const o of outlines) {
      const ob = bounds(o.polys);
      if (Math.abs((ob.minY + ob.maxY) / 2 - axis) > 1.5) return null;
    }
    let filled = 0, off = 0;
    const xs = [];
    for (let x = b.minX + 0.5; x < b.maxX; x += 1) xs.push(x);
    const top = new Uint8Array(xs.length), bottom = new Uint8Array(xs.length);
    const index = edgeBands(body.polys);
    for (let y = b.minY + 0.5; y < axis; y += 1) {
      index.insideRow(y, xs, top);
      index.insideRow(2 * axis - y, xs, bottom);
      for (let k = 0; k < xs.length; k++) {
        if (top[k] || bottom[k]) filled++;
        if (top[k] !== bottom[k]) off++;
      }
    }
    return filled > 0 && off / filled < 0.02 ? axis : null;
  }
  function sampleGrid(polys, b, step, index) {
    const pad = 1;
    const x0 = b.minX - pad, y0 = b.minY - pad;
    const nx = Math.ceil((b.maxX - b.minX + 2 * pad) / step) + 1;
    const ny = Math.ceil((b.maxY - b.minY + 2 * pad) / step) + 1;
    const sd = index.distances({ x0, y0, step, nx, ny }), inside = new Uint8Array(nx * ny);
    const xs = Array.from({ length: nx }, (_, i) => x0 + i * step);
    const row = new Uint8Array(nx);
    const rows = edgeBands(polys);
    for (let j = 0; j < ny; j++) {
      rows.insideRow(y0 + j * step, xs, row);
      inside.set(row, j * nx);
      for (let i = 0; i < nx; i++) if (!row[i]) sd[j * nx + i] = -sd[j * nx + i];
    }
    return { x0, y0, step, nx, ny, sd, h: new Float64Array(nx * ny), inside };
  }
  function gridThickness(polys, b, step, index) {
    const pad = 1;
    const nx = Math.ceil((b.maxX - b.minX + 2 * pad) / step) + 1;
    const ny = Math.ceil((b.maxY - b.minY + 2 * pad) / step) + 1;
    return 2 * index.widest({ x0: b.minX - pad, y0: b.minY - pad, step, nx, ny }, edgeBands(polys));
  }
  function sampleHeights(g, surface) {
    for (let j = 0; j < g.ny; j++) {
      const y = g.y0 + j * g.step;
      for (let i = 0; i < g.nx; i++) {
        const k = j * g.nx + i;
        if (g.inside[k]) g.h[k] = surfaceHeight(surface, g.x0 + i * g.step, y, g.sd[k]);
      }
    }
  }
  function loopBox(loops) {
    const b = bounds(loops);
    return { x: b.minX, y: b.minY, w: b.maxX - b.minX, h: b.maxY - b.minY };
  }
  function insetCuts(g, fillet) {
    const whole = { values: g.sd, nx: g.nx, ny: g.ny, x0: g.x0, y0: g.y0, step: g.step };
    const range = runRange(g.sd, g.nx, g.ny);
    const flat = new Uint8Array(range.min.length);
    return (level, box) => {
      const drop = insetAt(fillet, level);
      if (!box) {
        for (let k = 0; k < flat.length; k++) flat[k] = range.min[k] - drop >= 0 || range.max[k] - drop < 0 ? 1 : 0;
        return contourOutlines(whole, drop, 0.04, flat);
      }
      const i0 = Math.max(0, box.i0 - 1), i1 = Math.min(g.nx - 1, box.i1 + 1);
      const j0 = Math.max(0, box.j0 - 1), j1 = Math.min(g.ny - 1, box.j1 + 1);
      const nx = i1 - i0 + 1, ny = j1 - j0 + 1;
      const values = new Float64Array(nx * ny);
      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
          const sd = g.sd[(j + j0) * g.nx + i + i0];
          const v = Math.min(sd - drop, sd);
          values[j * nx + i] = Math.min(v, g.step * Math.min(i + i0 - box.i0, box.i1 - i - i0, j + j0 - box.j0, box.j1 - j - j0));
        }
      }
      return contourOutlines({ values, nx, ny, x0: g.x0 + i0 * g.step, y0: g.y0 + j0 * g.step, step: g.step }, 0, 0.04);
    };
  }
  function revolveCuts(g, surface) {
    const { nx, ny } = g;
    const { v, axis } = surface, p = surface.profile, alongX = surface.kind === "revolve-x";
    const base = new Float64Array(nx * ny), over = new Float64Array(nx * ny);
    for (let j = 0; j < ny; j++) {
      const y = g.y0 + j * g.step;
      for (let i = 0; i < nx; i++) {
        const x = g.x0 + i * g.step;
        const r = radiusAt(p, alongX ? x : y), t = alongX ? y - axis : x - axis;
        base[j * nx + i] = r * r - t * t;
        over[j * nx + i] = 2 * Math.max(r, 0.5);
      }
    }
    const values = new Float64Array(nx * ny);
    const field = { values, nx, ny, x0: g.x0, y0: g.y0, step: g.step };
    const rise = runRange(base, nx, ny), edge = runRange(g.sd, nx, ny);
    const runs = runsOf(nx);
    const flat = new Uint8Array(rise.min.length);
    return (level) => {
      const drop = (level / Math.max(v, 1e-6)) ** 2;
      for (let k = 0; k < flat.length; k++) {
        const out = rise.max[k] - drop < 0 || edge.max[k] < 0, within = rise.min[k] - drop >= 0 && edge.min[k] >= 0;
        flat[k] = out || within ? 1 : 0;
        if (flat[k]) continue;
        const r = k % runs, j = (k - r) / runs;
        for (let q = j * nx + r * RUN, end = j * nx + Math.min(nx - 1, (r + 1) * RUN); q <= end; q++) {
          values[q] = Math.min((base[q] - drop) / over[q], g.sd[q]);
          values[q + nx] = Math.min((base[q + nx] - drop) / over[q + nx], g.sd[q + nx]);
        }
      }
      return contourOutlines(field, 0, 0.04, flat);
    };
  }
  function thinBoxes(g) {
    const { nx, ny } = g;
    const reach = Math.ceil(THIN_REACH / g.step);
    const wide = new Uint8Array(nx * ny), near = new Uint8Array(nx * ny);
    const count = new Int32Array(Math.max(nx, ny) + 1);
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) count[i + 1] = count[i] + (g.sd[j * nx + i] >= THIN ? 1 : 0);
      for (let i = 0; i < nx; i++) wide[j * nx + i] = count[Math.min(nx, i + reach + 1)] > count[Math.max(0, i - reach)] ? 1 : 0;
    }
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < ny; j++) count[j + 1] = count[j] + wide[j * nx + i];
      for (let j = 0; j < ny; j++) near[j * nx + i] = count[Math.min(ny, j + reach + 1)] > count[Math.max(0, j - reach)] ? 1 : 0;
    }
    const thin = (k) => g.sd[k] > 0 && !near[k];
    const seen = new Uint8Array(nx * ny);
    const grow = Math.ceil(THIN_MARGIN / g.step);
    const boxes = [];
    for (let start = 0; start < nx * ny; start++) {
      if (seen[start] || !thin(start)) continue;
      const box = { i0: nx, i1: -1, j0: ny, j1: -1, top: 0 };
      let cells = 0;
      const stack = [start];
      seen[start] = 1;
      while (stack.length) {
        const k = stack.pop();
        const i = k % nx, j = (k - i) / nx;
        cells++;
        box.top = Math.max(box.top, g.h[k]);
        box.i0 = Math.min(box.i0, i);
        box.i1 = Math.max(box.i1, i);
        box.j0 = Math.min(box.j0, j);
        box.j1 = Math.max(box.j1, j);
        for (const n of [i > 0 ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, j > 0 ? k - nx : -1, j < ny - 1 ? k + nx : -1]) {
          if (n >= 0 && !seen[n] && thin(n)) {
            seen[n] = 1;
            stack.push(n);
          }
        }
      }
      if (cells * g.step * g.step < 2) continue;
      boxes.push({
        i0: Math.max(0, box.i0 - grow),
        i1: Math.min(nx - 1, box.i1 + grow),
        j0: Math.max(0, box.j0 - grow),
        j1: Math.min(ny - 1, box.j1 + grow),
        top: box.top
      });
    }
    for (let a = 0; a < boxes.length; a++) {
      for (let b = a + 1; b < boxes.length; b++) {
        const p = boxes[a], q = boxes[b];
        if (p.i0 > q.i1 || q.i0 > p.i1 || p.j0 > q.j1 || q.j0 > p.j1) continue;
        boxes[a] = { i0: Math.min(p.i0, q.i0), i1: Math.max(p.i1, q.i1), j0: Math.min(p.j0, q.j0), j1: Math.max(p.j1, q.j1), top: Math.max(p.top, q.top) };
        boxes.splice(b, 1);
        b = a;
      }
    }
    return boxes;
  }
  function columnLoops(g, c0, c1, surface) {
    const loops = [];
    const sd = new Float64Array(g.ny).fill(-Infinity), h = new Float64Array(g.ny);
    for (let j2 = 0; j2 < g.ny; j2++) {
      for (let c = c0; c <= c1; c++) {
        const k = j2 * g.nx + c;
        if (g.sd[k] > sd[j2]) sd[j2] = g.sd[k];
        if (g.sd[k] > 0 && g.h[k] > h[j2]) h[j2] = g.h[k];
      }
    }
    const xy = new Float64Array(4 * (g.ny + 2));
    let j = 0;
    while (j < g.ny) {
      if (sd[j] <= 0) {
        j++;
        continue;
      }
      const j0 = j;
      while (j < g.ny && sd[j] > 0) j++;
      const j1 = j - 1;
      let n = 0;
      if (j0 > 0) n = rimPoint(g, c0, c1, surface, sd, h, j0, j0 - 1, xy, n);
      else {
        xy[n++] = h[j0];
        xy[n++] = g.y0 + j0 * g.step;
      }
      for (let k = j0; k <= j1; k++) {
        xy[n++] = h[k];
        xy[n++] = g.y0 + k * g.step;
      }
      if (j1 < g.ny - 1) n = rimPoint(g, c0, c1, surface, sd, h, j1, j1 + 1, xy, n);
      else {
        xy[n++] = h[j1];
        xy[n++] = g.y0 + j1 * g.step;
      }
      let top = -Infinity;
      for (let k = 0; k < n; k += 2) top = Math.max(top, xy[k]);
      if (top < 0.05) continue;
      for (let k = n - 2, m = n; k >= 0; k -= 2) {
        xy[m++] = -xy[k];
        xy[m++] = xy[k + 1];
      }
      loops.push(simplifiedLoop(xy, n, 0.04));
    }
    return loops;
  }
  function rimPoint(g, c0, c1, surface, sd, h, inside, outside, xy, n) {
    const yIn = g.y0 + inside * g.step;
    const y = yIn + (g.y0 + outside * g.step - yIn) * sd[inside] / (sd[inside] - sd[outside]);
    let top = 0;
    for (let c = c0; c <= c1; c++) top = Math.max(top, surfaceHeight(surface, g.x0 + c * g.step, y, 0));
    xy[n] = Math.min(h[inside], top);
    xy[n + 1] = y;
    return n + 2;
  }
  function levels(flat, round, steps) {
    const out = [];
    for (let k = 1; k < steps; k++) out.push(flat + round * Math.sin(k / steps * (Math.PI / 2)));
    return out;
  }
  function buildVolume(def, volume = 1, body = analyzeBody(def.body.path)) {
    const outlines = body.subpaths.filter((s) => !s.hole);
    const holes = body.subpaths.filter((s) => s.hole);
    const v = Number.isFinite(volume) ? Math.max(0, volume) : 1;
    const xAxis = revolveAxis(body);
    const parts = outlines.map((o) => {
      const cuts = holes.filter((h) => h.probe && isInside(o.polys, h.probe[0], h.probe[1]));
      const polys = [...o.polys, ...cuts.flatMap((h) => h.polys)];
      const b = bounds(o.polys);
      const center = [(b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2];
      const minDim = Math.min(b.maxX - b.minX, b.maxY - b.minY);
      const step = Math.max(0.25, Math.min(0.45, minDim / 24));
      let kind = "inflate";
      let profile = null;
      if (xAxis !== null) {
        profile = revolveProfile(polys, false, b.minX, b.maxX, xAxis);
        if (profile) kind = "revolve-x";
      } else if (outlines.length > 1 && cuts.length === 0) {
        profile = revolveProfile(polys, true, b.minY, b.maxY, center[0]);
        if (profile) kind = "revolve-y";
      }
      const index = new EdgeIndex(polys, b);
      let thickness, depth, rxy = 0, rz = 0, axis = 0;
      if (kind === "inflate" || !profile) {
        thickness = gridThickness(polys, b, Math.max(step, 0.6), index);
        depth = partDepth(thickness, b, v);
        rxy = Math.min(thickness / 2, depth / 2) * 0.9;
        rz = depth / 2 * 0.85;
      } else {
        axis = kind === "revolve-x" ? xAxis : center[0];
        const radius = Math.max(...profile.r);
        thickness = 2 * radius;
        depth = 2 * radius * v;
      }
      const surface = { kind, fillet: { depth, rxy, rz }, profile, axis, v };
      const filled = edgeBands(polys);
      const height = (x, y) => filled.winding(x, y) !== 0 ? surfaceHeight(surface, x, y, kind === "inflate" ? index.distance(x, y) : 0) : 0;
      const core = {
        axis: "z",
        at: 0,
        d: o.d + cuts.map((h) => h.d).join(""),
        loops: polys,
        evenOdd: false,
        box: { x: b.minX, y: b.minY, w: b.maxX - b.minX, h: b.maxY - b.minY },
        inset: 0
      };
      const zSlices = [core];
      const xSlices = [];
      const half = depth / 2;
      if (half > 0.05) {
        const g = sampleGrid(polys, b, step, index);
        sampleHeights(g, surface);
        const steps = kind === "inflate" ? Math.max(4, Math.min(14, Math.round(rz / 0.8))) : Math.max(5, Math.min(18, Math.round(half / 1.1)));
        const ls = kind === "inflate" ? [half - rz, ...levels(half - rz, rz, steps)] : levels(0, half, steps);
        const cut = kind === "inflate" ? insetCuts(g, surface.fillet) : revolveCuts(g, surface);
        const addLevel = (level, box) => {
          const loops = cut(level, box);
          if (!loops.length) return false;
          let inset = Infinity, k = 0;
          for (const loop of loops) for (const p of loop) if (k++ % 3 === 0) inset = Math.min(inset, index.distance(p[0], p[1]));
          const slice = { axis: "z", d: loopsToPath(loops), loops, evenOdd: true, box: loopBox(loops), inset };
          zSlices.push(__spreadProps(__spreadValues({}, slice), { at: level }), __spreadProps(__spreadValues({}, slice), { at: -level }));
          return true;
        };
        const used = [0];
        for (const level of ls) if (level >= 0.02 && addLevel(level)) used.push(level);
        const thin = kind === "inflate" ? thinBoxes(g) : [];
        for (const box of thin) {
          for (let k = 1; k < used.length && used[k - 1] < box.top; k++) {
            const a = used[k - 1], gap = used[k] - a, m = Math.ceil(gap / FINE_Z - 1e-9);
            for (let q = 1; q < m && a + gap * q / m < box.top; q++) addLevel(a + gap * q / m, box);
          }
        }
        zSlices.sort((m, n) => m.at - n.at);
        const width = b.maxX - b.minX;
        const every = Math.max(1, Math.round(Math.max(1.1, width / MAX_X_SLICES) / g.step));
        const before = Math.floor((every - 1) / 2);
        for (let i = 1; i < g.nx - 1; i += every) {
          const loops = columnLoops(g, Math.max(0, i - before), Math.min(g.nx - 1, i - before + every - 1), surface);
          if (loops.length) xSlices.push({ axis: "x", at: g.x0 + i * g.step, d: loopsToPath(loops), loops, evenOdd: true, box: loopBox(loops), inset: 0 });
        }
      }
      return {
        kind,
        d: core.d,
        polys,
        bounds: b,
        center,
        thickness,
        depth,
        rxy,
        rz,
        axis: kind === "revolve-x" ? xAxis : kind === "revolve-y" ? center[0] : void 0,
        zSlices,
        xSlices,
        height
      };
    });
    const eyeScale = boostedEyeScale(body, def.eyes);
    const centers = eyeCenters(def.eyes);
    let eyePart = 0, bestZ = -Infinity;
    parts.forEach((part, i) => {
      const zs = centers.map(([x, y]) => part.height(x, y));
      if (zs.some((z2) => z2 <= 0)) return;
      const z = Math.min(...zs);
      if (z > bestZ) {
        bestZ = z;
        eyePart = i;
      }
    });
    const host = parts[eyePart];
    const w = EYE_W * eyeScale / 2 + GAZE_X * eyeScale, hh = EYE_H * eyeScale / 2 + GAZE_Y * eyeScale;
    const eyeZ = centers.map(([x, y]) => {
      let top = 0;
      for (const fx of [-1, -0.5, 0, 0.5, 1]) for (const fy of [-1, -0.5, 0, 0.5, 1]) top = Math.max(top, host ? host.height(x + fx * w, y + fy * hh) : 0);
      return top;
    });
    const eyePlanes = centers.map(([x, y]) => {
      if (!host) return { x, y, z: 0, dzdx: 0, dzdy: 0 };
      const e = 0.75;
      const dzdx = (host.height(x + e, y) - host.height(x - e, y)) / (2 * e);
      const dzdy = (host.height(x, y + e) - host.height(x, y - e)) / (2 * e);
      return { x, y, z: host.height(x, y), dzdx, dzdy };
    });
    return { parts, bounds: body.bounds, eyePart, eyeZ, eyeScale, eyePlanes };
  }
  function boostedEyeScale(body, eyes) {
    for (const k of [EYE_BOOST, 1.38, 1.3, 1.22, 1.15, 1.08]) {
      if (!drawnEyesFit(body.polys, __spreadProps(__spreadValues({}, eyes), { scale: eyes.scale * k }), 0, 0, EYE_BOOST_PAD)) return eyes.scale * k;
    }
    return eyes.scale;
  }

  // meshengine.ts
  var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  function base64(bytes) {
    let out = "";
    for (let i = 0; i < bytes.length; i += 3) {
      const a = bytes[i], b = i + 1 < bytes.length ? bytes[i + 1] : 0, c = i + 2 < bytes.length ? bytes[i + 2] : 0;
      out += B64[a >> 2] + B64[(a & 3) << 4 | b >> 4] + (i + 1 < bytes.length ? B64[(b & 15) << 2 | c >> 6] : "=") + (i + 2 < bytes.length ? B64[c & 63] : "=");
    }
    return out;
  }
  function build(definitionJSON) {
    const def = JSON.parse(definitionJSON);
    const mesh = buildMesh(buildVolume(def));
    const nv = mesh.vertices.length / 6;
    let mnx = Infinity, mny = Infinity, mnz = Infinity, mxx = -Infinity, mxy = -Infinity, mxz = -Infinity;
    for (let i = 0; i < nv; i++) {
      const x = mesh.vertices[i * 6], y = mesh.vertices[i * 6 + 1], z = mesh.vertices[i * 6 + 2];
      if (x < mnx) mnx = x;
      if (y < mny) mny = y;
      if (z < mnz) mnz = z;
      if (x > mxx) mxx = x;
      if (y > mxy) mxy = y;
      if (z > mxz) mxz = z;
    }
    const sx = mxx - mnx || 1, sy = mxy - mny || 1, sz = mxz - mnz || 1;
    const nIdx = mesh.coarse.count, nRoots = mesh.roots.length / 8;
    const out = new Uint8Array(64 + nv * 9 + nIdx * 4 + nRoots * 11);
    const view = new DataView(out.buffer);
    out[0] = 87;
    out[1] = 88;
    out[2] = 77;
    out[3] = 49;
    view.setUint32(4, nv, true);
    view.setUint32(8, nIdx, true);
    view.setUint32(12, nRoots, true);
    view.setFloat32(16, mnx, true);
    view.setFloat32(20, mny, true);
    view.setFloat32(24, mnz, true);
    view.setFloat32(28, sx, true);
    view.setFloat32(32, sy, true);
    view.setFloat32(36, sz, true);
    const mn = [mnx, mny, mnz], sc = [sx, sy, sz];
    let at = 64;
    for (let i = 0; i < nv; i++) {
      for (let k = 0; k < 3; k++) {
        const q = Math.round((mesh.vertices[i * 6 + k] - mn[k]) / sc[k] * 65535) - 32768;
        view.setInt16(at + i * 9 + k * 2, Math.max(-32768, Math.min(32767, q)), true);
        const nq = Math.round(Math.max(-1, Math.min(1, mesh.vertices[i * 6 + 3 + k])) * 127);
        view.setInt8(at + i * 9 + 6 + k, nq);
      }
    }
    at += nv * 9;
    for (let i = 0; i < nIdx; i++) view.setUint32(at + i * 4, mesh.indices[mesh.coarse.start + i], true);
    at += nIdx * 4;
    for (let i = 0; i < nRoots; i++) {
      for (let k = 0; k < 3; k++) {
        const q = Math.round((mesh.roots[i * 8 + k] - mn[k]) / sc[k] * 65535) - 32768;
        view.setInt16(at + i * 11 + k * 2, Math.max(-32768, Math.min(32767, q)), true);
        const nq = Math.round(Math.max(-1, Math.min(1, mesh.roots[i * 8 + 3 + k])) * 127);
        view.setInt8(at + i * 11 + 6 + k, nq);
      }
      view.setUint8(at + i * 11 + 9, Math.round(Math.max(0, Math.min(1, mesh.roots[i * 8 + 6])) * 255));
      view.setUint8(at + i * 11 + 10, Math.round(Math.max(0, Math.min(1, mesh.roots[i * 8 + 7])) * 255));
    }
    return base64(out);
  }
  globalThis.MoodbotMesh = { build };
})();
