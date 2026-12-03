/* Figma reimagined page: progress bar, one-time scroll reveals, scroll zoom, pointer tilt and glow. */
(() => {
  "use strict";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;
  const bar = document.getElementById("progress");
  const shots = [...document.querySelectorAll("[data-shot]")];

  let queued = false;
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
      if (reduce) return;
      // each image grows slightly as it approaches the middle of the screen
      shots.forEach((f) => {
        const r = f.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const off = Math.min(1, Math.abs(r.top + r.height / 2 - innerHeight / 2) / innerHeight);
        f.firstElementChild.style.setProperty("--sc", (1 - off * 0.05).toFixed(3));
      });
    });
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  if (reduce) return;

  if ("IntersectionObserver" in window) {
    const orb = document.querySelector(".fn-orb");
    new IntersectionObserver(([e]) => orb.classList.toggle("is-off", !e.isIntersecting)).observe(orb);
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("fn-play");
      e.target.addEventListener("animationend", () => e.target.classList.remove("fn-play"), { once: true });
      io.unobserve(e.target);
    }), { rootMargin: "0px 0px -6% 0px" });
    document.querySelectorAll("[data-rise], [data-shot]").forEach((el) => io.observe(el));
  }

  if (!fine) return;
  const spot = document.getElementById("spot");
  addEventListener("pointermove", (e) => {
    spot.style.opacity = 1;
    spot.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
  }, { passive: true });
  shots.forEach((f) => {
    const img = f.firstElementChild;
    f.addEventListener("pointermove", (e) => {
      const r = f.getBoundingClientRect();
      img.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 4}deg`);
      img.style.setProperty("--rx", `${(0.5 - (e.clientY - r.top) / r.height) * 3}deg`);
    });
    f.addEventListener("pointerleave", () => { img.style.setProperty("--rx", "0deg"); img.style.setProperty("--ry", "0deg"); });
  });
})();
