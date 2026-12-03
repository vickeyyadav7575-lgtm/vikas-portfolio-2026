/* Extra effects for case studies marked <body class="case fx">: hero ring, screen reveals, zoom, tilt and pointer glow. */
(() => {
  "use strict";
  if (!document.body.classList.contains("fx")) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;
  const $$ = (s) => [...document.querySelectorAll(s)];

  const hero = document.querySelector(".cs-hero");
  if (hero) {
    const orb = document.createElement("div");
    orb.className = "fx-orb";
    orb.setAttribute("aria-hidden", "true");
    orb.append(document.createElement("i"), document.createElement("i"));
    hero.prepend(orb);
    if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => orb.classList.toggle("is-off", !e.isIntersecting)).observe(orb);
  }
  if (reduce) return;

  // frames holding a video stay flat so its controls are easy to use
  const frames = $$(".shot .frame").filter((f) => !f.querySelector("video"));

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const f = e.target;
      f.classList.add("fx-play");
      f.addEventListener("animationend", () => f.classList.remove("fx-play"), { once: true });
      io.unobserve(f);
    }), { rootMargin: "0px 0px -8% 0px" });
    frames.forEach((f) => io.observe(f));
  }

  let queued = false;
  const zoom = () => {
    queued = false;
    frames.forEach((f) => {
      const r = f.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const off = Math.min(1, Math.abs(r.top + r.height / 2 - innerHeight / 2) / innerHeight);
      f.style.setProperty("--sc", (1 - off * 0.05).toFixed(3));
    });
  };
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(zoom); } }, { passive: true });
  zoom();

  if (!fine) return;
  const spot = document.createElement("div");
  spot.className = "fx-spot";
  spot.setAttribute("aria-hidden", "true");
  document.body.appendChild(spot);
  addEventListener("pointermove", (e) => {
    spot.style.opacity = 1;
    spot.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
  }, { passive: true });

  frames.forEach((f) => {
    f.addEventListener("pointermove", (e) => {
      const r = f.getBoundingClientRect();
      f.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 4}deg`);
      f.style.setProperty("--rx", `${(0.5 - (e.clientY - r.top) / r.height) * 3}deg`);
    });
    f.addEventListener("pointerleave", () => { f.style.setProperty("--rx", "0deg"); f.style.setProperty("--ry", "0deg"); });
  });
  $$(".cs-card, .cs-roles li").forEach((card) => card.addEventListener("pointermove", (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - r.left}px`);
    card.style.setProperty("--my", `${e.clientY - r.top}px`);
  }));
})();
