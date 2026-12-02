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
    document.documentElement.classList.add("static");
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

  // old bookmarks to the removed contact section go to the contact page
  if (location.hash === "#contact") { location.replace("contact.html"); return; }

  /* ---------- 2. Smooth scroll ---------- */
  let lenis = null;
  const VIDEOS = { journey: "", work: "" }; // see README: e.g. journey: "assets/video/journey.mp4"
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop(); // locked until the intro is done
  }
  // nav / anchor links: pinned scenes scroll to their trigger point (see goTo in section 7)
  $$('a[href^="#"]').forEach((a) =>
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href").slice(1);
      if (!id) return;
      e.preventDefault();
      goTo(id);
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
  gsap.set("#chapter", { opacity: 0 });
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
  /* a golden plasma orb ignites in the dark, filaments streaming from it, while the page loads; then it flares into a sun.
     WebGL renderer in js/loader-blob.js (a lighter version on phones); a plain CSS orb if WebGL is unavailable. */
  const lowPower = matchMedia("(pointer: coarse)").matches || innerWidth < 700;
  const gl = window.GoldBlob ? window.GoldBlob.init($("#loaderGL"), { low: lowPower }) : null;
  if (!gl) loader.classList.add("loader-fallback");
  const molten = $("#loaderMolten");
  const b = { s: 0, energy: 0, burst: 0 };   // orb size, filament strength, final flare
  const drawBlob = () => {
    if (gl) gl.render(b, gsap.ticker.time);
    else gsap.set(molten, { scale: b.s * (1 + b.burst * 0.45) });
  };
  gsap.ticker.add(drawBlob);
  gsap.to(b, { s: 1, duration: 2.2, ease: "power3.out" });
  gsap.to(b, { energy: 1, duration: 3.2, ease: "power2.inOut", delay: 0.4 });
  const msg = $("#loaderMsg");
  gsap.fromTo(msg, { opacity: 0, y: 16, letterSpacing: "0.5em" }, { opacity: 1, y: 0, letterSpacing: "0.24em", duration: 1.8, ease: "power3.out", delay: 0.7 });
  const loaderStart = performance.now();

  function finishLoader() {
    const sun = $("#loaderSun"), glow = $("#loaderGlow"), form = gl ? $("#loaderGL") : molten;
    const sunSize = sun.getBoundingClientRect().width || 120;
    const cover = (Math.hypot(innerWidth, innerHeight) / sunSize) * 1.15;
    const tl = gsap.timeline();
    tl.to(b, { burst: 1, duration: 1.7, ease: "power2.inOut" }, 0)               // the orb swells and flares white-gold
      .to(glow, { opacity: 1, scale: 1.25, duration: 1.7, ease: "power2.inOut" }, 0)
      .to(msg, { opacity: 0, y: -10, duration: 0.8, ease: "power2.in" }, 0.7)
      .to(sun, { opacity: 1, duration: 0.35, ease: "none" }, 1.7)                // a solid sun takes over...
      .to(form, { opacity: 0, duration: 0.35, ease: "none" }, 1.75)
      .to(sun, { scale: cover, duration: 1.05, ease: "power3.in" }, 1.95)        // ...and fills the screen
      .add(() => intro.play(), 2.6)                                              // the hero starts building underneath
      .to(loader, { opacity: 0, duration: 0.95, ease: "power2.inOut", onComplete: () => { gsap.ticker.remove(drawBlob); gl && gl.destroy(); loader.remove(); } }, 2.75);
  }

  // wait for the hero artwork so the intro never plays on half-loaded images
  const heroImgs = $$("#journey img").map((img) =>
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
    .to("#chapter", { opacity: 1, duration: 1 }, 2.6)
    .add(() => { startIdle(); if (lenis) lenis.start(); ScrollTrigger.refresh(); }, 3.4);

  // never faster than 2.6s (so the blobs get to be seen), and never before the artwork has loaded
  const minTime = new Promise((r) => setTimeout(r, Math.max(0, 2600 - (performance.now() - loaderStart))));
  let done = false;
  const seen = (() => { try { return sessionStorage.getItem("introSeen") === "1"; } catch (e) { return false; } })();
  const mark = () => { try { sessionStorage.setItem("introSeen", "1"); } catch (e) {} };
  /* no intro: jump straight to the finished hero (or to the section named in the URL) */
  function skipIntro() {
    if (done) return;
    done = true; mark();
    const target = location.hash.slice(1);
    gsap.ticker.remove(drawBlob);
    gl && gl.destroy();
    loader.remove();
    intro.progress(1);
    setTimeout(() => {
      ScrollTrigger.refresh();
      if (lenis) { lenis.start(); lenis.resize(); }   // pinned scenes make the page much taller: re-measure first
      if (target && document.getElementById(target)) goTo(target, true);
    }, 250);
  }
  const skipBtn = $("#loaderSkip");
  if (skipBtn) skipBtn.addEventListener("click", skipIntro);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && loader.isConnected) skipIntro(); });

  Promise.all([ready, minTime]).then(() => {
    if (done) return;
    // arriving from another page (e.g. index.html#work) or coming back within the same visit: no intro
    const target = location.hash.slice(1);
    if ((target && document.getElementById(target)) || seen) { skipIntro(); return; }
    done = true; mark();
    finishLoader();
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

  // mouse parallax fades out as the zoom starts, so the magnified saint never jitters
  let setZoomDamp = () => {};
  if (fine) {
    const layers = $$(".layer").map((el) => ({
      qx: gsap.quickTo(el, "x", { duration: 1.4, ease: "power3" }),
      qy: gsap.quickTo(el, "y", { duration: 1.4, ease: "power3" }),
      d: parseFloat(el.dataset.depth || 0),
    }));
    const titX = gsap.quickTo("#heroTitle", "x", { duration: 1.8, ease: "power3" });
    let nx = 0, ny = 0, damp = 1;
    const apply = () => {
      layers.forEach((l) => { l.qx(nx * -l.d * 2 * damp); l.qy(ny * -l.d * damp); });
      titX(nx * 36 * damp);
    };
    $("#journey").addEventListener("mousemove", (e) => {
      nx = e.clientX / innerWidth - 0.5; ny = e.clientY / innerHeight - 0.5;
      apply();
    });
    setZoomDamp = (p) => {
      const d = Math.max(0, 1 - p / 0.06); // gone after the first ~6% of the journey scroll
      if (d !== damp) { damp = d; apply(); }
    };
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

  /* ---------- 7. The scroll story ---------- */
  const st = (id) => ScrollTrigger.getById(id);
  function goTo(id, instant) {
    let y = null;
    if (id === "top") y = 0;
    else if (id === "about" && st("journey")) y = st("journey").start + (st("journey").end - st("journey").start) * (st("journey").animation.labels.about / st("journey").animation.duration());
    else if (st(id)) y = st(id).start + 2;
    if (y === null) { const t = $("#" + id); if (!t) return; lenis ? lenis.scrollTo(t, { duration: 1.6, immediate: instant }) : t.scrollIntoView({ behavior: instant ? "auto" : "smooth" }); return; }
    // land a little inside the Work scene so its first project is already on screen
    if (instant && id === "work" && st("work")) y = st("work").start + (st("work").end - st("work").start) * 0.17;
    lenis ? lenis.scrollTo(y, { duration: 2, immediate: instant }) : scrollTo({ top: y, behavior: instant ? "auto" : "smooth" });
  }

  // optional scroll-scrubbed video behind a scene (set paths in VIDEOS)
  function scrubVideo(key, section) {
    const src = VIDEOS[key];
    if (!src) return () => {};
    const v = document.createElement("video");
    v.className = "scene-video"; v.muted = true; v.playsInline = true; v.preload = "auto"; v.setAttribute("muted", ""); v.src = src;
    section.insertBefore(v, section.firstChild);
    let ok = false, want = 0, busy = false;
    v.addEventListener("loadedmetadata", () => { ok = true; v.classList.add("ready"); section.classList.add("has-video"); });
    v.addEventListener("error", () => v.remove());
    const seek = () => { busy = false; if (ok && Math.abs(v.currentTime - want) > 0.03) v.currentTime = want; };
    return (p) => { if (!ok) return; want = (v.duration || 0) * p; if (!busy) { busy = true; requestAnimationFrame(seek); } };
  }

  // progress bar, nav state, chapter marker
  gsap.to("#progress", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.2 } });
  ScrollTrigger.create({ start: 80, end: "max", onToggle: (self) => nav.classList.toggle("scrolled", self.isActive) });
  /* ---- 01 JOURNEY: zoom through the halo, then the Design Mantra, then About ---- */
  const jVideo = scrubVideo("journey", $("#journey"));
  const J = gsap.timeline({
    defaults: { ease: "none" },
    // scrub: 0.6 adds a short catch-up so the zoom glides instead of following each wheel tick
    scrollTrigger: { trigger: "#journey", start: "top top", end: "+=1050%", pin: true, scrub: 0.6, id: "journey", anticipatePin: 1,
      onUpdate: (s) => { jVideo(s.progress); setZoomDamp(s.progress); } },
  });
  const stageEl = $("#stage");

  /* Saint zoom: one continuous, accelerating dive into the light.
     Everything shares the same clock so there is no pause between "zoom" and "flash":
     the saint grows faster and faster while the light swells, and the scene swap
     happens only while the flash fully covers the screen (so it never shows). */
  const DIVE = 4.6;            // time the flash reaches full white
  const diveScale = 4.4;       // how far into the saint we travel
  J.to("#heroUi", { opacity: 0, duration: 0.7, ease: "power1.out" }, 0)
   .to("#heroTitle", { scale: 2.2, opacity: 0, yPercent: -20, duration: 1.7, ease: "power2.in" }, 0)
   .to("#bgw1", { scale: 1.7, duration: DIVE, ease: "sine.in" }, 0)            // background drifts slower = depth
   .to(stageEl, { scale: diveScale, duration: DIVE - 0.15, ease: "power1.in" }, 0.15)
   .to("#flash", { opacity: 1, duration: 2.2, ease: "power2.in" }, DIVE - 2.2) // light swells with the zoom
   .to(stageEl, { opacity: 0, duration: 0.7, ease: "power1.in" }, DIVE - 0.7)
   // hidden swap under the full flash
   .set("#bgw1", { opacity: 0 }, DIVE + 0.05)
   .set("#bgw2", { opacity: 1, scale: 1 }, DIVE + 0.05)
   // keep forward momentum on the other side, easing to a stop
   .to("#bgw2", { scale: 1.12, duration: 2.1, ease: "power2.out" }, DIVE + 0.1)
   .to("#flash", { opacity: 0, duration: 1.5, ease: "power2.out" }, DIVE + 0.25)
   .to("#dim", { opacity: 0.6, duration: 1.2, ease: "power1.inOut" }, DIVE + 0.4);

  /* Design Mantra: background, curves, heading, subtitle, then one card per scroll step */
  const M = 5.3;                // mantra starts as the flash clears
  const titleChars = splitChars($("#mantraTitle"));
  gsap.set("#mantra", { autoAlpha: 0 });
  J.set("#mantra", { autoAlpha: 1 }, M)
   .fromTo("#mantraBg", { opacity: 0 }, { opacity: 0.92, duration: 1, ease: "power1.inOut" }, M)
   .fromTo(".mantra-deco .curve", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.8, stagger: 0.12, ease: "power1.inOut" }, M + 0.2)
   .fromTo("#mantraSparks", { opacity: 0 }, { opacity: 1, duration: 1.2 }, M + 0.2)
   .fromTo(".mantra-eyebrow", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, M + 0.3)
   .fromTo(titleChars, { opacity: 0, yPercent: 60, rotationX: -75 }, { opacity: 1, yPercent: 0, rotationX: 0, duration: 0.6, stagger: 0.06, ease: "power3.out" }, M + 0.5)
   .fromTo(".mantra-sub", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.7, ease: "power2.out" }, M + 1.4);
  $$(".mcard").forEach((card, i) => {
    const t = M + 1.9 + i * 0.75;
    card.setAttribute("data-hover", "");
    J.fromTo(card, { opacity: 0, y: 90, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 0.8, ease: "power3.out" }, t)
     .fromTo($$(".mcard-icon *", card), { strokeDashoffset: 1, opacity: 0 }, { strokeDashoffset: 0, opacity: 1, duration: 0.8, stagger: 0.08, ease: "power1.inOut" }, t + 0.25)
     .fromTo($$("li", card), { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: 0.4, stagger: 0.08, ease: "power2.out" }, t + 0.35);
  });
  const OUT = M + 6.6;          // hold, then leave
  const A = OUT + 0.7;          // About panel
  J.fromTo(".mantra-inner", { y: 18 }, { y: -18, duration: OUT - M }, M)   // gentle scroll parallax
   .to("#mantra", { autoAlpha: 0, y: -60, duration: 0.8, ease: "power2.in" }, OUT)
   .to("#mantraBg", { opacity: 0, duration: 0.9, ease: "power1.inOut" }, OUT + 0.1)
   .to("#bgw2", { scale: 1.2, duration: A - 7 }, 7)
   .to("#dim", { opacity: 0.85, duration: 0.8 }, A - 0.3)
   .set("#aboutPanel", { autoAlpha: 1 }, A)
   .fromTo(".ap-copy", { x: -90, opacity: 0 }, { x: 0, opacity: 1, duration: 1, ease: "power3.out" }, A)
   .fromTo("#portrait", { x: 90, opacity: 0, rotationY: -25, transformPerspective: 900 }, { x: 0, opacity: 1, rotationY: 0, duration: 1, ease: "power3.out" }, A + 0.2)
   .addLabel("about", A + 1.3)
   .to({}, { duration: 1.4 }, A + 1.2);
  gsap.set("#aboutPanel", { autoAlpha: 0 });   // hidden panels must not block card hover

  // mouse: 3D tilt on cards, slight parallax on the golden decorations
  if (fine) {
    $$(".mcard").forEach((card) => {
      const tilt = $(".mcard-tilt", card);
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        tilt.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 14}deg`);
        tilt.style.setProperty("--rx", `${(0.5 - (e.clientY - r.top) / r.height) * 12}deg`);
      });
      card.addEventListener("pointerleave", () => { tilt.style.setProperty("--rx", "0deg"); tilt.style.setProperty("--ry", "0deg"); });
    });
    const drift = ["#mantraDeco", "#mantraSparks"].map((s, i) => ({
      x: gsap.quickTo(s, "x", { duration: 1.2, ease: "power3" }),
      y: gsap.quickTo(s, "y", { duration: 1.2, ease: "power3" }),
      d: i ? 34 : 16,
    }));
    $("#journey").addEventListener("mousemove", (e) => {
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      drift.forEach((l) => { l.x(-nx * l.d); l.y(-ny * l.d); });
    });
  }
  gsap.to("#portraitWheel", { rotation: 360, duration: 80, ease: "none", repeat: -1 });

  /* ---- 02 WORK: ring turns one project per scroll step ---- */
  const wVideo = scrubVideo("work", $("#work"));
  const wps = $$(".wp"), dots = $$("#dots i"), wpNum = $("#wpNum");
  let cur = 0;
  const setActive = (i) => {
    if (i === cur) return; cur = i;
    wps.forEach((p, k) => p.classList.toggle("is-on", k === i));
    dots.forEach((d, k) => d.classList.toggle("on", k === i));
    wpNum.textContent = "0" + (i + 1);
  };
  const W = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: "#work", start: "top top", end: "+=640%", pin: true, scrub: 1, id: "work",
      onUpdate: (s) => {
        wVideo(s.progress);
        setActive(Math.max(0, Math.min(3, Math.round(-gsap.getProperty("#ring", "rotationY") / 90))));
      } },
  });
  gsap.set("#ring", { rotationY: 0 });
  W.fromTo("#ringWrap", { opacity: 0, scale: 0.7, y: 80 }, { opacity: 1, scale: 1, y: 0, duration: 0.9, ease: "power3.out" }, 0)
   .fromTo("#workMark", { xPercent: 10, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.9, ease: "power3.out" }, 0)
   .fromTo("#workPanel", { opacity: 0, x: 60 }, { opacity: 1, x: 0, duration: 0.9, ease: "power3.out" }, 0.3)
   .to("#ring", { rotationY: -90, duration: 1.2, ease: "power2.inOut" }, 1.6)
   .to("#ring", { rotationY: -180, duration: 1.2, ease: "power2.inOut" }, 3.8)
   .to("#ring", { rotationY: -270, duration: 1.2, ease: "power2.inOut" }, 6)
   .to("#workMark", { xPercent: -14, duration: 8.6 }, 0.9)
   .to({}, { duration: 1 }, 8.2);

  /* ---- 03 IMPACT + PRODUCTS: normal flow; each piece reveals once and stays ---- */
  const impact = $("#impact");
  if ("IntersectionObserver" in window) {
    const items = [$("#impHead"), ...$$(".stat", impact), $("#prod")];
    items.forEach((el) => el.setAttribute("data-rv", ""));
    $$("[data-count]", impact).forEach((el) => (el.textContent = "0"));
    impact.classList.add("rv-on");

    const countUp = (el) => {
      const o = { v: 0 }, end = parseFloat(el.dataset.count);
      gsap.to(o, { v: end, duration: 1.6, delay: 0.2, ease: "power2.out", onUpdate: () => (el.textContent = Math.round(o.v)) });
    };
    const io = new IntersectionObserver((entries) => {
      let order = 0;   // stagger only the items that arrive together
      entries.filter((e) => e.isIntersecting).forEach(({ target }) => {
        target.style.setProperty("--d", `${order++ * 0.12}s`);
        target.classList.add("is-in");
        $$("[data-count]", target).forEach(countUp);
        io.unobserve(target);
        // drop the stagger delay afterwards so hover responds immediately
        setTimeout(() => target.style.setProperty("--d", "0s"), 1800);
      });
    }, { threshold: 0.15 });
    items.forEach((el) => io.observe(el));

    const lit = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { impact.classList.add("is-lit"); lit.disconnect(); }
    }, { rootMargin: "0px 0px -20% 0px" });
    lit.observe(impact);
  }
  if (fine) {
    $$(".stat", impact).forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.setProperty("--ry", `${(px - 0.5) * 6}deg`);
        el.style.setProperty("--rx", `${(0.5 - py) * 5}deg`);
        el.style.setProperty("--mx", `${px * 100}%`);
        el.style.setProperty("--my", `${py * 100}%`);
      });
      el.addEventListener("pointerleave", () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
    });
  }
  // the fixed chapter marker would sit on top of the cards, so hide it here
  ScrollTrigger.create({ trigger: impact, start: "top 80%", end: "bottom 60%", onToggle: (s) => $("#chapter").classList.toggle("is-off", s.isActive) });
  gsap.to(".myth-garuda", { y: -18, duration: 3.4, ease: "sine.inOut", yoyo: true, repeat: -1 });
  gsap.to(".myth-conch", { y: 16, rotation: 4, duration: 4, ease: "sine.inOut", yoyo: true, repeat: -1 });

  const chNum = $("#chNum"), chName = $("#chName");
  const chapters = [["#journey", "01", "Journey"], ["#work", "02", "Work"], ["#impact", "03", "Impact"]].map(([sel, n, name]) => ({ el: $(sel), n, name }));
  let chNow = "";
  ScrollTrigger.create({ start: 0, end: "max", onUpdate: () => {
    let on = chapters[0];
    chapters.forEach((c) => { if (c.el.getBoundingClientRect().top < innerHeight * 0.5) on = c; });
    if (on.n !== chNow) { chNow = on.n; chNum.textContent = on.n; chName.textContent = on.name; }
  } });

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

    $$(".tilt-none").forEach((el) => {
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
