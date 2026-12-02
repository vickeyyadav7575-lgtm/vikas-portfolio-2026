/* About page: image slots, one-time reveals, count-up, parallax, progress (cursor: cursor.js) */
(() => {
  "use strict";
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* image slots: show the picture if the file exists, otherwise keep the placeholder */
  $$(".slot img").forEach((img) => {
    const ok = () => img.parentElement.classList.add("loaded");
    /* a missing image hides its frame so no empty placeholder shows on the live page (add ?edit to the URL to see them) */
    const bad = () => {
      const edit = /[?&]edit\b/.test(location.search);
      let el = img.closest("figure, .ab-logo") || img.parentElement;
      img.remove();
      if (edit) return;
      el.hidden = true;
      for (let i = 0; i < 3; i++) {
        const p = el.parentElement;
        if (!p || p.tagName === "SECTION" || p.tagName === "MAIN" || [...p.children].some((c) => !c.hidden && !/^(SCRIPT|STYLE)$/.test(c.tagName))) break;
        p.hidden = true; el = p;
      }
    };
    if (img.complete) img.naturalWidth ? ok() : bad();
    else { img.addEventListener("load", ok); img.addEventListener("error", bad); }
  });

  /* reveal once; numbers count up the first time their card appears */
  const countUp = (el) => {
    const end = +el.dataset.count, start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / 1400);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    el.textContent = "0";
    requestAnimationFrame(step);
  };
  if (!reduce && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      let order = 0;
      entries.filter((e) => e.isIntersecting).forEach(({ target }) => {
        target.style.transitionDelay = `${order++ * 0.09}s`;
        target.classList.add("is-in");
        $$("[data-count]", target).forEach(countUp);
        io.unobserve(target);
        setTimeout(() => (target.style.transitionDelay = ""), 1500);
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    document.documentElement.classList.add("rv");
    $$(".reveal").forEach((el) => io.observe(el));
  }

  /* progress bar and gentle photo parallax (wide screens only) */
  const bar = document.getElementById("progress");
  const layers = $$("[data-parallax]");
  const wide = matchMedia("(min-width: 1001px)");
  let queued = false;
  const update = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    layers.forEach((el) => {
      if (reduce || !wide.matches) { el.style.translate = ""; return; }
      const r = el.getBoundingClientRect();
      const offset = r.top + r.height / 2 - innerHeight / 2;
      el.style.translate = `0 ${Math.max(-30, Math.min(30, offset * +el.dataset.parallax)).toFixed(1)}px`;
    });
  };
  const request = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", request);
  update();
})();
