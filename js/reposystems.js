/* RepoSystems case study: tow-truck opening, one-time reveals, scroll depth and section navigation.
   The page is complete without this file; it only adds motion. */
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* a picture that does not exist yet hides its frame (add ?edit to the address to keep it) */
  $$(".shot img").forEach((img) => {
    const gone = () => {
      if (/[?&]edit\b/.test(location.search)) return;
      const fig = img.closest("figure"), grid = fig.parentElement;
      fig.hidden = true;
      if (grid.classList.contains("two") && [...grid.children].every((c) => c.hidden)) grid.hidden = true;
    };
    img.addEventListener("error", gone);
    if (img.complete && img.getAttribute("src") && !img.naturalWidth && img.loading !== "lazy") gone();
  });

  /* ---------- opening: the truck drives in, uncovers the name and stops beside it ---------- */
  const intro = $("#intro"), rig = $("#rig"), name = $("#name"), lane = $("#lane"), bob = $("#bob");
  let frame = 0, safety = 0, running = false;

  // where the truck parks: its front bumper lines up with the end of the title (kept fully on screen)
  const parkAt = () => {
    const n = name.getBoundingClientRect(), w = rig.offsetWidth, room = intro.clientWidth;
    return Math.max(8, Math.min(room - w - 8, n.right - w));
  };
  const finish = () => {
    cancelAnimationFrame(frame);
    clearTimeout(safety);
    running = false;
    rig.style.setProperty("--tx", `${parkAt()}px`);
    name.style.removeProperty("--shown");
    bob.style.removeProperty("--by");
    bob.style.removeProperty("--pitch");
    intro.classList.remove("driving");
    intro.classList.add("arrived");
  };
  const drive = () => {
    if (reduce || scrollY > innerHeight * 0.5) { finish(); return; }
    cancelAnimationFrame(frame);
    clearTimeout(safety);
    running = true;
    intro.classList.add("driving");
    intro.classList.remove("arrived");
    name.style.setProperty("--shown", "0%");
    const w = rig.offsetWidth, from = -w - 40, to = parkAt();
    const wheelRadius = (34 / 640) * w;
    const DURATION = 3200;
    let start = 0;
    safety = setTimeout(finish, DURATION + 1500);   // never leave the title hidden, even if frames stop
    const step = (now) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / DURATION);
      const eased = 1 - Math.pow(1 - t, 3.4);        // fast approach, long gentle braking
      const speed = Math.pow(1 - t, 2.4);
      const x = from + (to - from) * eased;
      const travelled = x - from;
      rig.style.setProperty("--tx", `${x}px`);
      rig.style.setProperty("--spin", `${(travelled / wheelRadius) * 57.3}deg`);   // wheels roll the real distance
      lane.style.setProperty("--lane", `${-travelled * 0.55}px`);                   // road slides past
      bob.style.setProperty("--by", `${Math.sin(now / 55) * 2.4 * speed}px`);
      const brake = t > 0.6 ? Math.sin(((t - 0.6) / 0.4) * Math.PI * 2) * (1 - t) * 3 : 0;
      bob.style.setProperty("--pitch", `${brake}deg`);                             // nose dips, then settles
      const n = name.getBoundingClientRect();
      name.style.setProperty("--shown", `${Math.max(0, Math.min(102, ((x + w * 0.96 - n.left) / n.width) * 100))}%`);
      if (t < 1) frame = requestAnimationFrame(step);
      else finish();
    };
    frame = requestAnimationFrame(step);
  };
  const ready = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 900))]) : Promise.resolve();
  if (!reduce) { intro.classList.add("driving"); name.style.setProperty("--shown", "0%"); safety = setTimeout(finish, 6000); }
  ready.then(drive);
  $("#replay").addEventListener("click", drive);
  addEventListener("resize", () => { if (!running) finish(); });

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

  /* ---------- scroll: progress, current section, screenshot depth, process route ---------- */
  const bar = $("#progress"), links = $$("#toc a"), toc = $("#toc");
  const sections = links.map((a) => document.getElementById(a.hash.slice(1)));
  const devices = $$(".device"), route = $("#route"), steps = $$("#route li"), roads = $$(".road-bg");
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
    if (reduce) { steps.forEach((s) => s.classList.add("on")); return; }

    devices.forEach((d) => {
      const r = d.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const p = Math.max(0, Math.min(1, (innerHeight - r.top) / (innerHeight * 0.8)));
      d.style.setProperty("--rise", `${(1 - p) * 14}deg`);   // lies back, then stands up as you arrive
      d.style.setProperty("--sc", (0.92 + p * 0.08).toFixed(3));
    });
    const rr = route.getBoundingClientRect();
    const fill = Math.max(0, Math.min(1, (innerHeight * 0.85 - rr.top) / (innerHeight * 0.55)));
    route.style.setProperty("--fill", fill.toFixed(3));
    steps.forEach((s, i) => s.classList.toggle("on", fill >= i / (steps.length - 1) - 0.02));
    roads.forEach((s) => s.style.setProperty("--par", `${s.getBoundingClientRect().top * -0.25}px`));
  };
  const request = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", request);
  update();

  /* pointer tilt on the big screenshots */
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
