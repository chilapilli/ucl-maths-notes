/* Small drawings, one per module. Each follows the cursor and drifts home when it leaves.
   Any element with data-graphic="name" gets one. Drawing units: the height is always 460, the width varies. */
(() => {
  const NS = "http://www.w3.org/2000/svg", H = 230;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const line = pts => "M" + pts.map(p => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L");
  const dots = pts => pts.map(p => `M${p[0].toFixed(1)} ${p[1].toFixed(1)}h0`).join("");
  const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

  const KINDS = {
    /* Complex Analysis: the disc automorphism w -> (w + a)/(1 + conj(a) w), with a under the cursor. */
    mobius(add) {
      const R = 205, grid = add("path"), rim = add("circle", { r: R, "stroke-width": 4 }), dot = add("path", { "stroke-width": 16 });
      const angles = range(0, 2 * Math.PI, 96), radii = range(0, 1, 40);
      return { home: () => [70, -50], draw(s, x, y) {
        const d = Math.hypot(x, y), k = d > R * 0.86 ? R * 0.86 / d : 1, a = x * k / R, b = y * k / R;
        const map = (r, t) => {
          const u = r * Math.cos(t), v = r * Math.sin(t), nr = u + a, ni = v + b, dr = 1 + a * u + b * v, di = a * v - b * u, m = dr * dr + di * di;
          return [R * (nr * dr + ni * di) / m, R * (ni * dr - nr * di) / m];
        };
        grid.setAttribute("d", [0.2, 0.4, 0.6, 0.8].map(r => line(angles.map(t => map(r, t)))).join("") +
          range(0, 2 * Math.PI, 16).slice(0, 16).map(t => line(radii.map(r => map(r, t)))).join(""));
        dot.setAttribute("d", dots([map(0, 0)]));
      } };
    },

    /* Algebra 3: the determinant is the signed area of the parallelogram on the columns.
       Either arrow can be dragged by its tip, and stays where it is left. One grid square has area 1. */
    determinant(add) {
      const U = 62, V = [[3, 1], [-1, 2]];      // the two columns
      const grid = add("path", { "stroke-width": 1.2, opacity: 0.4 }), area = add("path", { class: "tint" }), sides = add("path", { "stroke-dasharray": "2 9" });
      const grips = add("path", { "stroke-width": 40, opacity: 0.22 }), arrows = add("path", { "stroke-width": 5 }), brackets = add("path", { "stroke-width": 3 });
      const label = () => add("text", { style: "font-style:normal", "text-anchor": "middle" });
      const cells = [label(), label(), label(), label()], det = label(), value = label();
      det.textContent = "det";
      const show = v => (Math.abs(v) < 0.05 ? 0 : v).toFixed(1).replace("-", "\u2212");
      const put = (e, x, y) => { e.setAttribute("x", x); e.setAttribute("y", y); };
      const wide = s => s.half > 470, origin = s => wide(s) ? [140, 40] : [-60, 50];
      let held = -1;
      const pull = s => { if (held < 0) return; const [ox, oy] = origin(s); V[held] = [clamp((s.gx - ox) / U, wide(s) ? -4.2 : -2.4, wide(s) ? 5.5 : 4.2), clamp((oy - s.gy) / U, -2.9, 3.1)]; };
      const nearest = (s, most) => { let best = -1; (s.tips || []).forEach((t, i) => { const d = Math.hypot(s.gx - t[0], s.gy - t[1]); if (d < most) { most = d; best = i; } }); return best; };
      return { home: s => [origin(s)[0] - U, origin(s)[1] - 2 * U], hands: true,
        near: s => nearest(s, 55) < 0 ? "" : "grab",
        down(s) { held = nearest(s, s.demo ? 999 : 55); return held >= 0; },
        up(s) { pull(s); held = -1; },
        draw(s) {
        const [ox, oy] = origin(s), at = (u, v) => [ox + U * u, oy - U * v];
        pull(s);
        const [P, [a, b]] = V; s.tips = V.map(v => at(...v)); grips.setAttribute("d", dots(s.tips));
        const arrow = (u, v) => {
          const tip = at(u, v), t = Math.atan2(v, u), l = Math.min(16, U * Math.hypot(u, v) / 2);
          return line([at(0, 0), tip]) + line([t + 2.6, 0, t - 2.6].map((q, i) => i === 1 ? tip : [tip[0] + l * Math.cos(q), tip[1] - l * Math.sin(q)]));
        };
        const X = Math.ceil((s.half + Math.abs(ox)) / U), Y = Math.ceil((H + Math.abs(oy)) / U);
        grid.setAttribute("d", range(-X, X, 2 * X).map(i => line([at(i, -Y), at(i, Y)])).join("") + range(-Y, Y, 2 * Y).map(i => line([at(-X, i), at(X, i)])).join(""));
        area.setAttribute("d", line([at(0, 0), at(...P), at(P[0] + a, P[1] + b), at(a, b)]) + "Z");
        sides.setAttribute("d", line([at(...P), at(P[0] + a, P[1] + b), at(a, b)]));
        arrows.setAttribute("d", arrow(...P) + arrow(a, b));
        const tenth = v => Math.round(v * 10) / 10, d = show(tenth(P[0]) * tenth(b) - tenth(P[1]) * tenth(a));   // agrees with the entries shown
        cells[0].textContent = show(P[0]); cells[2].textContent = show(P[1]); cells[1].textContent = show(a); cells[3].textContent = show(b);
        if (wide(s)) {
          const m = -350;
          value.setAttribute("text-anchor", "middle"); put(det, m - 105, 10); put(value, m + 142, 10); value.textContent = "= " + d;
          put(cells[0], m - 32, -14); put(cells[1], m + 36, -14); put(cells[2], m - 32, 34); put(cells[3], m + 36, 34);
          brackets.setAttribute("d", line([[m - 50, -46], [m - 62, -46], [m - 62, 46], [m - 50, 46]]) + line([[m + 70, -46], [m + 82, -46], [m + 82, 46], [m + 70, 46]]));
        } else {
          value.setAttribute("text-anchor", "start"); put(value, -s.half + s.inset, -H + 36); value.textContent = "det = " + d;
          [det, ...cells].forEach(e => put(e, -9999, 0)); brackets.setAttribute("d", "");
        }
      } };
    },

    /* Methods 3: a chain of fixed length, strung with beads. Any bead can be pinned up: click it, or lift the chain
       from underneath and pause. Supports stay put until they are clicked again, and they and the right end can be dragged.
       Every free stretch is a catenary, y = a cosh(x/a). */
    catenary(add) {
      const FLOOR = 194, TOP = -185;
      add("path", { d: `M-9999 ${FLOOR + 7}H9999`, "stroke-width": 1.4, opacity: 0.5 });
      const rope = add("path"), links = add("path", { "stroke-width": 11 }), fixed = add("path", { "stroke-width": 20 });
      const handle = add("circle", { r: 17, class: "solid", "stroke-width": 4 }), core = add("path", { "stroke-width": 15 }), peg = add("path", { "stroke-width": 20 });
      const solve = (f, goal, lo, hi) => { for (let i = 0; i < 60; i++) { const u = (lo + hi) / 2; f(u) < goal ? lo = u : hi = u; } return lo; };

      /* The chain of length len from P to Q. at(l) is the point a distance l along it, and
         wp, wq are the weights of chain that P and Q hold up. */
      function hang(P, Q, len) {
        const dir = Q[0] < P[0] ? -1 : 1, h = Math.max(3, Math.abs(Q[0] - P[0])), hp = Math.max(0, FLOOR - P[1]), hq = Math.max(0, FLOOR - Q[1]);
        const v = hq - hp, u = solve(u => Math.sinh(u) / u, Math.sqrt(Math.max(h * h * 1.0001, len * len - v * v)) / h, 1e-3, 14);
        const a = h / (2 * u), c = h / 2 - a * Math.atanh(clamp(v / len, -0.9999, 0.9999)), s0 = a * Math.sinh(-c / a), y0 = Math.hypot(a, s0);
        if (s0 >= 0 || s0 + len <= 0 || hp + a - y0 >= 0)
          return { len, wp: -s0, wq: s0 + len, at: l => [P[0] + dir * (c + a * Math.asinh((s0 + l) / a)), FLOOR - (hp + Math.hypot(a, s0 + l) - y0)] };
        // Too long to hang clear, so the middle lies on the ground and each side curves down to it.
        const arc = (H, b) => Math.sqrt(H * H + 2 * H * b), run = (H, b) => b * Math.acosh(1 + H / b);
        const spare = t => { const b = Math.exp(t); return -(arc(hp, b) - run(hp, b) + arc(hq, b) - run(hq, b)); };
        const b = Math.exp(solve(spare, h - len, -7, 12)), lp = arc(hp, b), lq = arc(hq, b), xp = run(hp, b), xq = run(hq, b), flat = Math.max(1e-6, len - lp - lq);
        return { len, wp: lp, wq: lq, at: l => {
          if (l < lp) return [P[0] + dir * (xp - b * Math.asinh((lp - l) / b)), FLOOR - (Math.hypot(b, lp - l) - b)];
          if (l < lp + flat) return [P[0] + dir * (xp + (h - xp - xq) * (l - lp) / flat), FLOOR];
          const t = l - lp - flat; return [P[0] + dir * (h - xq + b * Math.asinh(t / b)), FLOOR - (Math.hypot(b, t) - b)];
        } };
      }

      let half = 0, L = 0, n = 0, A, B, before = null, drag = null;
      let pins = [];                        // { i: which bead, at: [x, y], hover: still on the cursor, fall: speed once let go }
      let beads = [];
      const shaded = [["stroke-width", 27], ["stroke-width", 19, "hollow"], ["stroke-width", 9]].map(([k, w, c]) => add("path", { [k]: w, ...(c ? { class: c } : {}) }));
      const dist = (p, r) => Math.hypot(p[0] - r[0], p[1] - r[1]);

      /* The nearest place to p that is on the page and within reach of the supports on either side. */
      const reach = (p, i) => {
        const l = pins.filter(o => o.i < i).at(-1), r = pins.find(o => o.i > i), ends = [[l ? l.at : A, i - (l ? l.i : 0)]];
        if (r || i < n) ends.push([r ? r.at : B, (r ? r.i : n) - i]);
        let [x, y] = p;
        for (let k = 0; k < 40; k++) {
          for (const [e, links] of ends) { const far = Math.hypot(x - e[0], y - e[1]), most = 0.985 * links * L / n; if (far > most) { x = e[0] + (x - e[0]) * most / far; y = e[1] + (y - e[1]) * most / far; } }
          x = clamp(x, 24 - half, half - 24); y = clamp(y, -205, FLOOR);
        }
        return [x, y];
      };
      const clear = p => half > 420 && Math.abs(p[0]) > half - 115 && Math.abs(p[1]) < 62 ? [p[0], p[1] < 0 ? -62 : 62] : p;      // not under the arrow buttons
      const closest = (s, list, most) => { let best = null; for (const o of list) { const d = dist([s.gx, s.gy], o.at); if (d < most) { most = d; best = o; } } return best; };
      const target = s => {                 // what a press here would take hold of
        if (!B) return null;
        const d = dist([s.gx, s.gy], B); if (d < 28) return { end: true };
        const pin = closest(s, pins.filter(o => !o.fall), 27); if (pin) return { pin };
        const bead = closest(s, beads.filter(o => !pins.some(q => q.i === o.i)), 24); if (bead) return { bead };
        return d < 48 ? { end: true } : null;
      };
      const pull = now => {
        if (!drag) return;
        if (dist(now, drag.from) > 6) drag.moved = true;
        if (drag.moved) { if (drag.end) B = reach(clear([now[0], Math.min(now[1], 170)]), n); else drag.pin.at = reach(clear(now), drag.pin.i); }
      };
      const pinUp = pin => { pins = [...pins.filter(o => o.i !== pin.i), pin].sort((a, b) => a.i - b.i); return pin; };

      /* Where the move from p to q comes up through the chain, as a number of beads along it. */
      function caught(at, p, q) {
        const m = 200, dx = q[0] - p[0], dy = q[1] - p[1];
        if (dy >= 0) return null;
        for (let i = 0, a = at(0); i < m; i++) {
          const b = at(L * (i + 1) / m), ex = b[0] - a[0], ey = b[1] - a[1], det = dx * ey - dy * ex;
          const t = ((a[0] - p[0]) * ey - (a[1] - p[1]) * ex) / det, r = ((a[0] - p[0]) * dy - (a[1] - p[1]) * dx) / det;
          if (det && t >= 0 && t <= 1 && r >= 0 && r <= 1) return n * (i + r) / m;
          a = b;
        }
        return null;
      }

      /* The whole chain: one stretch between each pair of neighbouring supports. */
      function string() {
        const nodes = [{ i: 0, at: A }, ...pins, { i: n, at: B }], parts = nodes.slice(1).map((o, k) => hang(nodes[k].at, o.at, (o.i - nodes[k].i) * L / n));
        const at = l => { let k = 0; while (k < parts.length - 1 && l > nodes[k + 1].i * L / n) k++; return parts[k].at(clamp(l - nodes[k].i * L / n, 0, parts[k].len)); };
        return { at, up: k => parts[k].wq + parts[k + 1].wp };      // up(k): the weight that support k carries
      }

      return {
        home: () => [0, 0],
        near: s => { const t = target(s); return t ? t.bead ? "pointer" : "grab" : ""; },
        down(s) {
          drag = target(s); if (s.demo) { const bead = closest(s, beads, 999); drag = bead && { bead }; }
          if (!drag) return false;
          drag.from = [s.gx, s.gy];
          if (drag.bead) { drag.pin = pinUp({ i: drag.bead.i, at: drag.bead.at, demo: Boolean(s.demo) }); drag.fresh = true; }
          else if (drag.pin?.hover) { drag.pin.hover = false; drag.fresh = true; }
          return true;
        },
        up(s) { pull([s.gx, s.gy]); if (drag?.pin && !drag.fresh && !drag.moved) drag.pin.fall = 1; drag = null; before = null; },
        draw(s, x, y, dt, active) {
          if (half !== s.half) {
            half = s.half; pins = []; drag = null;
            const W = half - (half > 420 ? 50 : 30), u = solve(u => W * (Math.cosh(u) - 1) / u, 260, 0.01, 9);
            A = [-W, TOP]; B = [W, TOP]; L = 2 * W * Math.sinh(u) / u; n = Math.round(L / 28);
          }
          const now = active ? [s.gx, s.gy] : null;
          if (now) pull(now);
          let chain = string();
          if (!drag && !s.demo && now && before && !pins.some(o => o.hover || dist(o.at, now) < 40)) {      // the cursor lifts the chain
            const b = caught(chain.at, before, now), i = b === null ? 0 : clamp(Math.round(b), 1, n - 1);
            if (i && !pins.some(o => o.i === i)) pinUp({ i, at: now, hover: true, rest: 0, mark: now });
          }
          for (const o of [...pins]) {
            if (o.demo && !(active && s.demo) && !o.fall) { o.hover = false; o.fall = 1; }      // left over from the demonstration
            if (o.hover && !now) o.hover = false;
            if (o.hover) {
              o.at = reach(now, o.i);
              if (dist(now, o.mark) > 9) { o.mark = now; o.rest = 0; } else o.rest += dt;
              if (dist(now, o.at) > 45) { o.hover = false; o.fall = 1; } else if (o.rest > 0.35) { o.hover = false; o.at = reach(clear(o.at), o.i); }
            }
            if (o.fall) {
              o.fall += 2600 * dt; const to = [o.at[0], o.at[1] + o.fall * dt], got = reach(to, o.i);
              if (dist(to, got) > 2) o.gone = true; else o.at = got;
            }
          }
          pins = pins.filter(o => !o.gone); chain = string();
          const idle = pins.filter((o, k) => (o.fall || o.hover) && chain.up(k) <= 0);      // back at rest, so it carries nothing
          if (idle.length) { pins = pins.filter(o => !idle.includes(o)); chain = string(); }
          before = drag ? null : now;
          rope.setAttribute("d", line([...range(0, L, 240), ...pins.map(o => o.i * L / n)].sort((a, b) => a - b).map(chain.at)));
          beads = range(0, n, n).slice(1, -1).map(i => ({ i, at: chain.at(i * L / n) })); s.beads = beads;
          links.setAttribute("d", dots([A, ...beads.map(o => o.at), B]));
          fixed.setAttribute("d", dots([A])); core.setAttribute("d", dots([B]));
          handle.setAttribute("cx", B[0]); handle.setAttribute("cy", B[1]);
          const over = now && !drag && !s.demo ? target(s)?.bead : null; peg.setAttribute("d", over ? dots([over.at]) : "");      // the bead a click would pin
          const held = dots(pins.filter(o => !o.fall).map(o => o.at)); shaded.forEach(e => e.setAttribute("d", held));
          return pins.some(o => o.fall || o.hover);
        }
      };
    },

    /* Fluid Mechanics: uniform flow past a cylinder of radius A. Each streamline keeps Y(1 - A^2/(X^2 + Y^2)) = c. */
    flow(add) {
      const A = 100;
      const lines = [12, 35, 65, 110, 165, 250, 330, 410].flatMap(h => [h, -h]).map(h => ({ h, side: Math.sign(h), a: add("path") }));
      lines.forEach(l => { l.b = add("path", { class: "dye", "stroke-width": 9, "stroke-dasharray": "0 92" }); });
      const ball = add("circle", { r: A, class: "solid" });
      let drift = 0, speed = 0;
      const height = (X, c) => {                // the streamline's height above the centre, for c > 0
        let lo = Math.sqrt(Math.max(0, A * A - X * X)), hi = c + A;
        for (let i = 0; i < 18; i++) { const Y = (lo + hi) / 2; Y * (1 - A * A / (X * X + Y * Y || 1e-9)) < c ? lo = Y : hi = Y; }
        return (lo + hi) / 2;
      };
      return { home: s => [s.half > 700 ? s.half * 0.45 : 0, 0], draw(s, x, y, dt, active) {
        const run = active && !still.matches;
        let busy = run;
        speed += ((run ? 150 : 0) - speed) * (1 - Math.exp(-3 * dt)); drift = (drift + speed * dt) % 9200;
        lines.forEach((l, i) => {
          const c = l.h - y, want = c < 0 ? -1 : 1;
          if (l.side !== want) {                // the cylinder has crossed this line, so slip it round to the other side
            const step = still.matches ? 2 : dt * 9;
            l.side = want > 0 ? Math.min(1, l.side + step) : Math.max(-1, l.side - step);
            busy = true;
          }
          const up = (l.side + 1) / 2, pts = [];
          for (let px = -s.half - 10; px <= s.half + 10; px += 10) {
            const X = px - x;
            pts.push([px, y + (up ? up * height(X, Math.max(c, 1)) : 0) - (up < 1 ? (1 - up) * height(X, Math.max(-c, 1)) : 0)]);
          }
          const d = line(pts);
          l.a.setAttribute("d", d); l.b.setAttribute("d", d);
          l.b.setAttribute("stroke-dashoffset", (-drift - i * 37).toFixed(1));
        });
        ball.setAttribute("cx", x.toFixed(1)); ball.setAttribute("cy", y.toFixed(1));
        return busy || speed > 1;
      } };
    },

    /* Analysis 1: x_n = (-1)^n / n^0.8 tends to 0. You choose epsilon by moving up and down, and N answers: it is where the terms stay inside for good. */
    limit(add) {
      const band = add("rect", { class: "tint" }), edges = add("path", { "stroke-width": 4 }), axis = add("path", { "stroke-width": 1.4 });
      const wall = add("path", { "stroke-dasharray": "2 9" }), out = add("path", { "stroke-width": 15 }), hole = add("path", { "stroke-width": 9.5, class: "hollow" }), inside = add("path", { "stroke-width": 15 });
      const grip = add("path", { "stroke-width": 4 }), OVER = "stroke:var(--hero);stroke-width:9px;paint-order:stroke;stroke-linejoin:round;", eps = add("text"), big = add("text");
      const gap = 27;
      return { home: () => [0, -58], near: () => "ns-resize", draw(s, x, y) {
        const e = clamp(Math.abs(y), 17, 205), w = s.half, wide = w > 420, count = Math.floor((2 * w - 40) / gap), size = wide ? 30 : 23;
        const pts = range(1, count, count - 1).map(n => [-w + 14 + n * gap, 200 * (n % 2 ? 1 : -1) / n ** 0.8]);
        let N = 0; while (200 / (N + 1) ** 0.8 >= e) N++;
        const wx = -w + 14 + (N + 0.5) * gap, off = N >= count;
        for (const [k, v] of Object.entries({ x: -w, y: -e, width: 2 * w, height: 2 * e })) band.setAttribute(k, v);
        edges.setAttribute("d", line([[-w, -e], [w, -e]]) + line([[-w, e], [w, e]]));
        axis.setAttribute("d", line([[-w, 0], [w, 0]]));
        wall.setAttribute("d", line([[wx, -H], [wx, H]])); wall.setAttribute("opacity", off ? 0 : 1);
        const outer = dots(pts.slice(0, N));
        out.setAttribute("d", outer); hole.setAttribute("d", outer); for (const o of [out, hole]) o.setAttribute("opacity", N ? 1 : 0);
        inside.setAttribute("d", dots(pts.slice(N)) || "M0 0"); inside.setAttribute("opacity", off ? 0 : 1);
        const up = y > 0 ? 1 : -1, room = wide ? 250 : 190, gx = clamp(x, -w + 24, w - (wide ? 110 : 12) - room), h = Math.min(9, e * 0.4);      // a ruler from the limit to the edge you are moving
        grip.setAttribute("d", `M${gx} 0V${up * e}M${gx - 9} ${up * (e - h)}L${gx} ${up * e}L${gx + 9} ${up * (e - h)}M${gx - 9} ${up * h}L${gx} 0L${gx + 9} ${up * h}`);
        eps.textContent = `you pick ε = ${(e / 200).toFixed(2)}`; eps.setAttribute("x", gx + 18); eps.setAttribute("y", e > 185 ? up * e - up * 14 + (up < 0 ? size * 0.75 : 0) : up * e + (up < 0 ? -14 : 14 + size * 0.75));
        big.textContent = off ? `then N = ${N}, off the edge` : `then N = ${N}`; const right = wx + 10 + size * 6 > w - (wide ? 110 : 8);
        big.setAttribute("text-anchor", off || right ? "end" : "start"); big.setAttribute("x", off ? w - (wide ? 110 : 10) : right ? wx - 10 : wx + 10); big.setAttribute("y", up < 0 ? H - 12 : -H + 12 + size * 0.75);
        for (const t of [eps, big]) t.setAttribute("style", OVER + `font-size:${size}px`);
      } };
    },

    /* Analysis 2: upper and lower sums. Further right means a finer partition. */
    sums(add) {
      const lower = add("path", { class: "tint", stroke: "none" }), upper = add("path", { "stroke-width": 1.8 }), curve = add("path", { "stroke-width": 5 });
      const base = 205, f = t => 190 + 100 * Math.sin(4.5 * t + 0.4) + 45 * Math.sin(10 * t);
      return { home: s => [-0.45 * s.half, 0], draw(s, x) {
        const w = s.half - (s.half > 420 ? 120 : 24), n = Math.round(4 + 44 * clamp((x + s.half) / (2 * s.half), 0, 1) ** 1.6), X = t => -w + 2 * w * t;
        const box = (a, b, h) => `M${X(a).toFixed(1)} ${base}V${(base - h).toFixed(1)}H${X(b).toFixed(1)}V${base}Z`;
        let lo = "", hi = "";
        for (let i = 0; i < n; i++) {
          const v = range(i / n, (i + 1) / n, 16).map(f);
          lo += box(i / n, (i + 1) / n, Math.min(...v)); hi += box(i / n, (i + 1) / n, Math.max(...v));
        }
        lower.setAttribute("d", lo); upper.setAttribute("d", hi);
        curve.setAttribute("d", line(range(0, 1, 160).map(t => [X(t), base - f(t)])));
      } };
    },

    /* Algebra 1: v goes round a circle and Av round an ellipse, for A = (1 2; 2 1). They are on one line only when v is an
       eigenvector: along (1, 1), where Av = 3v, and along (1, -1), where Av = -v. */
    eigen(add) {
      const R = 70, D = 45 * Math.PI / 180, turn = range(0, 2 * Math.PI, 120);
      const axes = add("path", { "stroke-width": 1.8, opacity: 0.6, "stroke-dasharray": "2 9" }), on = add("path", { "stroke-width": 3 });
      const paths = add("path", { "stroke-width": 1.8, opacity: 0.6 }), out = add("path", { "stroke-width": 5, opacity: 0.75 }), arrow = add("path", { "stroke-width": 9 });
      const brackets = add("path", { "stroke-width": 3 }), label = (style = "font-style:normal") => add("text", { style, "text-anchor": "middle" });
      const name = label(), cells = ["1", "2", "2", "1"].map(t => { const e = label(); e.textContent = t; return e; }), says = label(), lv = label(""), lw = label("");
      name.textContent = "A ="; lv.textContent = "v"; lw.textContent = "Av";
      const put = (e, x, y) => { e.setAttribute("x", x); e.setAttribute("y", y); };
      const head = (ox, [x, y], size) => { const t = Math.atan2(y, x), l = Math.min(size, Math.hypot(x, y) / 2); return line([[ox, 0], [ox + x, y]]) + line([[ox + x + l * Math.cos(t + 2.6), y + l * Math.sin(t + 2.6)], [ox + x, y], [ox + x + l * Math.cos(t - 2.6), y + l * Math.sin(t - 2.6)]]); };
      const image = t => { const a = Math.cos(t), b = Math.sin(t); return [R * (a - 2 * b), R * (b - 2 * a)]; };      // the screen's y axis points down
      const centre = s => s.half > 470 ? 60 : 0;
      return { home: s => [centre(s) + 130, -25], draw(s, x, y) {
        const ox = centre(s), wide = s.half > 470;
        let t = Math.atan2(y, x - ox); const quarter = Math.round((t - D) / (2 * D)), exact = D + 2 * D * quarter, hit = Math.abs(t - exact) < 0.085;
        if (hit) t = exact;                                   // close enough: settle on the line
        const three = Math.abs(quarter % 2) === 1;            // up and to the right, or the opposite way
        const v = [R * Math.cos(t), R * Math.sin(t)], w = image(t), ray = u => line([[ox - 400 * Math.cos(u), -400 * Math.sin(u)], [ox + 400 * Math.cos(u), 400 * Math.sin(u)]]);
        axes.setAttribute("d", ray(D) + ray(-D)); on.setAttribute("d", hit ? ray(exact) : "");
        paths.setAttribute("d", line(turn.map(u => [ox + R * Math.cos(u), R * Math.sin(u)])) + line(turn.map(u => { const p = image(u); return [ox + p[0], p[1]]; })));
        out.setAttribute("d", head(ox, w, 22)); arrow.setAttribute("d", head(ox, v, 20));
        /* Each name sits beside its own arrow, on the side away from the other one. */
        const lw_ = Math.hypot(...w), side = v[0] * w[1] - v[1] * w[0] > 0 ? 1 : -1, beside = (e, p, len, k, gap) => put(e, ox + p[0] * k - side * gap * p[1] / len, p[1] * k + side * gap * p[0] / len + 10);
        beside(lv, v, R, 0.95, -30); beside(lw, w, lw_, 0.86, 36);
        says.textContent = hit ? (three ? "Av = 3v" : "Av = \u2212v") : "";
        if (wide) {
          const m = -350; says.setAttribute("text-anchor", "middle"); put(name, m - 105, 10); put(says, m - 20, 108);
          [[-32, -14], [36, -14], [-32, 34], [36, 34]].forEach(([p, q], i) => put(cells[i], m + p, q));
          brackets.setAttribute("d", line([[m - 50, -46], [m - 62, -46], [m - 62, 46], [m - 50, 46]]) + line([[m + 54, -46], [m + 66, -46], [m + 66, 46], [m + 54, 46]]));
        } else says.setAttribute("text-anchor", "start"), put(says, -s.half + s.inset, -H + 36), [name, ...cells].forEach(e => put(e, -9999, 0)), brackets.setAttribute("d", "");
      } };
    },

    /* Newtonian Mechanics: a planet launched from P towards the cursor, faster when the cursor is further away. The orbit is the conic
       l/r = 1 + e cos(q - q0) with the Sun at a focus, and the planet moves by r^2 q' = h. The shaded area is what it swept in the last
       SPAN seconds, so its size never changes. Distances are in units of |SP| and speeds in units of the circular speed. */
    orbit(add) {
      const SUN = 0.17, RATE = 2 * Math.PI / 5, SPAN = 0.6;
      const path = add("path", { "stroke-width": 2.6, opacity: 0.75 }), area = add("path", { class: "tint", style: "fill-opacity:.38" });
      const sun = add("circle", { fill: "#fff", stroke: "none", style: "fill:#fff" }), start = add("path", { "stroke-width": 9, opacity: 0.6 }), arrow = add("path", { "stroke-width": 5 }), planet = add("path", { "stroke-width": 24 });
      const says = add("text", { style: "font-style:normal;stroke:var(--hero);stroke-width:9px;paint-order:stroke;stroke-linejoin:round" });
      const wide = s => s.half > 470, size = s => wide(s) ? 78 : 62, SUNY = -35, TOP = -Math.PI / 2;
      let q = TOP, since = 0, speed = 0;
      return { home: s => wide(s) ? [310, -150] : [110, -80], draw(s, x, y, dt, active) {
        const R = size(s), py = SUNY - R, far = 2.2 * s.half / R + 2, d = Math.hypot(x, y - py) || 1, v = 1.9 * d / (d + (wide(s) ? 180 : 85));
        const vx = v * x / d, vy = v * (y - py) / d, h = Math.abs(vx) < 0.04 ? (vx < 0 ? -0.04 : 0.04) : vx;      // P is at (0, -1), above the Sun
        const l = h * h;
        const ax = vy * h, ay = 1 - h * h, e = Math.hypot(ax, ay), q0 = Math.atan2(ay, ax), r = t => { const c = 1 + e * Math.cos(t - q0); return c > 1e-6 ? l / c : Infinity; };
        const at = (t, k = r(t)) => [R * k * Math.cos(t), SUNY + R * k * Math.sin(t)];
        const run = active && !still.matches; speed += ((run ? 1 : 0) - speed) * (1 - Math.exp(-4 * dt));
        const again = () => { q = TOP; since = 0; };
        if (still.matches || r(q) > far) again();
        for (let i = 0; i < 24; i++) { q += h / r(q) ** 2 * RATE * speed * dt / 24; if (r(q) > far || r(q) < SUN) { again(); break; } }
        since += speed * dt;
        const pts = [[]];                                     // the whole conic, without the part that is far away
        for (const t of range(0, 2 * Math.PI, 360)) { const k = r(q0 + t); if (k < far) pts.at(-1).push(at(q0 + t, k)); else if (pts.at(-1).length) pts.push([]); }
        path.setAttribute("d", pts.filter(p => p.length > 1).map(line).join(""));
        const wedge = [at(q)]; let t = q;
        const back = still.matches ? SPAN : Math.min(SPAN, since);
        for (let i = 0; i < 60; i++) { t -= h / Math.min(far, r(t)) ** 2 * RATE * back / 60; if (r(t) > far) break; wedge.push(at(t)); }
        area.setAttribute("d", line([[0, SUNY], ...wedge]) + "Z");
        sun.setAttribute("cy", SUNY); sun.setAttribute("r", SUN * R); start.setAttribute("d", dots([[0, py]])); planet.setAttribute("d", dots([at(q)]));
        const tip = [80 * vx, py + 80 * vy], a = Math.atan2(vy, vx), n = Math.min(16, 40 * v), head = u => [tip[0] + n * Math.cos(a + u), tip[1] + n * Math.sin(a + u)];
        arrow.setAttribute("d", line([[0, py], tip]) + line([head(2.6), tip, head(-2.6)]));
        const E = e.toFixed(2);
        says.textContent = l / (1 + e) < SUN ? "Into the Sun" : e < 0.05 ? "Circle" : e < 0.985 ? `Ellipse, e = ${E}` : e < 1.015 ? "Parabola, e = 1" : `Hyperbola, e = ${E}`;
        says.setAttribute("x", -s.half + s.inset); says.setAttribute("y", -H + 38);
        return speed > 0.01;
      } };
    }
  };

  /* On the home page a pretend cursor plays with the drawing, so that people see it moves. It comes back every few seconds,
     and on every new drawing, until somebody has had a proper go themselves. Each list is where it goes. A third entry of 1 means
     that it is holding on from there, and a function is worked out only when it gets close. */
  const TOUR = {
    mobius: () => [[70, -50], [-120, -70], [-60, 120], [130, 70], [70, -50]],
    determinant: s => { const [p, r] = s.tips, k = s.half > 470 ? 1 : 0.6, by = (t, u, v, on) => [t[0] + u, t[1] + v, on]; return [by(r, 30, 60), by(r, 0, 0, 1), by(r, 130 * k, -30, 1), by(r, -50 * k, 70, 1), by(r, 0, 0), by(p, 0, 0, 1), by(p, -90 * k, -110, 1), by(p, 20 * k, 90, 1), by(p, 0, 0)]; },
    catenary: s => { const bead = f => s.beads.reduce((a, b) => Math.abs(b.at[0] - f * s.half) < Math.abs(a.at[0] - f * s.half) ? b : a).at, to = (f, v, on) => () => { const [x, y] = bead(f); return [x, y + v, on]; }; return [to(-0.3, 60), to(-0.3, 0, 1), to(-0.3, -110, 1), to(-0.3, -110), to(0.3, 50), to(0.3, 0, 1), to(0.3, -90, 1), to(0.3, -90), to(0.1, 60)]; },
    flow: (s, [x, y]) => { const k = Math.min(1, s.half / 600); return [[x, y], [x - 170 * k, y - 95], [x - 330 * k, y + 60], [x - 90 * k, y + 100], [x, y]]; },
    limit: () => [[0, -58], [30, -175], [-20, -30], [20, -120], [0, -58]],
    sums: s => [[-0.45, 0], [0.1, -40], [0.62, 10], [-0.1, 40], [-0.45, 0]].map(([u, v]) => [u * s.half, v]),
    eigen: (s, [x, y]) => { const c = x - 130; return [[x, y], [c + 100, -100], [c + 100, -100], [c, -135], [c - 100, -100], [c - 100, -100], [c, -135], [x, y]]; },
    orbit: (s, [x, y]) => { const k = s.half > 470 ? 1 : 0.6; return [[x, y], [x - 60 * k, y + 60 * k], [x - 110 * k, y + 20], [x - 110 * k, y + 20], [x + 330 * k, y + 40], [x + 330 * k, y + 40], [x, y]]; }
  };
  let played = false;
  const guide = (box, svg, s, home, aim, rest, press) => {
    const make = (tag, attrs, into) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); into.append(e); return e; };
    const touch = matchMedia("(hover: none)").matches, g = make("g", { opacity: 0, "pointer-events": "none" }, svg), ring = make("circle", { "stroke-width": 3 }, g);
    const tag = make("g", {}, g), plate = make("rect", { height: 40, y: -20, fill: "#fff", stroke: "none" }, tag), word = make("text", { y: 7, style: "font:700 20px 'Helvetica Neue',Helvetica,Arial,sans-serif;fill:var(--hero)" }, tag);
    word.textContent = { determinant: "Drag either arrow", catenary: "Drag any bead", limit: "Move up and down to change ε" }[box.dataset.graphic] || (touch ? "Slide your finger here" : "Move your mouse here");
    if (touch) make("circle", { r: 19, fill: "#fff", "fill-opacity": 0.9, stroke: "var(--hero)", "stroke-width": 3 }, g);
    else make("path", { d: "M0 0V34L8 26.5L14 40L21 37L15 24H26Z", fill: "#fff", stroke: "var(--hero)", "stroke-width": 2.5 }, g);
    const LONG = { catenary: 7.5, determinant: 7.5 }[box.dataset.graphic] || 5.2;
    let pts = [], down = false, timer = 0, frame = 0, t = 0, last = 0, far = 0, seen = null;
    const show = (x, y, alpha) => {
      const k = clamp(H * 2 / (svg.clientHeight || 460), 1, 1.4), w = word.getComputedTextLength() + 28, left = x + (w + 44) * k > s.half - (s.half > 420 ? 110 : 8);
      g.setAttribute("opacity", alpha); g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k})`);
      plate.setAttribute("width", w); word.setAttribute("x", 14);
      const at = clamp(touch ? -w / 2 : left ? -w - 22 : 36, (-s.half + 8 - x) / k, (s.half - 8 - x) / k - w); tag.setAttribute("transform", `translate(${at.toFixed(1)} ${!touch ? 22 : y > 60 || box.dataset.graphic === "orbit" ? -50 : 50})`);      // clear of the pretend finger
    };
    const hold = on => { if (on !== down) { down = on; press(on); } };
    const stop = () => { hold(false); cancelAnimationFrame(frame); clearTimeout(timer); frame = 0; g.setAttribute("opacity", 0); };
    const later = wait => { clearTimeout(timer); if (!played) timer = setTimeout(play, wait * 1000); };
    const run = now => {
      t += clamp((now - last) / 1000, 0, 0.05); last = now;
      if (!svg.clientHeight) { stop(); return; }
      if (t >= LONG) { stop(); rest(); later(4); return; }
      const n = pts.length - 1, u = clamp((t - 0.7) / (LONG - 1.2), 0, 1) * n, i = Math.min(n - 1, Math.floor(u)), f = u - i;
      for (let k = 0; k <= Math.min(n, i + 1); k++) if (typeof pts[k] === "function") pts[k] = pts[k]();
      const P = d => { const o = pts[clamp(i + d, 0, n)]; return typeof o === "function" ? pts[i + 1] : o; }, mix = c => { const a = P(-1)[c], b = P(0)[c], e = P(1)[c], z = P(2)[c]; return b + 0.5 * f * (e - a + f * (2 * a - 5 * b + 4 * e - z + f * (3 * (b - e) + z - a))); };      // a smooth curve through the points
      const x = mix(0), y = mix(1), pulse = clamp(t / 0.9, 0, 1);
      aim(x, y); hold(Boolean(pts[i][2])); show(x, y, Math.min(1, t / 0.35, (LONG - t) / 0.35)); ring.setAttribute("r", 8 + 60 * pulse); ring.setAttribute("opacity", 1 - pulse);
      frame = requestAnimationFrame(run);
    };
    const play = () => {
      if (played || !svg.clientHeight) return;
      const r = svg.getBoundingClientRect(); if (r.bottom < 120 || r.top > innerHeight - 120) { later(2); return; }
      if (still.matches) { const [x, y] = home(); ring.setAttribute("opacity", 0); show(x, y, 1); return; }      // no movement, only the label
      pts = TOUR[box.dataset.graphic](s, home()); t = 0; last = performance.now(); cancelAnimationFrame(frame); frame = requestAnimationFrame(run);
    };
    return {
      start: () => { stop(); later(0.9); },
      real(e, counts) {      // the visitor's own cursor or finger always wins
        stop(); if (seen && counts) far += Math.hypot(e.clientX - seen[0], e.clientY - seen[1]); seen = [e.clientX, e.clientY];
        if (far > (e.pointerType === "touch" ? 120 : 500)) played = true;
      },
      gone() { seen = null; if (!frame) later(3); }
    };
  };

  for (const box of document.querySelectorAll("[data-graphic]")) {
    const svg = document.createElementNS(NS, "svg"), s = { half: 300, inset: 20 };
    svg.setAttribute("aria-hidden", "true");
    const g = KINDS[box.dataset.graphic]((tag, attrs = {}) => {
      const e = document.createElementNS(NS, tag);
      for (const k in attrs) e.setAttribute(k, attrs[k]);
      svg.append(e); return e;
    });
    box.prepend(svg);
    let x = 0, y = 0, gx = 0, gy = 0, active = false, held = false, frame = 0, last = 0, help = null, shown = false;
    const tick = t => {
      const dt = clamp((t - last) / 1000, 0, 0.05), k = still.matches ? 1 : 1 - Math.exp(-8 * dt);
      last = t; x += (gx - x) * k; y += (gy - y) * k;
      const near = Math.hypot(gx - x, gy - y) < 0.2;
      if (near) { x = gx; y = gy; }
      const busy = g.draw(s, x, y, dt, active);
      frame = !near || busy ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };
    const move = e => {
      help?.real(e, !g.hands || held); s.demo = false;
      const r = svg.getBoundingClientRect();
      gx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1) * s.half; gy = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1) * H;
      s.gx = gx; s.gy = gy; svg.style.cursor = held ? "grabbing" : g.near?.(s) || "";
      active = true; box.classList.add("on"); wake();
    };
    const down = e => {
      move(e);
      held = Boolean(g.down?.(s));
      if (held) { try { box.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); move(e); }
    };
    const up = () => { if (held) { held = false; svg.style.cursor = "grab"; g.up(s); wake(); } };
    const rest = () => { up(); [gx, gy] = g.home(s); active = false; box.classList.remove("on"); wake(); };
    const leave = () => { rest(); help?.gone(); };
    if (box.closest(".stage")) help = guide(box, svg, s, () => g.home(s), (px, py) => { s.demo = true; gx = s.gx = px; gy = s.gy = py; active = true; box.classList.add("on"); wake(); }, rest, on => { if (on) g.down?.(s); else g.up?.(s); wake(); });
    box.addEventListener("pointerdown", down); box.addEventListener("pointerup", up); box.addEventListener("pointermove", move);
    box.addEventListener("pointerleave", leave); box.addEventListener("pointercancel", leave);
    box.addEventListener("touchstart", e => { if (held) e.preventDefault(); }, { passive: false });      // drag, do not scroll
    new ResizeObserver(() => {
      if (!svg.clientHeight) { shown = false; return; }
      s.half = H * svg.clientWidth / svg.clientHeight;
      const p = box.querySelector("p");      // writing in a drawing starts level with the caption under it
      s.inset = p ? (p.getBoundingClientRect().left + parseFloat(getComputedStyle(p).paddingLeft) - svg.getBoundingClientRect().left) * 2 * H / svg.clientHeight : 20;
      svg.setAttribute("viewBox", `${-s.half} ${-H} ${2 * s.half} ${2 * H}`);
      if (!active) { [x, y] = [gx, gy] = g.home(s); }
      g.draw(s, x, y, 0, active);
      if (!shown) { shown = true; help?.start(); }      // just come into view
    }).observe(svg);
  }

  /* The home page shows one drawing at a time. The arrows go round all of them. */
  for (const stage of document.querySelectorAll(".stage")) {
    const slides = [...stage.querySelectorAll(".graphic")];
    let at = 0;
    const go = step => {
      slides[at].hidden = true;
      at = (at + step + slides.length) % slides.length;
      slides[at].hidden = false;
    };
    stage.querySelector(".prev").addEventListener("click", () => go(-1));
    stage.querySelector(".next").addEventListener("click", () => go(1));
    stage.addEventListener("keydown", e => {
      if (e.key === "ArrowLeft") go(-1); else if (e.key === "ArrowRight") go(1);
    });
  }
})();
