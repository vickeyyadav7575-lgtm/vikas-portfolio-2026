/* =========================================================
   Portfolio motion: GSAP + ScrollTrigger + Lenis (all bundled in js/vendor)
   1. Setup & fallbacks     5. Hero idle loops + mouse parallax
   2. Smooth scroll         6. Particles
   3. Helpers               7. Scroll animations (each section)
   4. Loader + hero intro   8. Interactions (cursor, magnetic, tilt)
   ========================================================= */
(() => {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;
  const loader = $("#loader");

  /* ---------- 1. Image placeholders (photo, project images) ---------- */
  $$("img.asset").forEach((img) => {
    const ok = () => img.parentElement.classList.add("loaded");
    const bad = () => (img.style.display = "none");
    if (img.complete) img.naturalWidth ? ok() : bad();
    else { img.addEventListener("load", ok); img.addEventListener("error", bad); }
  });

  /* ---------- fallback: no GSAP, or reduced motion ---------- */
  const showStatic = () => {
    loader && loader.remove();
    $$("[data-count]").forEach((el) => (el.textContent = el.dataset.count));
    $$(".manifesto span").forEach((s) => (s.style.color = "var(--gold)"));
    const nav = $("#nav");
    addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 80), { passive: true });
    $$('a[href^="#"]').forEach((a) =>
      a.addEventListener("click", (e) => {
        const id = a.getAttribute("href");
        const t = id.length > 1 && $(id);
        if (t) { e.preventDefault(); t.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); }
      })
    );
  };
  if (!window.gsap || !window.ScrollTrigger || reduce) { showStatic(); return; }

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- 2. Smooth scroll ---------- */
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop(); // locked until the intro is done
  }
  $$('a[href^="#"]').forEach((a) =>
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      const target = id.length > 1 && $(id);
      if (!target) return;
      e.preventDefault();
      lenis ? lenis.scrollTo(target, { duration: 1.5 }) : target.scrollIntoView({ behavior: "smooth" });
    })
  );

  /* ---------- 3. Helpers ---------- */
  function splitChars(el) {
    const text = el.textContent;
    el.textContent = "";
    el.setAttribute("aria-label", text);
    [...text].forEach((c) => {
      const s = document.createElement("span");
      s.className = "ch"; s.setAttribute("aria-hidden", "true");
      s.textContent = c === " " ? " " : c;
      el.appendChild(s);
    });
    return $$(".ch", el);
  }
  function splitWords(el) {
    const text = el.textContent.trim();
    el.textContent = "";
    el.setAttribute("aria-label", text);
    text.split(/\s+/).forEach((word, i, arr) => {
      const outer = document.createElement("span"); outer.className = "w"; outer.setAttribute("aria-hidden", "true");
      const inner = document.createElement("span"); inner.className = "wi"; inner.textContent = word;
      outer.appendChild(inner); el.appendChild(outer);
      if (i < arr.length - 1) el.appendChild(document.createTextNode(" "));
    });
    return $$(".wi", el);
  }

  /* ---------- initial hero state ---------- */
  const nav = $("#nav");
  const heroChars = splitChars($("#heroTitle"));
  const heroFade = $$("[data-hero-fade]");
  const arms = $$(".arm");
  const icons = $$(".icon");
  // folded-down start angle for each arm (hand swings down toward the lap, then opens out)
  const foldFrom = { "arm-lu": -80, "arm-lm": -70, "arm-ru": 80, "arm-rm": 70 };

  gsap.set("#heroBg", { scale: 1.2, opacity: 0 });
  gsap.set("#glow", { opacity: 0, scale: 0.5 });
  gsap.set(["#wheel", "#halo"], { opacity: 0, scale: 0.55, rotation: -50 });
  gsap.set("#saint", { opacity: 0, y: 60, scale: 0.95, filter: "blur(16px)" });
  gsap.set(heroChars, { yPercent: 120, rotationX: -80, opacity: 0, transformOrigin: "50% 100%" });
  gsap.set(heroFade, { opacity: 0, y: 20 });
  gsap.set(nav, { yPercent: -100, opacity: 0 });
  arms.forEach((a) => {
    const k = Object.keys(foldFrom).find((c) => a.classList.contains(c));
    gsap.set(a, { rotation: foldFrom[k], scale: 0.55, opacity: 0 });
  });
  gsap.set(icons, { scale: 0, opacity: 0 });

  /* ---------- 4. Loader + hero intro (plays once) ---------- */
  const count = { v: 0 };
  const countEl = $("#loaderCount");
  const bar = $("#loaderBar");
  const paint = () => { countEl.textContent = Math.round(count.v); bar.style.transform = `scaleX(${count.v / 100})`; };

  // wait for the hero artwork so the intro never plays on half-loaded images
  const heroImgs = $$("#hero img").map((img) =>
    img.complete ? Promise.resolve() : new Promise((r) => { img.addEventListener("load", r); img.addEventListener("error", r); })
  );
  const ready = Promise.race([Promise.all(heroImgs), new Promise((r) => setTimeout(r, 6000))]);

  const intro = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });
  intro
    .to("#heroBg", { opacity: 1, scale: 1, duration: 2.4, ease: "power2.out" }, 0)
    .to("#glow", { opacity: 1, scale: 1, duration: 2.2 }, 0.2)
    .to(["#wheel", "#halo"], { opacity: 1, scale: 1, rotation: 0, duration: 2.4, ease: "expo.out", stagger: 0.15 }, 0.25)
    .to("#saint", { opacity: 1, y: 0, scale: 1, filter: "blur(0px)", duration: 1.8 }, 0.5)
    .to(heroChars, { yPercent: 0, rotationX: 0, opacity: 1, duration: 1.3, ease: "expo.out", stagger: 0.06 }, 0.7)
    .to(arms, { rotation: 0, scale: 1, opacity: 1, duration: 1.7, ease: "back.out(1.25)", stagger: 0.16 }, 1.35)
    .to(icons, { scale: 1, opacity: 1, duration: 1.1, ease: "back.out(2.2)", stagger: 0.11 }, 2.2)
    .to(heroFade, { opacity: 1, y: 0, duration: 1, stagger: 0.12 }, 1.5)
    .to(nav, { yPercent: 0, opacity: 1, duration: 1 }, 1.9)
    .add(() => { startIdle(); if (lenis) lenis.start(); ScrollTrigger.refresh(); }, 3.4);

  const wait = gsap.timeline();
  wait.to(count, { v: 88, duration: 1.4, ease: "power2.out", onUpdate: paint });
  ready.then(() => {
    wait.to(count, { v: 100, duration: 0.5, ease: "power2.inOut", onUpdate: paint })
      .to(".loader-inner", { opacity: 0, y: -30, duration: 0.5, ease: "power2.in" })
      .to(loader, { yPercent: -100, duration: 1, ease: "power4.inOut", onComplete: () => loader.remove() }, "-=0.1")
      .add(() => intro.play(), "-=0.6");
  });

  /* ---------- 5. Idle loops + mouse parallax ---------- */
  function startIdle() {
    gsap.to("#halo", { rotation: "+=360", duration: 90, ease: "none", repeat: -1 });
    gsap.to("#wheel", { rotation: "-=360", duration: 140, ease: "none", repeat: -1 });
    gsap.to("#glow", { scale: 1.08, opacity: 0.8, duration: 3.2, ease: "sine.inOut", yoyo: true, repeat: -1 });
    gsap.to("#saint", { scale: 1.012, duration: 3.6, ease: "sine.inOut", yoyo: true, repeat: -1 });
    // arms sway very slightly, each on its own beat
    arms.forEach((a, i) => {
      const dir = a.classList.contains("arm-lu") || a.classList.contains("arm-lm") ? -1 : 1;
      gsap.to(a, { rotation: dir * (2 + (i % 2)), duration: 2.6 + i * 0.5, ease: "sine.inOut", yoyo: true, repeat: -1, delay: i * 0.3 });
    });
    // tool icons float
    icons.forEach((ic) => {
      gsap.to(ic, { y: "random(-14, 14)", x: "random(-6, 6)", rotation: "random(-7, 7)", duration: "random(2.4, 3.8)", ease: "sine.inOut", yoyo: true, repeat: -1, delay: "random(0, 1)" });
    });
  }

  if (fine) {
    const layers = $$(".layer").map((el) => ({
      qx: gsap.quickTo(el, "x", { duration: 1.4, ease: "power3" }),
      qy: gsap.quickTo(el, "y", { duration: 1.4, ease: "power3" }),
      d: parseFloat(el.dataset.depth || 0),
    }));
    const titX = gsap.quickTo("#heroTitle", "x", { duration: 1.8, ease: "power3" });
    $("#hero").addEventListener("mousemove", (e) => {
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      layers.forEach((l) => { l.qx(nx * -l.d * 2); l.qy(ny * -l.d); });
      titX(nx * 36);
    });
  }

  /* ---------- 6. Particles ---------- */
  (function particles() {
    const c = $("#particles"), ctx = c.getContext("2d");
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const total = fine ? 70 : 28;
    let w = 0, h = 0, list = [], running = true;
    const make = (init) => ({ x: Math.random() * w, y: init ? Math.random() * h : h + 10, r: Math.random() * 1.8 + 0.4,
      s: Math.random() * 0.4 + 0.15, a: Math.random() * 0.6 + 0.2, d: Math.random() * Math.PI * 2 });
    const resize = () => { const r = c.getBoundingClientRect(); w = r.width; h = r.height; c.width = w * dpr; c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); list = Array.from({ length: total }, () => make(true)); };
    const frame = () => {
      if (running) {
        ctx.clearRect(0, 0, w, h);
        for (const p of list) {
          p.y -= p.s; p.d += 0.012; p.x += Math.sin(p.d) * 0.3;
          if (p.y < -10) Object.assign(p, make(false));
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fillStyle = `rgba(246,213,139,${p.a})`; ctx.fill();
        }
      }
      requestAnimationFrame(frame);
    };
    resize(); addEventListener("resize", resize);
    new IntersectionObserver(([e]) => (running = e.isIntersecting)).observe(c);
    frame();
  })();

  /* ---------- 7. Scroll animations ---------- */
  // hero: layers separate as you scroll away
  const heroST = { trigger: "#hero", start: "top top", end: "bottom top", scrub: true };
  gsap.to("#heroBg", { yPercent: 14, ease: "none", scrollTrigger: heroST });
  gsap.to("#heroTitle", { yPercent: 50, scale: 1.06, ease: "none", scrollTrigger: heroST });
  gsap.to("#stage", { yPercent: -7, ease: "none", scrollTrigger: heroST });
  gsap.to(".hero-kicker, .hero-bottom", { opacity: 0, ease: "none", scrollTrigger: { ...heroST, end: "35% top" } });

  // progress bar + nav state
  gsap.to("#progress", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.2 } });
  ScrollTrigger.create({ start: 80, end: "max", onToggle: (self) => nav.classList.toggle("scrolled", self.isActive) });

  // headings: words slide up from a mask
  $$(".split-words").forEach((el) => {
    const words = splitWords(el);
    gsap.from(words, { yPercent: 115, rotation: 4, duration: 1.1, ease: "expo.out", stagger: 0.08,
      scrollTrigger: { trigger: el, start: "top 88%", once: true } });
  });

  // generic fade-up
  $$("[data-reveal]").forEach((el) => {
    gsap.from(el, { opacity: 0, y: 60, duration: 1.1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 90%", once: true } });
  });

  // ABOUT: manifesto lights up word by word, wheel turns, branch sways
  gsap.to("#manifesto span", { color: "#d9ab52", stagger: 0.5, ease: "none",
    scrollTrigger: { trigger: "#manifesto", start: "top 85%", end: "bottom 50%", scrub: true } });
  gsap.to("#portraitWheel", { rotation: 140, ease: "none", scrollTrigger: { trigger: "#about", start: "top bottom", end: "bottom top", scrub: true } });
  gsap.to(".branch", { rotation: 3, duration: 4, ease: "sine.inOut", yoyo: true, repeat: -1 });
  gsap.fromTo(".portrait-frame .ph-wrap", { scale: 1.15, yPercent: -4 }, { scale: 1.15, yPercent: 4, ease: "none",
    scrollTrigger: { trigger: ".portrait", start: "top bottom", end: "bottom top", scrub: true } });

  // WORK: pillars slide in, watermark drifts, cards stagger
  gsap.from(".pillar-l", { xPercent: -60, opacity: 0, duration: 1.6, ease: "power3.out", scrollTrigger: { trigger: "#work", start: "top 70%", once: true } });
  gsap.from(".pillar-r", { xPercent: 60, opacity: 0, duration: 1.6, ease: "power3.out", scrollTrigger: { trigger: "#work", start: "top 70%", once: true } });
  gsap.fromTo("#workMark", { xPercent: -6 }, { xPercent: 6, ease: "none", scrollTrigger: { trigger: "#work", start: "top bottom", end: "bottom top", scrub: true } });

  // IMPACT: ornaments + archer drift, counters
  gsap.fromTo(".impact .myth-l", { y: 40 }, { y: -60, ease: "none", scrollTrigger: { trigger: "#impact", start: "top bottom", end: "bottom top", scrub: true } });
  gsap.fromTo(".impact .myth-r", { y: 60 }, { y: -40, ease: "none", scrollTrigger: { trigger: "#impact", start: "top bottom", end: "bottom top", scrub: true } });
  gsap.fromTo(".archer", { opacity: 0.15, xPercent: -8 }, { opacity: 0.55, xPercent: 0, ease: "none", scrollTrigger: { trigger: "#impact", start: "top 70%", end: "bottom 60%", scrub: true } });
  $$("[data-count]").forEach((el) => {
    const end = parseFloat(el.dataset.count), o = { v: 0 };
    gsap.to(o, { v: end, duration: 2, ease: "power2.out", onUpdate: () => (el.textContent = Math.round(o.v)),
      scrollTrigger: { trigger: el, start: "top 90%", once: true } });
  });

  // PRODUCTS: ornaments float
  gsap.to(".myth-garuda", { y: -18, duration: 3.4, ease: "sine.inOut", yoyo: true, repeat: -1 });
  gsap.to(".myth-conch", { y: 16, rotation: 4, duration: 4, ease: "sine.inOut", yoyo: true, repeat: -1 });

  // CTA: the sage "writes" on the scroll
  gsap.from(".desk-saint", { opacity: 0, y: 50, duration: 1.4, ease: "power3.out", scrollTrigger: { trigger: "#desk", start: "top 80%", once: true } });
  gsap.from(".desk-arm", { opacity: 0, x: -30, duration: 1.2, ease: "power3.out", stagger: 0.2, scrollTrigger: { trigger: "#desk", start: "top 75%", once: true } });
  const write = gsap.timeline({ repeat: -1, paused: true });
  write.to("#armPen", { rotation: 2.4, x: 5, duration: 0.45, ease: "sine.inOut" })
       .to("#armPen", { rotation: -1.4, x: -3, duration: 0.5, ease: "sine.inOut" })
       .to("#armPen", { rotation: 1.6, x: 6, duration: 0.4, ease: "sine.inOut" })
       .to("#armPen", { rotation: 0, x: 0, duration: 0.6, ease: "sine.inOut" });
  gsap.to("#armHand", { rotation: -1.2, duration: 2.4, ease: "sine.inOut", yoyo: true, repeat: -1 });
  ScrollTrigger.create({ trigger: "#desk", start: "top 85%", end: "bottom 10%", onToggle: (s) => (s.isActive ? write.play() : write.pause()) });

  /* ---------- 8. Interactions ---------- */
  if (fine) {
    const cur = $("#cursor"), dot = $("#cursorDot");
    gsap.set([cur, dot], { opacity: 0 });
    addEventListener("mousemove", () => gsap.to([cur, dot], { opacity: 1, duration: 0.4 }), { once: true });
    const cx = gsap.quickTo(cur, "x", { duration: 0.45, ease: "power3" }), cy = gsap.quickTo(cur, "y", { duration: 0.45, ease: "power3" });
    const dx = gsap.quickTo(dot, "x", { duration: 0.08 }), dy = gsap.quickTo(dot, "y", { duration: 0.08 });
    addEventListener("mousemove", (e) => { cx(e.clientX); cy(e.clientY); dx(e.clientX); dy(e.clientY); });
    document.addEventListener("mouseover", (e) => cur.classList.toggle("hover", !!e.target.closest("[data-hover]")));

    $$(".magnetic").forEach((el) => {
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.35, y: (e.clientY - r.top - r.height / 2) * 0.35, duration: 0.4, ease: "power3.out" });
      });
      el.addEventListener("mouseleave", () => gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1, 0.4)" }));
    });

    $$(".tilt").forEach((el) => {
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.setProperty("--mx", `${px * 100}%`); el.style.setProperty("--my", `${py * 100}%`);
        gsap.to(el, { rotationY: (px - 0.5) * 9, rotationX: (0.5 - py) * 9, transformPerspective: 900, duration: 0.5, ease: "power2.out" });
      });
      el.addEventListener("mouseleave", () => gsap.to(el, { rotationX: 0, rotationY: 0, duration: 0.9, ease: "power3.out" }));
    });
  }

  addEventListener("load", () => ScrollTrigger.refresh());
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
