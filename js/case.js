/* Case study pages: image slots, section navigation, progress, reveals, hero parallax (cursor: cursor.js) */
(() => {
  "use strict";
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* image slots: show the screenshot if the file exists, otherwise keep the placeholder */
  $$(".slot img").forEach((img) => {
    const ok = () => img.parentElement.classList.add("loaded");
    /* a missing image hides its whole figure, so no empty placeholder shows on the live page (add ?edit to the URL to see them) */
    const bad = () => {
      const fig = img.closest("figure");
      img.remove();
      if (/[?&]edit\b/.test(location.search) || !fig) return;
      fig.hidden = true;
      const grid = fig.parentElement;
      if (grid && grid.classList.contains("cs-grid") && ![...grid.children].some((c) => !c.hidden)) grid.hidden = true;
    };
    if (img.complete && img.getAttribute("src")) img.naturalWidth ? ok() : bad();
    else { img.addEventListener("load", ok); img.addEventListener("error", bad); }
  });

  /* reveal once */
  if (!reduce && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    document.documentElement.classList.add("rv");
    $$(".reveal").forEach((el) => io.observe(el));
  }

  /* section navigation + progress */
  const list = document.getElementById("tocList");
  const links = $$("a", list);
  const sections = links.map((a) => document.getElementById(a.hash.slice(1)));
  const marker = list.querySelector(".cs-marker");
  const bar = document.getElementById("progress");
  const cover = document.getElementById("cover");
  const wide = matchMedia("(min-width: 1101px)");
  let active = -1, queued = false;

  function place() {
    const a = links[active];
    if (!a) return;
    if (wide.matches) {
      marker.style.width = "";
      marker.style.height = `${a.offsetHeight}px`;
      marker.style.transform = `translateY(${a.offsetTop}px)`;
    } else {
      marker.style.height = "";
      marker.style.width = `${a.offsetWidth}px`;
      marker.style.transform = `translateX(${a.offsetLeft}px)`;
      // instant on purpose: a second smooth scroll would cancel the page's scroll to the section
      list.scrollLeft = a.offsetLeft - (list.clientWidth - a.offsetWidth) / 2;
    }
  }

  function update() {
    queued = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;

    const line = Math.max(160, innerHeight * 0.35);
    let i = 0;
    sections.forEach((s, k) => { if (s.getBoundingClientRect().top <= line) i = k; });
    if (scrollY >= max - 2) i = sections.length - 1;
    if (i !== active) {
      active = i;
      links.forEach((a, k) => (k === i ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
      place();
    }
    if (cover && !reduce && wide.matches) cover.style.transform = `translateY(${Math.min(scrollY * 0.07, 34)}px)`;
    else if (cover) cover.style.transform = "";
  }
  const request = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", () => { active = -1; request(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
  update();
})();
