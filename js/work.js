/* Work gallery: category filters and a one-time staggered entrance. Works without GSAP. */
(() => {
  "use strict";
  const section = document.getElementById("work");
  if (!section) return;
  const tabsBox = section.querySelector(".wg-tabs");
  const tabs = [...section.querySelectorAll(".wg-tab")];
  const items = [...section.querySelectorAll(".wg-grid > li")];
  const ink = section.querySelector(".wg-ink");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const moveInk = () => {
    const on = tabs.find((t) => t.getAttribute("aria-pressed") === "true");
    if (!on || !on.offsetWidth) return;
    ink.style.width = `${on.offsetWidth}px`;
    ink.style.transform = `translateX(${on.offsetLeft}px)`;
    tabsBox.classList.add("has-ink");
  };

  const play = (list) => {
    if (reduce) return;
    list.forEach((li, i) => {
      li.classList.remove("wg-in");
      li.style.setProperty("--d", `${i * 0.08}s`);
      void li.offsetWidth;   // restart the animation
      li.classList.add("wg-in");
    });
  };

  const apply = (filter) => {
    tabs.forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.filter === filter)));
    items.forEach((li) => (li.hidden = filter !== "all" && li.dataset.cat !== filter));
    const shown = items.filter((li) => !li.hidden);
    items.forEach((li) => li.classList.toggle("wg-wide", shown.length > 1 && shown.length % 2 === 1 && li === shown[shown.length - 1]));
    play(shown);
    moveInk();
    // the page height changed: let the scroll animations further down re-measure
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  };

  tabs.forEach((t) => t.addEventListener("click", () => {
    apply(t.dataset.filter);
    t.scrollIntoView({ block: "nearest", inline: "nearest" });
  }));
  items.forEach((li) => li.addEventListener("animationend", () => li.classList.remove("wg-in")));

  if (!reduce && "IntersectionObserver" in window) {
    let n = 0;
    const io = new IntersectionObserver((entries) => {
      n = 0;
      entries.filter((e) => e.isIntersecting).forEach((e) => {
        e.target.style.setProperty("--d", `${n++ * 0.1}s`);
        e.target.classList.add("wg-in");
        io.unobserve(e.target);
      });
    });
    items.forEach((li) => io.observe(li));
  }

  moveInk();
  addEventListener("resize", moveInk);
  addEventListener("load", moveInk);
  if (document.fonts) document.fonts.ready.then(moveInk);
})();
