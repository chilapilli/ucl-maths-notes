/* Six small drawings, one per module. Each follows the cursor and drifts home when it leaves.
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

    /* Algebra 3: a symmetric matrix sends the unit circle to an ellipse whose axes are its eigenvectors.
       The cursor holds the image of (1, 0). */
    spectral(add) {
      const U = 80, grid = add("path", { "stroke-width": 1.4, opacity: 0.5 }), circle = add("circle", { r: U, "stroke-dasharray": "2 9" });
      const axes = add("path"), ellipse = add("path", { "stroke-width": 4.5 }), dot = add("path", { "stroke-width": 16 });
      return { home: () => [165, -60], draw(s, x, y) {
        const p = clamp(x, -270, 270) / U, q = clamp(y, -190, 190) / U, D = 1;
        const at = (u, v) => [U * (p * u + q * v), U * (q * u + D * v)], n = 14;
        grid.setAttribute("d", range(-n, n, 2 * n).map(i => line([at(i, -n), at(i, n)]) + line([at(-n, i), at(n, i)])).join(""));
        ellipse.setAttribute("d", line(range(0, 2 * Math.PI, 120).map(t => at(Math.cos(t), Math.sin(t)))));
        const t = Math.atan2(2 * q, p - D) / 2;
        axes.setAttribute("d", [t, t + Math.PI / 2].map(t => line([at(-Math.cos(t), -Math.sin(t)), at(Math.cos(t), Math.sin(t))])).join(""));
        dot.setAttribute("d", dots([at(1, 0)]));
      } };
    },

    /* Methods 3: a chain of fixed length hanging from two points, the second under the cursor. */
    catenary(add) {
      const rope = add("path"), links = add("path", { "stroke-width": 11 }), ends = add("path", { "stroke-width": 22 });
      const top = -150, left = s => -Math.min(0.68 * s.half, 225);
      return { home: s => [-left(s), top], draw(s, x, y) {
        const ax = left(s), L = 2.6 * -ax + 50;
        let dx = x - ax, dy = clamp(y, -205, 110) - top;
        const d = Math.hypot(dx, dy), k = d > 0.985 * L ? 0.985 * L / d : 1;
        dx *= k; dy *= k;
        if (Math.abs(dx) < 3) dx = dx < 0 ? -3 : 3;
        const dir = Math.sign(dx), h = Math.abs(dx), v = -dy;          // v is the rise from the first end to the second
        const S = Math.sqrt(L * L - v * v) / h;
        let lo = 1e-4, hi = 14;                                        // solve sinh(u)/u = S
        for (let i = 0; i < 50; i++) { const u = (lo + hi) / 2; Math.sinh(u) / u < S ? lo = u : hi = u; }
        const a = h / (lo + hi), c = h / 2 - a * Math.atanh(v / L), s0 = a * Math.sinh(-c / a), y0 = Math.hypot(a, s0);
        const at = l => [ax + dir * (c + a * Math.asinh((s0 + l) / a)), top - (Math.hypot(a, s0 + l) - y0)];
        rope.setAttribute("d", line(range(0, L, 90).map(at)));
        links.setAttribute("d", dots(range(0, L, 26).map(at)));
        ends.setAttribute("d", dots([at(0), at(L)]));
      } };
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

    /* Analysis 1: x_n = (-1)^n / n^0.8 tends to 0. The cursor's height sets epsilon, and N is where the terms stay inside. */
    limit(add) {
      const band = add("rect", { class: "tint" }), edges = add("path", { "stroke-dasharray": "2 9" }), axis = add("path", { "stroke-width": 1.4 });
      const wall = add("path"), out = add("path", { "stroke-width": 15 }), hole = add("path", { "stroke-width": 9.5, class: "hollow" }), inside = add("path", { "stroke-width": 15 });
      const eps = add("text"), big = add("text"); eps.textContent = "ε"; big.textContent = "N";
      const gap = 27;
      return { home: () => [0, -58], draw(s, x, y) {
        const e = clamp(Math.abs(y), 17, 205), w = s.half, count = Math.floor((2 * w - 40) / gap);
        const pts = range(1, count, count - 1).map(n => [-w + 14 + n * gap, 200 * (n % 2 ? 1 : -1) / n ** 0.8]);
        let N = 0; pts.forEach((p, i) => { if (Math.abs(p[1]) >= e) N = i + 1; });
        const wx = -w + 14 + (N + 0.5) * gap;
        for (const [k, v] of Object.entries({ x: -w, y: -e, width: 2 * w, height: 2 * e })) band.setAttribute(k, v);
        edges.setAttribute("d", line([[-w, -e], [w, -e]]) + line([[-w, e], [w, e]]));
        axis.setAttribute("d", line([[-w, 0], [w, 0]]));
        wall.setAttribute("d", line([[wx, -H], [wx, H]]));
        const outer = dots(pts.slice(0, N));
        out.setAttribute("d", outer); hole.setAttribute("d", outer);
        inside.setAttribute("d", dots(pts.slice(N)));
        eps.setAttribute("x", w > 420 ? w - 130 : w - 34); eps.setAttribute("y", e > 190 ? -e + 30 : -e - 10);
        big.setAttribute("x", wx + 10); big.setAttribute("y", H - 12);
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
    }
  };

  for (const box of document.querySelectorAll("[data-graphic]")) {
    const svg = document.createElementNS(NS, "svg"), s = { half: 300 };
    svg.setAttribute("aria-hidden", "true");
    const g = KINDS[box.dataset.graphic]((tag, attrs = {}) => {
      const e = document.createElementNS(NS, tag);
      for (const k in attrs) e.setAttribute(k, attrs[k]);
      svg.append(e); return e;
    });
    box.prepend(svg);
    let x = 0, y = 0, gx = 0, gy = 0, active = false, frame = 0, last = 0;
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
      const r = svg.getBoundingClientRect();
      gx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1) * s.half; gy = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1) * H;
      active = true; box.classList.add("on"); wake();
    };
    const leave = () => { [gx, gy] = g.home(s); active = false; box.classList.remove("on"); wake(); };
    box.addEventListener("pointerdown", move); box.addEventListener("pointermove", move);
    box.addEventListener("pointerleave", leave); box.addEventListener("pointercancel", leave);
    new ResizeObserver(() => {
      if (!svg.clientHeight) return;
      s.half = H * svg.clientWidth / svg.clientHeight;
      svg.setAttribute("viewBox", `${-s.half} ${-H} ${2 * s.half} ${2 * H}`);
      if (!active) { [x, y] = [gx, gy] = g.home(s); }
      g.draw(s, x, y, 0, active);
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
