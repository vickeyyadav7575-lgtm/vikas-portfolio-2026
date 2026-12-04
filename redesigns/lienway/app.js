(() => {
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const status = (kind, text) => { const s = document.createElement("span"); s.className = `st st-${kind}`; s.innerHTML = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="${kind === "ok" ? "M2.5 6.3l2.4 2.4 4.6-5" : "M6 2.2v4.6M6 9.6v.1"}"/></svg>`; s.append(text); return s; };

  /* Navigation */
  const nav = $("#nav"), burger = $("#burger"), wide = matchMedia("(min-width: 1121px)");
  const setMenu = open => {
    nav.style.setProperty("--navb", nav.getBoundingClientRect().bottom + "px");
    nav.classList.toggle("open", open); burger.setAttribute("aria-expanded", open); document.body.style.overflow = open ? "hidden" : "";
    $$("main, .foot").forEach(e => e.inert = open);
  };
  burger.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
  $("#menu").addEventListener("click", e => { if (e.target.closest("a")) { setMenu(false); } });
  wide.addEventListener("change", () => { setMenu(false); });
  addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (nav.classList.contains("open")) { setMenu(false); burger.focus(); }
  });

  /* Scroll: solid navigation and gentle parallax */
  const par = $$("[data-par]");
  const onScroll = () => {
    nav.classList.toggle("solid", scrollY > 60);
    if (still) return;
    par.forEach(p => { const r = p.parentElement.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) p.style.transform = `translateY(${(clamp((r.top + r.height / 2 - innerHeight / 2) / innerHeight, -1, 1) * -.05 * r.height).toFixed(1)}px)`; });
  };
  let q = false;
  addEventListener("scroll", () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; onScroll(); }); } }, { passive: true });
  onScroll();

  /* Depth: the product window stands up as it arrives, and cards lean towards the cursor */
  const app = $(".app"), lean = $$(".lot, .vendor");
  if (!still) {
    const rise = () => { const r = app.parentElement.getBoundingClientRect(), p = clamp((innerHeight - app.getBoundingClientRect().top) / (innerHeight * .62), 0, 1); if (r.bottom > 0 && r.top < innerHeight) app.style.setProperty("--up", (1 - p).toFixed(3)); };
    addEventListener("scroll", rise, { passive: true }); rise();
    if (matchMedia("(hover: hover)").matches) lean.forEach(c => {
      c.addEventListener("pointermove", e => { const r = c.getBoundingClientRect(); c.style.setProperty("--ry", ((e.clientX - r.left) / r.width - .5) * 12 + "deg"); c.style.setProperty("--rx", -((e.clientY - r.top) / r.height - .5) * 9 + "deg"); });
      c.addEventListener("pointerleave", () => { c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); });
    });
  }

  /* Mark the current section in the navigation */
  const links = $$("#menu a:not(.btn)"), spots = links.map(l => $(l.getAttribute("href")));
  const spy = () => { let on = -1; spots.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) on = i; }); links.forEach((l, i) => i === on ? l.setAttribute("aria-current", "true") : l.removeAttribute("aria-current")); };
  addEventListener("scroll", spy, { passive: true }); spy();

  /* Once in view: photo reveals, chart line, counters */
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    seen.unobserve(e.target);
    e.target.classList.add("in");
    if (e.target.dataset.count && !still) {
      const end = +e.target.dataset.count, t0 = performance.now(), step = t => { const p = clamp((t - t0) / 900, 0, 1); e.target.textContent = Math.round(end * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }
  }), { threshold: .15 });
  $$(".lot img").forEach(e => { if (e.getBoundingClientRect().top > innerHeight) e.classList.add("clip"); });
  $$(".clip").forEach(e => new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { e.classList.add("in"); o.disconnect(); } }, { rootMargin: "0px 0px -8% 0px" }).observe(e.parentElement));
  $$("[data-count], .chart").forEach(e => seen.observe(e));

  /* Process: the vehicle stays still while the world moves behind it */
  const proc = $("[data-proc]");
  if (proc) {
    const btns = $$(".proc-track button", proc), lis = $$(".proc-track li", proc), panel = $(".proc-panel", proc), arts = $$("article", panel), recs = $$(".rec li", proc);
    const world = $(".sc-world", proc), far = $(".sc-far", proc), car = $(".sc-car", proc), truck = $(".sc-truck", proc), prev = $("[data-prev]", proc), next = $("[data-next]", proc), narrow = matchMedia("(max-width: 760px)");
    let at = 0;
    const place = () => narrow.matches ? lis[at].append(panel) : proc.insertBefore(panel, $(".proc-nav", proc));
    const go = (i, user) => {
      at = i;
      const keep = narrow.matches && user ? btns[i].getBoundingClientRect().top : null;
      world.style.transform = `translateX(${-1000 * i}px)`; far.style.transform = `translateX(${-70 * i}px)`;
      $$(".wheel", proc).forEach(w => w.style.transform = `rotate(${i * 900}deg)`);
      const on = i === 3 || i === 4;
      truck.classList.toggle("on", on); truck.classList.toggle("gone", i > 4); car.classList.toggle("up", on);
      btns.forEach((b, j) => b.setAttribute("aria-pressed", j === i));
      lis.forEach((l, j) => l.classList.toggle("done", j <= i));
      arts.forEach((a, j) => a.hidden = j !== i);
      recs.forEach((r, j) => { r.classList.toggle("on", j <= i); r.classList.toggle("last", j === i); });
      prev.disabled = !i; next.disabled = i === 7;
      place();
      if (keep !== null) scrollBy({ top: btns[i].getBoundingClientRect().top - keep, behavior: "instant" });
    };
    btns.forEach((b, i) => b.addEventListener("click", () => go(i, true)));
    prev.addEventListener("click", () => { go(at - 1); if (prev.disabled) next.focus(); });
    next.addEventListener("click", () => { go(at + 1); if (next.disabled) prev.focus(); });
    $(".proc-track", proc).addEventListener("keydown", e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], i = btns.indexOf(e.target); if (d && btns[i + d]) { e.preventDefault(); go(i + d, true); btns[i + d].focus({ preventScroll: true }); } });
    narrow.addEventListener("change", place);
    go(0);
  }

  const press = (list, b) => list.forEach(x => x.setAttribute("aria-pressed", x === b));

  $$("[data-board]").forEach(b => { const f = $$("[data-f]", b); f.forEach(x => x.addEventListener("click", () => { press(f, x); $$("tbody tr", b).forEach(r => r.classList.toggle("dim", x.dataset.f !== "all" && !r.dataset.k.includes(x.dataset.f))); })); });

  $$("[data-trace]").forEach(t => {
    const boxes = $$("input", t), area = $(".area", t), names = ["Whole city", "One neighborhood", "A few streets", "One address"], size = [1, .55, .24, .09];
    t.addEventListener("change", () => { const n = boxes.filter(b => b.checked).length; area.style.transform = `scale(${size[n]})`; $("[data-out]", t).textContent = names[n]; $(".trace-map", t).classList.toggle("found", n === 3); });
  });

  $$("[data-sale]").forEach(s => {
    const b = $$(".routes button", s), show = x => { press(b, x); $$(".lot", s).forEach(l => { const hit = l.dataset.ch === x.dataset.ch; l.classList.toggle("dim", !hit); l.classList.toggle("hit", hit); if (hit && $(".lots", s).scrollWidth > $(".lots", s).clientWidth + 2) $(".lots", s).scrollTo({ left: l.offsetLeft - l.parentElement.offsetLeft - 20, behavior: still ? "auto" : "smooth" }); }); };
    b.forEach(x => x.addEventListener("click", () => show(x)));
    $$(".lot", s).forEach(l => l.classList.toggle("hit", l.dataset.ch === b[0].dataset.ch));
  });

  $$("[data-vendor]").forEach(v => {
    const row = $("[data-ins]", v), cell = $("span", row), top = $("[data-vst]", v);
    $("input", v).addEventListener("change", e => { const bad = e.target.checked; row.classList.toggle("bad", bad); cell.replaceChildren(bad ? status("stop", "Expired") : status("ok", "Valid")); top.replaceChildren(bad ? status("stop", "Paused, no new work") : status("ok", "Can take work")); });
  });

  /* Tabs, used by the technology window and the industry list */
  $$("[role=tablist]").forEach(list => {
    const tabs = $$("[role=tab]", list), pick = t => {
      tabs.forEach(x => { const on = x === t; x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute("aria-controls")).hidden = !on; });
      if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: t.offsetLeft - list.offsetLeft - 40, behavior: still ? "auto" : "smooth" });
    };
    tabs.forEach(t => t.addEventListener("click", () => pick(t)));
    list.addEventListener("keydown", e => {
      const i = tabs.indexOf(document.activeElement), n = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (n === undefined || i < 0) return;
      e.preventDefault(); const t = tabs[(n + tabs.length) % tabs.length]; pick(t); t.focus({ preventScroll: true });
    });
  });

  $$(".chart").forEach(c => {
    const data = JSON.parse(c.dataset.chart), svg = $("svg", c), cross = $(".cross", c), pt = $(".pt", c), tip = $(".tip", c);
    const off = () => [cross, pt, tip].forEach(e => e.setAttribute("hidden", ""));
    svg.addEventListener("pointermove", e => {
      const r = svg.getBoundingClientRect(), k = r.width / 620, i = clamp(Math.round(((e.clientX - r.left) / k - 40) / 50), 0, 11), x = 40 + i * 50, y = 190 - (data[i] - 30) * 5.6;
      cross.setAttribute("transform", `translate(${x} 0)`); pt.setAttribute("cx", x); pt.setAttribute("cy", y); tip.textContent = `Week ${i + 1}: ${data[i]} open`;
      [cross, pt, tip].forEach(e => e.removeAttribute("hidden"));
      tip.style.transform = `translate(${clamp(x * k - tip.offsetWidth / 2, 0, r.width - tip.offsetWidth)}px, ${y * k - 42}px)`;
    });
    svg.addEventListener("pointerleave", off);
  });

  /* Coverage: pick states, carry them to the contact form */
  $$("[data-cover]").forEach(c => {
    const tiles = $$(".tiles button", c), sel = $("select", c), go = $("[data-go]", c), clear = $("[data-clear]", c);
    const draw = () => {
      const on = tiles.filter(t => t.getAttribute("aria-pressed") === "true").map(t => t.dataset.n).sort();
      $("[data-ch]", c).textContent = !on.length ? "No states selected" : on.length === 1 ? on[0] : `${on.length} states selected`;
      $("[data-ct]", c).textContent = !on.length ? "Choose the states where you have accounts. They will be added to your inquiry." : `${on.length > 1 ? on.join(", ") + ". " : ""}Coverage here needs to be confirmed with a licensed partner.`;
      go.textContent = !on.length ? "Ask about coverage" : on.length === 1 ? `Ask about ${on[0]}` : `Ask about ${on.length} states`;
      const st = $("#states"); if (st) st.value = on.join(", "); clear.hidden = !on.length;
    };
    tiles.forEach(t => t.addEventListener("click", () => { t.setAttribute("aria-pressed", t.getAttribute("aria-pressed") !== "true"); draw(); }));
    sel.addEventListener("change", () => { const t = tiles.find(x => x.dataset.n === sel.value); if (t) { t.setAttribute("aria-pressed", true); draw(); } sel.value = ""; });
    clear.addEventListener("click", () => { tiles.forEach(t => t.setAttribute("aria-pressed", false)); draw(); go.focus(); });
  });

  /* Questions: one open at a time */
  $$("[data-faq]").forEach(f => {
    const b = $$("button", f), set = (x, v) => { x.setAttribute("aria-expanded", v); x.closest(".qa").classList.toggle("open", v); };
    b.forEach(x => x.addEventListener("click", () => { const open = x.getAttribute("aria-expanded") !== "true"; b.forEach(y => set(y, y === x && open)); }));
  });

  /* Contact form: checks itself, sends nothing */
  const form = $("#form");
  if (form) {
    const done = $("#done"), req = $$("[required]", form);
    $$("[data-for]").forEach(l => l.addEventListener("click", () => { form.elements.type.value = l.dataset.for; check(form.elements.type); }));
    const check = f => {
      const e = $(`#${f.id}-e`), bad = !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S{2,}$/.test(f.value.trim()));
      e.hidden = !bad; e.textContent = bad ? e.dataset.msg : "";
      bad ? (f.setAttribute("aria-invalid", true), f.setAttribute("aria-describedby", e.id)) : (f.removeAttribute("aria-invalid"), f.removeAttribute("aria-describedby"));
      return !bad;
    };
    req.forEach(f => { f.addEventListener("blur", () => { if (f.value.trim()) check(f); }); f.addEventListener("input", () => { if (f.hasAttribute("aria-invalid")) check(f); }); });
    form.addEventListener("submit", e => {
      e.preventDefault();
      const bad = req.filter(f => !check(f));
      if (bad.length) return bad[0].focus();
      $("dl", done).replaceChildren(...[...form.elements].filter(f => f.name && f.value.trim()).map(f => {
        const d = document.createElement("div"), t = document.createElement("dt"), v = document.createElement("dd");
        t.textContent = $(`label[for=${f.id}]`).firstChild.textContent.trim(); v.textContent = f.tagName === "SELECT" ? f.selectedOptions[0].textContent : f.value; d.append(t, v); return d;
      }));
      form.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); done.parentElement.scrollIntoView({ block: "nearest" });
    });
    $("#again").addEventListener("click", () => { done.hidden = true; form.hidden = false; form.elements.name.focus(); });
  }
})();
