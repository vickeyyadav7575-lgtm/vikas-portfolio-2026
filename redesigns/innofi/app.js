(() => {
  const $ = id => document.getElementById(id);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => t * t * (3 - 2 * t);

  /* Menu */
  const menu = $("menu"), toggle = $("navToggle");
  const setMenu = open => { menu.classList.toggle("open", open); toggle.setAttribute("aria-expanded", open); };
  toggle.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
  menu.addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });
  addEventListener("keydown", e => { if (e.key === "Escape" && menu.classList.contains("open")) { setMenu(false); toggle.focus(); } });

  /* Phone: stacked layers give the body its thickness */
  const phone = $("phone");
  for (let i = 12; i >= 1; i--) {
    const layer = document.createElement("div");
    layer.className = "edge";
    layer.style.transform = `translateZ(${-i + 1}px)`;
    phone.insertBefore(layer, phone.lastElementChild);
  }

  /* Phone demo: send the last document, then allow a replay. Nothing is uploaded. */
  const btn = $("scrBtn");
  let sent = false;
  btn.addEventListener("click", () => {
    sent = !sent;
    $("lastTick").classList.toggle("on", sent);
    $("lastState").textContent = sent ? "Sent" : "Needed";
    $("scrTitle").textContent = sent ? "That’s everything" : "One thing left to send";
    $("scrSub").textContent = sent ? "Back to choosing your car." : "It takes 2 minutes or less.";
    $("ringFill").style.strokeDasharray = sent ? "100 100" : "";
    $("ringNum").textContent = sent ? "3 of 3" : "2 of 3";
    btn.textContent = sent ? "Start again" : "Add a photo";
    $("scrLive").textContent = sent ? "Proof of address sent. That’s everything." : "Example reset.";
  });

  /* Statement: split into words so each can light up */
  const say = $("say");
  const words = say.textContent.split(" ").map((w, i) => {
    const s = document.createElement("span");
    s.textContent = w;
    if (w === "InnoFi") s.className = "brand";
    if (!i) say.textContent = ""; else say.append(" ");
    say.append(s);
    return s;
  });

  /* Dial ticks */
  const NS = "http://www.w3.org/2000/svg", TICKS = 61;
  const ticks = Array.from({ length: TICKS }, (_, i) => {
    const a = Math.PI * (1 - (i + 3) / (TICKS + 5)), major = i % 10 === 0, r1 = 432, r0 = major ? 386 : 408;
    const l = document.createElementNS(NS, "line");
    l.setAttribute("x1", 500 + r0 * Math.cos(a)); l.setAttribute("y1", 520 - r0 * Math.sin(a));
    l.setAttribute("x2", 500 + r1 * Math.cos(a)); l.setAttribute("y2", 520 - r1 * Math.sin(a));
    l.setAttribute("stroke-width", major ? 6 : 3);
    return $("ticks").appendChild(l);
  });
  const setDial = t => {
    const deg = -80 + 150 * t;
    $("needle").style.transform = `rotate(${deg}deg)`;
    ticks.forEach((l, i) => {
      const at = -90 + 180 * (i + 3) / (TICKS + 5);
      l.setAttribute("stroke", at <= deg ? (at > 40 ? "#FFCB2E" : "#5E90FB") : "#34406F");
    });
  };

  /* Four stops: the car follows the road as you scroll */
  const route = $("route"), car = $("car"), lane = $("lane");
  const length = lane.getTotalLength(), narrow = matchMedia("(max-width: 860px)");
  const placeCar = () => {
    const r = route.getBoundingClientRect();
    const t = clamp((innerHeight * .55 - r.top) / r.height, .04, .96);
    if (narrow.matches) { car.style.transform = `translateY(${t * r.height}px) rotate(180deg)`; return; }
    /* match the car's height on the page to the scroll position, not to path length */
    let lo = 0, hi = length;
    for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (lane.getPointAtLength(m).y < t * 1760) lo = m; else hi = m; }
    const p = lane.getPointAtLength(lo), q = lane.getPointAtLength(Math.min(length, lo + 4)), o = lane.getPointAtLength(Math.max(0, lo - 4));
    const k = r.width / 1200, angle = Math.atan2(q.y - o.y, q.x - o.x) * 180 / Math.PI + 90;
    car.style.transform = `translate(${p.x * k}px, ${p.y * k}px) rotate(${angle}deg) scale(${k})`;
  };

  /* Everything tied to scroll position */
  const rig = $("rig"), gauge = $("gauge"), about = $("about");
  const onScroll = () => {
    placeCar();
    if (still) return;
    const vh = innerHeight;
    /* the phone is flat at the top of the page and upright once it is centred */
    const rigTop = rig.getBoundingClientRect().top + scrollY;
    rig.style.setProperty("--p", ease(clamp(scrollY / Math.max(240, rigTop - 90))).toFixed(4));
    const s = say.getBoundingClientRect();
    const lit = clamp((vh * .82 - s.top) / (s.height + vh * .3)) * (words.length + 4);
    words.forEach((w, i) => w.style.setProperty("--on", clamp((lit - i) / 4).toFixed(3)));
    const g = gauge.getBoundingClientRect();
    setDial(ease(clamp((vh * .85 - g.top) / (vh * .6))));
    const a = about.getBoundingClientRect();
    about.style.setProperty("--o", ease(clamp((vh - a.top) / (vh * .85))).toFixed(4));
  };
  let queued = false;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; onScroll(); }); } };
  setDial(1);
  onScroll();
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  addEventListener("load", queue);

  /* Hero road: long-exposure headlights running to the horizon */
  const cv = $("trails"), ctx = cv.getContext("2d"), hero = $("top");
  let W = 0, H = 0, horizon = 0, seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const COLORS = ["255,255,255", "190,210,255", "94,144,251", "57,119,253", "255,203,46"];
  const trails = Array.from({ length: 84 }, (_, i) => {
    const left = i % 2 === 0;
    return {
      x: (left ? -1 : 1) * (1.5 + Math.floor(rnd() * 3) * 1.9 + (rnd() - .5) * 1.1),
      y: .12 + rnd() * .75,
      len: 9 + rnd() * 26,
      off: rnd() * 70,
      v: (left ? -1 : 1) * (.7 + rnd() * .7),
      c: COLORS[left ? (rnd() < .22 ? 4 : rnd() < .6 ? 0 : 1) : (rnd() < .55 ? 2 : 3)],
      w: .5 + rnd() * 1.1
    };
  });
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = hero.clientWidth; H = hero.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    horizon = rig.offsetTop + 40;
    hero.style.background = `linear-gradient(#060A1C 0,#0A1239 ${horizon * .5}px,#1E3DA4 ${horizon}px,#0B1440 ${horizon + 3}px,#060A1C ${horizon + 420}px)`;
  };
  const F = () => Math.max(300, Math.min(W * .52, 760));
  const project = (x, y, z) => {
    const f = F();
    return [W / 2 + f * x / z, horizon + f * (1.35 - y) / z];
  };
  const RANGE = 70;
  const draw = time => {
    ctx.clearRect(0, 0, W, H);
    /* hills */
    ctx.fillStyle = "#0B1440";
    ctx.beginPath(); ctx.moveTo(0, horizon + 5);
    for (let i = 0; i <= 60; i++) {
      const u = i / 60, h = 26 + 34 * Math.pow(Math.sin(u * 7.3 + 1), 2) * (.5 + Math.pow(u - .5, 2) * 3) + 9 * Math.sin(u * 17);
      ctx.lineTo(u * W, horizon - h * Math.min(1, W / 900));
    }
    ctx.lineTo(W, horizon + 5); ctx.fill();
    /* road edges */
    ctx.strokeStyle = "rgba(190,205,255,.35)";
    for (const ex of [-7.6, 7.6]) {
      ctx.lineWidth = 1.5; ctx.beginPath();
      for (let z = 1; z < 90; z *= 1.12) ctx.lineTo(...project(ex, 0, z));
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "lighter";
    for (const t of trails) {
      const near = Math.max(.7, (((t.off + time * t.v * 9) % RANGE) + RANGE) % RANGE), far = near + t.len;
      /* straight in perspective, so each trail is one tapered shape with a soft fade at both ends */
      const [x1, y1] = project(t.x, t.y, near), [x2, y2] = project(t.x, t.y, far);
      const d = Math.hypot(x2 - x1, y2 - y1) || 1, nx = (y2 - y1) / d / 2, ny = -(x2 - x1) / d / 2;
      const w1 = clamp(t.w * 24 / near, .7, 9), w2 = clamp(t.w * 24 / far, .7, 9);
      const alpha = clamp((RANGE - near) / 25) * clamp((near - .7) / 1.2, .25, 1);
      const g = ctx.createLinearGradient(x1, y1, x2, y2);
      g.addColorStop(0, `rgba(${t.c},0)`);
      g.addColorStop(.35, `rgba(${t.c},${(alpha * .9).toFixed(3)})`);
      g.addColorStop(1, `rgba(${t.c},${(alpha * .25).toFixed(3)})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x1 + nx * w1, y1 + ny * w1); ctx.lineTo(x2 + nx * w2, y2 + ny * w2);
      ctx.lineTo(x2 - nx * w2, y2 - ny * w2); ctx.lineTo(x1 - nx * w1, y1 - ny * w1);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  };
  let clock = 2, last = 0, visible = true, running = false, lastY = scrollY, boost = 3.5;
  const frame = now => {
    if (!visible || document.hidden) { running = false; return; }
    const dt = Math.min(.05, (now - last) / 1000 || 0);
    last = now;
    /* fast on arrival, easing to a slow cruise; scrolling adds speed */
    boost = Math.max(boost, 1 + Math.min(4, Math.abs(scrollY - lastY) / 14));
    lastY = scrollY;
    boost += (.45 - boost) * Math.min(1, dt * 1.6);
    clock += dt * boost;
    draw(clock);
    requestAnimationFrame(frame);
  };
  const start = () => { if (!running && !still) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
  const resize = () => { if (hero.clientWidth !== W || hero.clientHeight !== H || !horizon) { size(); draw(clock); } };
  resize();
  addEventListener("resize", resize);
  addEventListener("load", () => { size(); draw(clock); });
  document.addEventListener("visibilitychange", start);
  new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) start(); }).observe(hero);
  start();
})();
