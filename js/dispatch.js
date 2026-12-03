/* RepoDispatch case study: the dispatched-route opening, one-time reveals, scroll depth and section navigation.
   The page is complete without this file; it only adds motion. */
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- opening: the truck drives the route, each stop lights, the activity feed fills ---------- */
  const intro = $("#intro"), route = $("#route"), truck = $("#truck"), stops = $$("#stops > g"), feed = $$(".feed li"), map = $("#map");
  const total = route.getTotalLength();
  // how far along the route each stop sits
  const at = stops.map((g) => {
    const [x, y] = g.getAttribute("transform").match(/-?\d+/g).map(Number);
    let best = 0, dist = Infinity;
    for (let l = 0; l <= total; l += 5) {
      const p = route.getPointAtLength(l), d = Math.hypot(p.x - x, p.y - y);
      if (d < dist) { dist = d; best = l; }
    }
    return best;
  });
  const place = (length) => {
    const p = route.getPointAtLength(length), q = route.getPointAtLength(Math.max(0, length - 6));
    const angle = Math.atan2(p.y - q.y, p.x - q.x) * 57.2958;
    truck.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${angle})`);
    route.style.strokeDasharray = `${length} ${total}`;
    stops.forEach((g, i) => g.classList.toggle("on", length >= at[i] - 4));
    feed.forEach((li, i) => li.classList.toggle("on", length / total >= (i + 1) / (feed.length + 0.2)));
  };
  // on tall screens the map is cropped, so keep the finish of the route in view
  const frameMap = () => map.setAttribute("preserveAspectRatio", innerWidth < 900 ? "xMidYMax meet" : "xMidYMid slice");
  frameMap();
  let frame = 0, safety = 0;
  const finish = () => { cancelAnimationFrame(frame); clearTimeout(safety); place(total); intro.classList.remove("driving"); };
  const drive = () => {
    if (reduce || scrollY > innerHeight * 0.5) { finish(); return; }
    cancelAnimationFrame(frame);
    clearTimeout(safety);
    intro.classList.add("driving");
    const DURATION = 4200;
    let start = 0;
    safety = setTimeout(finish, DURATION + 1500);
    place(0);
    const step = (now) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / DURATION);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;   // pulls away gently, brakes gently
      place(total * eased);
      if (t < 1) frame = requestAnimationFrame(step); else finish();
    };
    frame = requestAnimationFrame(step);
  };
  drive();
  $("#replay").addEventListener("click", drive);
  addEventListener("resize", frameMap);

  /* ---------- reveals: play once, never stay hidden ---------- */
  if (!reduce && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      let order = 0;
      entries.filter((e) => e.isIntersecting).forEach(({ target }) => {
        const cls = target.hasAttribute("data-mask") ? "play-mask" : "play-in";
        target.style.setProperty("--d", `${order++ * 0.09}s`);
        target.classList.add(cls);
        target.addEventListener("animationend", () => target.classList.remove(cls), { once: true });
        io.unobserve(target);
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    $$("[data-in], [data-mask]").forEach((el) => io.observe(el));
  }

  /* ---------- scroll: progress, current section, screenshot depth, timeline ---------- */
  const bar = $("#progress"), links = $$("#toc a"), toc = $("#toc");
  const sections = links.map((a) => document.getElementById(a.hash.slice(1)));
  const devices = $$(".device"), timeline = $("#timeline");
  let active = -2, queued = false;
  const update = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    let now = -1;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= innerHeight * 0.35) now = i; });
    if (now !== active) {
      active = now;
      links.forEach((a, i) => (i === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
      const a = links[now];
      toc.scrollLeft = a ? a.offsetLeft - toc.offsetLeft - (toc.clientWidth - a.offsetWidth) / 2 : 0;
    }
    if (reduce) return;
    devices.forEach((d) => {
      const r = d.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const p = Math.max(0, Math.min(1, (innerHeight - r.top) / (innerHeight * 0.8)));
      d.style.setProperty("--rise", `${(1 - p) * 14}deg`);
      d.style.setProperty("--sc", (0.92 + p * 0.08).toFixed(3));
    });
    const r = timeline.getBoundingClientRect();
    timeline.style.setProperty("--fill", Math.max(0, Math.min(1, (innerHeight * 0.7 - r.top) / r.height)).toFixed(3));
  };
  const request = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", request);
  update();

  if (!reduce && matchMedia("(pointer: fine)").matches) {
    devices.forEach((d) => {
      d.addEventListener("pointermove", (e) => {
        const r = d.getBoundingClientRect();
        d.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 3}deg`);
      });
      d.addEventListener("pointerleave", () => d.style.setProperty("--ry", "0deg"));
    });
  }
})();
