(() => {
  const $ = id => document.getElementById(id);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Menu */
  const menu = $("menu"), toggle = $("navToggle");
  const setMenu = open => { menu.classList.toggle("open", open); toggle.setAttribute("aria-expanded", open); };
  toggle.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
  menu.addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });
  addEventListener("keydown", e => { if (e.key === "Escape" && menu.classList.contains("open")) { setMenu(false); toggle.focus(); } });

  /* Phone demo: send the last document, then allow a replay. Nothing is uploaded. */
  const btn = $("scrBtn");
  let sent = false;
  btn.addEventListener("click", () => {
    sent = !sent;
    $("lastDoc").classList.toggle("done", sent);
    $("lastState").textContent = sent ? "Sent" : "Needed";
    $("scrTitle").textContent = sent ? "That’s everything we need" : "One thing left to send";
    $("scrSub").textContent = sent ? "Back to choosing your car." : "It takes 2 minutes or less.";
    $("scrBar").style.width = sent ? "100%" : "";
    btn.textContent = sent ? "Start again" : "Add a photo";
    $("scrLive").textContent = sent ? "Proof of address sent. That’s everything we need." : "Example reset.";
  });

  /* Hero road: lane dashes in perspective. They roll to a stop on load, then move as you scroll. */
  const HORIZON = 216, DEPTH = 584, N = 16, NS = "http://www.w3.org/2000/svg";
  const dashes = Array.from({ length: N }, () => $("dashes").appendChild(document.createElementNS(NS, "path")));
  const drawRoad = offset => {
    const shift = ((offset % 1) + 1) % 1;
    dashes.forEach((p, i) => {
      const z = .6 + (i - shift) * .8, near = Math.max(.6, z), far = z + .42;
      if (far <= near) return p.setAttribute("d", "");
      const a = 1 / near, b = 1 / far, w = 13;
      const y1 = HORIZON + DEPTH * a, y2 = HORIZON + DEPTH * b;
      p.setAttribute("d", `M${720 - w * a} ${y1}L${720 - w * b} ${y2}H${720 + w * b}L${720 + w * a} ${y1}Z`);
    });
  };

  /* Route: the car follows the road as you scroll */
  const route = $("route"), car = $("car"), lane = $("lane");
  const length = lane.getTotalLength(), narrow = matchMedia("(max-width: 860px)");
  const placeCar = () => {
    const r = route.getBoundingClientRect();
    const t = Math.min(.96, Math.max(.04, (innerHeight * .55 - r.top) / r.height));
    if (narrow.matches) { car.style.transform = `translateY(${t * r.height}px) rotate(180deg)`; return; }
    /* match the car's height on the page to the scroll position, not to path length */
    let lo = 0, hi = length;
    for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (lane.getPointAtLength(m).y < t * 1760) lo = m; else hi = m; }
    const p = lane.getPointAtLength(lo), q = lane.getPointAtLength(Math.min(length, lo + 4)), o = lane.getPointAtLength(Math.max(0, lo - 4));
    const k = r.width / 1200, angle = Math.atan2(q.y - o.y, q.x - o.x) * 180 / Math.PI + 90;
    car.style.transform = `translate(${p.x * k}px, ${p.y * k}px) rotate(${angle}deg) scale(${k})`;
  };

  let intro = 0, queued = false;
  const paint = () => { queued = false; if (!still) drawRoad(intro + scrollY * .004); placeCar(); };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  drawRoad(0);
  placeCar();
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  addEventListener("load", queue);
  if (!still) {
    const start = performance.now();
    const run = now => {
      const t = Math.min(1, Math.max(0, (now - start) / 2600));
      intro = 9 * (1 - Math.pow(1 - t, 3));
      paint();
      if (t < 1) requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  }
})();
