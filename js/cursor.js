/* Gold ring + dot cursor for the inner pages (the home page has its own in story.js) */
(() => {
  "use strict";
  const ring = document.getElementById("cursor"), dot = document.getElementById("cursorDot");
  if (!ring || !dot || !matchMedia("(pointer: fine)").matches) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let x = 0, y = 0, rx = 0, ry = 0, moving = false, seen = false;
  const show = (v) => (ring.style.opacity = dot.style.opacity = v);
  const put = (el, a, b) => (el.style.transform = `translate3d(${a}px, ${b}px, 0)`);
  const follow = () => {   // the ring trails the dot slightly
    const ease = reduce ? 1 : 0.18;
    rx += (x - rx) * ease; ry += (y - ry) * ease;
    put(ring, rx, ry);
    moving = Math.abs(x - rx) + Math.abs(y - ry) > 0.2;
    if (moving) requestAnimationFrame(follow);
  };
  addEventListener("mousemove", (e) => {
    x = e.clientX; y = e.clientY;
    if (!seen) { seen = true; rx = x; ry = y; document.body.classList.add("has-cursor"); }
    show(1);
    put(dot, x, y);
    if (!moving) { moving = true; requestAnimationFrame(follow); }
  });
  document.addEventListener("mouseover", (e) => ring.classList.toggle("hover", !!e.target.closest("a, button, select")));
  document.documentElement.addEventListener("mouseleave", () => show(0));
})();
