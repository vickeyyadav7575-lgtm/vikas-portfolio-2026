import { money, loan, worth, under } from "./sums.js";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], el = (n, p = {}, ...kids) => { const e = Object.assign(document.createElement(n), p); e.append(...kids); return e; };
const still = matchMedia("(prefers-reduced-motion: reduce)").matches, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), root = document.documentElement, V = new URL(import.meta.url).search, up = $(".logo").getAttribute("href").replace("index.html", ""), query = new URLSearchParams(location.search);
const press = (box, k) => $$("button", box).forEach(b => b.setAttribute("aria-pressed", b.dataset.k === k));

/* ---------- Navigation and login notice ---------- */
const nav = $("#nav"), burger = $("#burger"), drawer = o => { root.classList.toggle("open", o); burger.setAttribute("aria-expanded", o); $$("main, footer").forEach(e => e.inert = o); };
burger.addEventListener("click", () => drawer(!root.classList.contains("open")));
addEventListener("keydown", e => { if (e.key === "Escape" && root.classList.contains("open")) { drawer(false); burger.focus(); } });
matchMedia("(min-width: 1221px)").addEventListener("change", () => drawer(false));
const solid = () => nav.classList.toggle("solid", scrollY > 30); addEventListener("scroll", solid, { passive: true }); solid();
const login = $("#dlogin"), logins = { customer: ["Customer login", "A real lender’s customers would go from here to a separate, secure account site. Longlane is a concept, so there is no account to open and no place to type a password.", "See a sample account", "servicing.html"], dealer: ["Dealer login", "Dealers would go from here to a separate, secure portal. Longlane is a concept, so there is no portal. You can try a sample dashboard with made-up deals.", "Try the sample dashboard", "dealers.html#dashboard"] };
$$("[data-login]").forEach(b => b.addEventListener("click", () => { const [h, p, t, a] = logins[b.dataset.login]; $("#dlh").textContent = h; $("#dlp").textContent = p; $("#dla").textContent = t; $("#dla").href = up + a; drawer(false); login.showModal(); }));
login.addEventListener("click", e => { if (e.target === login || e.target.closest("a")) login.close(); });

/* ---------- Tabs ---------- */
const lists = {};
$$("[role=tablist]").forEach(l => {
  const t = $$("[role=tab]", l), go = (x, focus) => { const n = t.indexOf(x); t.forEach((b, i) => { b.setAttribute("aria-selected", b === x); b.tabIndex = b === x ? 0 : -1; b.classList.toggle("past", i < n); $("#" + b.getAttribute("aria-controls")).hidden = b !== x; }); if (focus) x.focus({ preventScroll: true }); if (l.scrollWidth > l.clientWidth + 2) l.scrollTo({ left: x.offsetLeft - l.clientWidth / 2 + x.offsetWidth / 2, behavior: still ? "auto" : "smooth" }); l.dispatchEvent(new CustomEvent("tab", { detail: n })); };
  t.forEach((b, i) => { b.addEventListener("click", () => go(b)); b.addEventListener("keydown", e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], n = d ? (i + d + t.length) % t.length : e.key === "Home" ? 0 : e.key === "End" ? t.length - 1 : -1; if (n >= 0) { e.preventDefault(); go(t[n], true); } }); });
  t.forEach((b, i) => b.classList.toggle("past", i < t.findIndex(x => x.getAttribute("aria-selected") === "true")));
  lists[l.dataset.tabs] = { el: l, go: (i, f) => go(t[clamp(i, 0, t.length - 1)], f), at: () => t.findIndex(b => b.getAttribute("aria-selected") === "true") };
});
$$("[data-step]").forEach(b => b.addEventListener("click", () => { const p = b.closest("[role=tabpanel]"), l = lists[p.id.split("-")[1]]; l.go(l.at() + +b.dataset.step); const n = $$("[role=tabpanel]", p.parentElement).find(x => !x.hidden); n.focus({ preventScroll: true }); const y = n.getBoundingClientRect().top; if (y < 80 || y > innerHeight * .7) n.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" }); }));

/* ---------- Number fields: typing and slider together ---------- */
const val = id => +$("#" + id).dataset.v, puts = (id, t) => $("#" + id).textContent = t;
const numbers = fn => $$(".num").forEach(box => {
  const i = $("input[type=text]", box), r = $("input[type=range]", box), lo = +i.dataset.min, hi = +i.dataset.max, fill = v => r.style.setProperty("--p", (v - lo) / (hi - lo) * 100 + "%"), clear = () => { i.removeAttribute("aria-invalid"); i.removeAttribute("aria-describedby"); $(".err", box)?.remove(); };
  const set = (v, from) => { i.dataset.v = v; if (from !== i) i.value = v.toLocaleString("en-US", { maximumFractionDigits: 2 }); if (from !== r) r.value = v; fill(v); fn(); };
  i.addEventListener("input", () => { const t = i.value.replace(/[$,%\s]/g, ""), v = Number(t); clear(); if (t !== "" && isFinite(v) && v >= lo && v <= hi) return set(v, i); i.setAttribute("aria-invalid", true); const m = el("p", { className: "err", id: i.id + "e", textContent: `Enter a number from ${lo.toLocaleString("en-US")} to ${hi.toLocaleString("en-US")}.` }); box.append(m); i.setAttribute("aria-describedby", m.id); });
  i.addEventListener("blur", () => { clear(); set(+i.dataset.v); }); r.addEventListener("input", () => { clear(); set(+r.value, r); }); fill(+r.value);
});

/* ---------- Line chart with a guide you can move, plus a table ---------- */
const NS = "http://www.w3.org/2000/svg", mk = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p && p.append(e); return e; };
const chart = (f, { series, fmt, axis = fmt, x, ticks, at: first, zero = true, shade, label, head }) => {
  const W = Math.max(300, Math.round(f.clientWidth)), small = W < 520, H = small ? 260 : 360, L = 54, R = 14, T = 14, B = 34, n = series[0].v.length - 1, all = series.flatMap(s => s.v), hi = Math.max(...all), lo = zero ? 0 : Math.min(...all), raw = (hi - lo || 1) / 4, step = [1, 2, 2.5, 5, 10].map(m => m * 10 ** Math.floor(Math.log10(raw))).find(s => s >= raw) || raw, y0 = zero ? 0 : Math.floor(lo / step) * step, y1 = Math.ceil(hi / step) * step || 1, X = i => L + i / n * (W - L - R), Y = v => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B), open = $("details", f)?.open;
  f.replaceChildren(); const cap = el("figcaption", { className: "key" }), read = series.map((s, i) => { const b = el("b"); cap.append(el("span", { className: "k" + i }, s.name, b)); return b; }), when = el("em"); cap.append(when); f.append(cap);
  const s = mk("svg", { viewBox: `0 0 ${W} ${H}`, role: "slider", tabindex: 0, "aria-label": label, "aria-valuemin": 0, "aria-valuemax": n }, f);
  for (let v = y0; v <= y1 + 1e-6; v += step) { mk("line", { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: "grid" }, s); mk("text", { x: L - 10, y: Y(v) + 4, "text-anchor": "end" }, s).textContent = axis(v); }
  ticks(small).forEach(([i, t]) => mk("text", { x: X(i), y: H - 8, "text-anchor": i === 0 ? "start" : i === n ? "end" : "middle" }, s).textContent = t);
  const path = v => "M" + v.map((q, i) => `${X(i).toFixed(1)} ${Y(q).toFixed(1)}`).join("L");
  if (shade) { const [a, b] = series.map(q => q.v); mk("path", { class: "gap", d: path(a.map((q, i) => Math.max(q, b[i]))) + "L" + b.map((q, i) => `${X(n - i).toFixed(1)} ${Y(b[n - i]).toFixed(1)}`).join("L") + "Z" }, s); }
  series.forEach((q, k) => mk("path", { class: "l" + k, d: path(q.v) }, s));
  const g = mk("line", { y1: T, y2: H - B, class: "guide" }, s), dots = series.map((_, k) => mk("circle", { r: 5.5, class: "d" + k }, s)); let cur = 0;
  const at = i => { cur = clamp(i, 0, n); g.setAttribute("x1", X(cur)); g.setAttribute("x2", X(cur)); dots.forEach((d, k) => { d.setAttribute("cx", X(cur)); d.setAttribute("cy", Y(series[k].v[cur])); read[k].textContent = fmt(series[k].v[cur]); }); when.textContent = x(cur); s.setAttribute("aria-valuenow", cur); s.setAttribute("aria-valuetext", `${x(cur)}: ` + series.map(q => `${q.name} ${fmt(q.v[cur])}`).join(", ")); };
  at(first ?? n); const move = e => { const r = s.getBoundingClientRect(); at(Math.round(((e.clientX - r.left) / r.width * W - L) / (W - L - R) * n)); }; s.addEventListener("pointermove", move); s.addEventListener("pointerdown", move);
  s.addEventListener("keydown", e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 6, PageDown: -6 }[e.key], v = d ? cur + d : e.key === "Home" ? 0 : e.key === "End" ? n : null; if (v !== null) { e.preventDefault(); at(v); } });
  const rows = ticks(false).length > 8 || n < 13 ? [...Array(n + 1).keys()] : [...Array(n + 1).keys()].filter(i => i % 6 === 0 || i === n), d = el("details", { open: !!open }, el("summary", { textContent: "Show as a table" })), tb = el("table"); tb.append(el("thead", {}, el("tr", {}, el("th", { textContent: head }), ...series.map(q => el("th", { textContent: q.name })))), el("tbody", {}, ...rows.map(i => el("tr", {}, el("td", { textContent: x(i) }), ...series.map(q => el("td", { textContent: fmt(q.v[i]) })))))); const sc = el("div", { className: "scroll", tabIndex: 0 }, tb); sc.setAttribute("role", "region"); sc.setAttribute("aria-label", "Chart numbers"); d.append(sc); f.append(d);
};
const redraw = fn => { let w = innerWidth; addEventListener("resize", () => { if (innerWidth !== w) { w = innerWidth; fn(); } }); };
const months = n => n + (n === 1 ? " month" : " months");

/* ---------- Home: the road ---------- */
const road = $("#road");
if (road) {
  const hero = $("#hero"), rail = $$("#rail button"), box = $("#rail"); let at = 0, scene = null;
  const show = n => { if (n === at) return; at = n; const b = rail[n].dataset; puts("sn", b.n); puts("sd", b.d); $("#sl").href = b.h; $("#sl span").textContent = b.l; rail.forEach((r, i) => { i === n ? r.setAttribute("aria-current", "step") : r.removeAttribute("aria-current"); r.classList.toggle("past", i < n); }); road.setAttribute("aria-valuenow", n + 1); road.setAttribute("aria-valuetext", `${n + 1} of 7, ${b.n}`); hero.dataset.stop = n + 1; if (!scene) bar(n / 6); if (box.scrollWidth > box.clientWidth + 2) box.scrollTo({ left: rail[n].parentElement.offsetLeft - box.clientWidth / 2 + 40, behavior: still ? "auto" : "smooth" }); };
  const bar = v => box.style.setProperty("--at", v.toFixed(4)), go = n => scene ? scene.go(n) : show(n);
  let aim = 0; const to = n => { aim = clamp(n, 0, 6); go(aim); };
  rail.forEach((b, i) => b.addEventListener("click", () => to(i)));
  road.addEventListener("keydown", e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], n = d ? aim + d : e.key === "Home" ? 0 : e.key === "End" ? 6 : null; if (n !== null) { e.preventDefault(); to(n); } }); road.addEventListener("pointerup", () => setTimeout(() => aim = at, 900));
  const flat = () => { scene = null; hero.classList.remove("ready"); hero.classList.add("flat"); }; road.addEventListener("lost3d", flat);
  import("./hero3d.js" + V).then(m => m.start(road, { onStop: show, onMove: bar })).then(s => { scene = s; hero.scene3d = s; hero.classList.add("ready"); }).catch(e => { console.info("3D road not available, showing a photo.", e.message); flat(); });
  const quick = () => { const m = +$("[name=qm]:checked").value, r = loan(20000, 9, m); puts("q1", money(r.pay)); puts("q2", money(r.interest)); $("#qs").style.setProperty("--i", r.interest / r.total * 100 + "%"); }; $("#quick").addEventListener("change", quick); quick();
}

/* ---------- Financing calculator ---------- */
if ($("#calc")) {
  let m = 60; const eq = () => {
    const price = val("c1"), amt = Math.max(0, price + val("c2") - val("c3") - val("c4")), loss = val("c6"), r = loan(amt, val("c5"), m), w = r.left.map((_, i) => worth(price, loss, i)), u = under(r.left, price, loss);
    $("#ev").replaceChildren(...(u.count ? [el("b", { textContent: u.count > m - 1 ? "For the whole loan" : `For ${months(u.count)}` }), ` you would owe more than the car is worth. The gap is widest ${u.at ? `after ${months(u.at)}` : "on the first day"}, at about ${money(u.most)}.`] : [el("b", { textContent: "Never" }), " with these numbers. The car stays worth more than the loan."]));
    chart($("#eqc"), { series: [{ name: "Left to pay", v: r.left }, { name: "Value of the car", v: w }], fmt: v => money(Math.round(v)), axis: v => v >= 1000 ? "$" + +(v / 1000).toFixed(1) + "k" : "$" + Math.round(v), x: i => i ? "After " + months(i) : "On the first day", ticks: s => [...Array(m / 12 + 1).keys()].filter(i => !s || m <= 48 || i % 2 === 0 || i === m / 12 && i % 2 === 0).map(i => [i * 12, i ? i * 12 + "" : "Month 0"]), at: u.count ? u.at : Math.round(m / 2), shade: true, label: "Loan balance and value of the car by month", head: "Time" });
  };
  const run = () => {
    const price = val("c1"), amt = Math.max(0, price + val("c2") - val("c3") - val("c4")), apr = val("c5"), r = loan(amt, apr, m);
    puts("o1", money(r.pay, 2)); puts("o2", money(amt)); puts("o3", money(Math.round(r.interest))); puts("o4", money(Math.round(r.total)));
    $("#ct tbody").replaceChildren(...[24, 36, 48, 60, 72, 84].map(n => { const q = loan(amt, apr, n), d = Math.round(q.interest) - Math.round(r.interest), tr = el("tr", {}, el("th", { scope: "row", textContent: n }), el("td", { textContent: money(q.pay, 2) }), el("td", { textContent: money(Math.round(q.interest)) }), el("td", { textContent: n === m ? "Your choice" : d === 0 ? "Same cost" : d > 0 ? `Costs ${money(d)} more` : `Saves ${money(-d)}` })); if (n === m) tr.className = "on"; return tr; }));
    eq();
  };
  $$("[name=cm]").forEach(i => i.addEventListener("change", () => { m = +i.value; run(); })); $("#calc").addEventListener("submit", e => e.preventDefault()); numbers(run); run(); redraw(eq);
}

/* ---------- Dealer dashboard ---------- */
if ($("#dash")) {
  const { deals, dealStages: st } = await import("./data.js" + V); let pick = deals[0].id, filter = "all"; const list = $("#deals"), side = $("#deal"), cls = s => s === 4 ? "ok" : s === 3 ? "warn" : "info", fits = d => filter === "all" || (filter === "wait" ? d.stage === 3 : filter === "funded" ? d.stage === 4 : d.stage < 3), pill = s => el("span", { className: "pill " + cls(s), textContent: st[s] });
  const draw = () => {
    puts("dk1", deals.filter(d => d.stage < 4).length); puts("dk2", deals.filter(d => d.stage === 3).length); puts("dk3", money(deals.filter(d => d.stage === 4).reduce((a, d) => a + d.amt, 0)));
    const now = deals.filter(fits); if (now.length && !now.some(d => d.id === pick)) pick = now[0].id;
    list.replaceChildren(...(now.length ? now.map(d => { const b = el("button", { type: "button" }, el("span", {}, d.car, el("small", { textContent: d.id })), el("em", { textContent: money(d.amt) }), pill(d.stage)); b.dataset.id = d.id; if (d.id === pick) b.setAttribute("aria-current", "true"); return el("li", {}, b); }) : [el("li", { className: "none", textContent: "Nothing here right now." })]));
    const d = now.find(x => x.id === pick); if (!d) return side.replaceChildren(el("p", { className: "none", textContent: "Choose another filter to see a deal." }));
    const miss = d.docs.findIndex(x => !x[1]), ol = el("ol", { className: "track" }, ...st.map((s, i) => el("li", { className: i < d.stage ? "done" : i === d.stage ? "on" : "", textContent: s })));
    side.replaceChildren(el("h3", {}, d.car, el("span", { textContent: money(d.amt) })), el("p", { textContent: d.note }), ol, el("h4", { textContent: "Documents" }), el("ul", { className: "docs" }, ...d.docs.map(x => el("li", { className: x[1] ? "in" : "" }, x[0], el("span", { textContent: x[1] ? "Received" : "Missing" })))));
    if (miss >= 0) { const b = el("button", { type: "button", className: "btn btn-p", textContent: `Add sample ${d.docs[miss][0].toLowerCase().replace("proof of", "proof of")}` }); b.addEventListener("click", () => { d.docs[miss][1] = 1; d.stage = 4; d.note = "The last document arrived, so the contract was funded."; filter = filter === "wait" ? "all" : filter; press($("#dash .chips"), filter); draw(); side.tabIndex = -1; side.focus({ preventScroll: true }); }); side.append(b); }
  };
  list.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; pick = b.dataset.id; draw(); $(`[data-id="${pick}"]`, list).focus({ preventScroll: true }); if (innerWidth < 900) side.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" }); });
  $("#dash .chips").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { filter = b.dataset.k; press($("#dash .chips"), filter); draw(); } }); draw();
}

/* ---------- Servicing: paying extra ---------- */
if ($("#acct")) {
  const a = $("#acct").dataset, r = loan(+a.amt, +a.apr, +a.n), x = $("#xt"), rest = e => { let b = r.left[+a.paid], n = 0, i = 0; while (b > .005 && n < 600) { const t = b * a.apr / 1200; i += t; b = Math.max(0, b + t - r.pay - e); n++; } return [n, i]; };
  const run = () => { const e = +x.value, [n0, i0] = rest(0), [n, i] = rest(e); puts("xv", money(e)); x.style.setProperty("--p", e / 2 + "%"); puts("xo", e ? `You would finish ${months(n0 - n)} sooner and pay ${money(Math.round(i0 - i))} less interest.` : `${months(n0)} left. Move the slider to see what a little more each month would do.`); }; x.addEventListener("input", run); run();
}

/* ---------- Recovery: map, file and companies follow the steps ---------- */
if ($("#map")) {
  const { steps } = await import("./data.js" + V), pts = $$("#map .pt"), rts = $$("#map .rt"), file = $$("#file li"), chain = $$("#chain li");
  const show = n => { const at = steps[n][0]; pts.forEach((p, i) => { p.classList.toggle("on", i === at); p.classList.toggle("been", i < at); }); rts.forEach((p, i) => p.classList.toggle("on", i < at)); file.forEach((l, i) => l.classList.toggle("on", i <= n)); puts("fst", steps[n][1]); chain.forEach(c => c.classList.toggle("on", c.dataset.s.split(" ").includes(n + ""))); const c = $("#chain .on"), box = $("#chain"); if (box.scrollWidth > box.clientWidth + 2) box.scrollTo({ left: c.offsetLeft - 20, behavior: still ? "auto" : "smooth" }); };
  lists.proc.el.addEventListener("tab", e => show(e.detail)); show(0);
}

/* ---------- Partners: who does what, and the sample portfolio ---------- */
if ($("#parts")) {
  const boxes = $$("#parts input"), run = () => { const on = boxes.filter(b => b.checked), li = t => el("li", { textContent: t }), T = b => b.dataset.t.split("|"); $("#mine").replaceChildren(li("Own the loans and set the policies"), li("Approve every recovery"), ...boxes.filter(b => !b.checked).flatMap(T).map(li)); $("#ours").replaceChildren(...(on.length ? on.flatMap(T).map(li) : [li("Nothing yet. Switch on a part to begin.")])); puts("psum", on.length ? `${on.length} of ${boxes.length} parts handed over. Your choice is copied into the contact form.` : "You would run everything yourself."); $("#pgo").href = "contact.html?who=partner" + (on.length ? "&parts=" + on.map(b => b.value).join(",") : ""); }; boxes.forEach(b => b.addEventListener("change", run)); run();
  const { metrics, months: M } = await import("./data.js" + V); let k = "current"; const draw = () => { const q = metrics[k]; chart($("#portc"), { series: [{ name: q.name, v: q.v }], fmt: v => v + q.unit, axis: v => +v.toFixed(1) + (q.unit === "%" ? "%" : ""), x: i => M[i], ticks: s => M.map((m, i) => [i, m.slice(0, 3)]).filter((_, i) => !s || i % 3 === 0 || i === 11 && false), zero: false, label: `${q.name}, by month. ${q.good}.`, head: "Month" }); $("#portc .key").append(el("i", { textContent: q.good })); }; $("#mets").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { k = b.dataset.k; press($("#mets"), k); draw(); } }); draw(); redraw(draw);
}

/* ---------- Resources ---------- */
const words = i => i.value.toLowerCase().split(/\s+/).filter(Boolean);
if ($("#gl")) {
  const g = $$("#gl .gc"), q = $("#gq"), f = $("#gc"); let cat = "all"; const run = () => { const w = words(q); let n = 0; g.forEach(a => { const ok = (cat === "all" || a.dataset.cat === cat) && w.every(x => a.textContent.toLowerCase().includes(x)); a.hidden = !ok; n += ok; }); $("#gl").classList.toggle("some", n < g.length); $("#g0").hidden = n > 0; puts("gn", `${n} ${n === 1 ? "guide" : "guides"} shown`); };
  q.addEventListener("input", run); f.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { cat = b.dataset.k; press(f, cat); run(); } }); $("#gr").addEventListener("click", () => { q.value = ""; cat = "all"; press(f, cat); run(); q.focus(); });
  const fs = $$("#fl .qa"), fq = $("#fq"), fc = $("#fc"); let who = "all"; const ask = () => { const w = words(fq); let n = 0; fs.forEach(a => { const ok = (who === "all" || a.dataset.c === who) && w.every(x => a.textContent.toLowerCase().includes(x)); a.hidden = !ok; n += ok; }); $("#f0").hidden = n > 0; }; fq.addEventListener("input", ask); fc.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { who = b.dataset.k; press(fc, who); ask(); } });
}

/* ---------- Application demo ---------- */
if ($("#apply")) {
  const form = $("#apply"), sets = $$("fieldset[data-s]", form), tag = $$("#stp li"); let at = 0; const pre = query.get("loan"); if (pre && $(`#a1 option[value="${CSS.escape(pre)}"]`)) $("#a1").value = pre;
  const sums = () => { const amt = Math.max(0, val("a3") - val("a4")), n = +$("#a6").value; return { amt, n, ...loan(amt, val("a5"), n) }; };
  const fit = () => { const s = sums(), top = val("a7"), d = s.pay - top; $("#fit").className = "fit " + (d > 0 ? "over" : "ok"); $("#fit").replaceChildren(el("b", { textContent: `${money(s.pay, 2)} a month` }), s.amt ? d > 0 ? ` is ${money(Math.ceil(d))} over your limit. A lower price or a larger down payment helps without adding interest.` : ` fits your limit. You would pay ${money(Math.round(s.interest))} in interest.` : " because your down payment covers the whole price. You do not need a loan."); };
  const sheet = () => { const s = sums(), c = $$(".chkl input"), dl = r => el("dl", {}, ...r.map(([a, b]) => el("div", {}, el("dt", { textContent: a }), el("dd", { textContent: b })))), li = x => el("li", { textContent: x.value }), no = c.filter(x => !x.checked), yes = c.filter(x => x.checked); $("#sheet").replaceChildren(dl([["Type of loan", $("#a1").selectedOptions[0].text], ["Car", $("#a2").value.trim() || "Not chosen yet"], ["Out-the-door price", money(val("a3"))], ["Down payment and trade-in", money(val("a4"))], ["Amount to borrow", money(s.amt)], ["Term", `${s.n} months`], ["APR used in this estimate", val("a5") + "%"], ["Estimated payment", money(s.pay, 2)], ["Estimated total of payments", money(Math.round(s.total))]]), el("div", { className: "two" }, el("div", {}, el("h3", { textContent: "Ready" }), yes.length ? el("ul", { className: "ticks" }, ...yes.map(li)) : el("p", { textContent: "Nothing yet" })), el("div", {}, el("h3", { textContent: "Still to find" }), no.length ? el("ul", {}, ...no.map(li)) : el("p", { textContent: "Nothing. You have it all." })))); };
  const show = n => { at = clamp(n, 0, 3); sets.forEach((s, i) => s.hidden = i !== at); tag.forEach((t, i) => { i === at ? t.setAttribute("aria-current", "step") : t.removeAttribute("aria-current"); t.classList.toggle("done", i < at); }); $("#ab").hidden = !at; $("#an").hidden = at === 3; $("#ap").hidden = at !== 3; if (at === 3) sheet(); $("legend", sets[at]).focus({ preventScroll: true }); if (form.getBoundingClientRect().top < 60) form.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" }); };
  form.addEventListener("submit", e => { e.preventDefault(); const bad = $("[aria-invalid=true]", sets[at]); if (bad) return bad.focus(); if (at < 3) show(at + 1); }); $("#ab").addEventListener("click", () => show(at - 1)); $("#ap").addEventListener("click", () => print()); numbers(fit); $("#a6").addEventListener("change", fit); fit();
}

/* ---------- Contact ---------- */
if ($("#cform")) {
  const form = $("#cform"), who = $$("[name=who]"), topics = { buyer: ["Financing a car", "A loan I already have", "Moving my due date", "A payoff amount", "Changing my details", "Something else"], dealer: ["Becoming a partner", "Programs and training", "A funding question", "Something else"], partner: ["Loan servicing", "Recovery and vendors", "Remarketing", "Several of these"], recovery: ["Vehicle recovery", "Storage or transport", "Auction", "Vendor requirements"], other: ["General question", "Press or design", "Accessibility"] };
  const pick = k => { const i = who.find(x => x.value === k); if (!i) return; i.checked = true; puts("ch", i.dataset.h); puts("cp", i.dataset.p); $("#fbiz").hidden = !i.dataset.b; $("#fbiz label").textContent = i.dataset.b || "Company name"; $("#f2").required = !!i.dataset.b; $("#f6").replaceChildren(...topics[k].map(t => el("option", { textContent: t }))); };
  who.forEach(i => i.addEventListener("change", () => { pick(i.value); $$(".err", form).forEach(x => x.remove()); $$("[aria-invalid]", form).forEach(x => x.removeAttribute("aria-invalid")); })); pick(topics[query.get("who")] ? query.get("who") : "buyer");
  const about = { "due-date": "Moving my due date", payoff: "A payoff amount", details: "Changing my details" }[query.get("about")]; if (about) $("#f6").value = about;
  const names = { servicing: "loan servicing", support: "payment support", recovery: "recovery coordination", vendors: "vendor management", remarketing: "remarketing", reporting: "operational reporting" }, parts = (query.get("parts") || "").split(",").map(x => names[x]).filter(Boolean); if (parts.length) { $("#f5").value = `We would like to talk about: ${parts.join(", ")}.`; if (parts.length > 1) $("#f6").value = "Several of these"; }
  const rules = { f1: v => v ? "" : "Enter your name.", f2: v => v || $("#fbiz").hidden ? "" : `Enter your ${$("#fbiz label").textContent.toLowerCase()}.`, f3: v => !v ? "Enter your email address." : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "Check the email address. It should look like name@example.com.", f4: v => !v || (/^[\d\s().+-]+$/.test(v) && v.replace(/\D/g, "").length >= 10) ? "" : "Enter a phone number with at least 10 digits, or leave it empty.", f5: v => !v ? "Write a short message." : /\b\d{3}-\d{2}-\d{4}\b/.test(v) ? "Please remove the Social Security number from your message." : "" };
  const check = id => { const i = $("#" + id), m = rules[id](i.value.trim()), box = i.closest(".field"); $(".err", box)?.remove(); if (m) { i.setAttribute("aria-invalid", true); i.setAttribute("aria-describedby", id + "e"); box.append(el("p", { className: "err", id: id + "e", textContent: m })); } else { i.removeAttribute("aria-invalid"); i.removeAttribute("aria-describedby"); } return !m; };
  Object.keys(rules).forEach(id => { $("#" + id).addEventListener("blur", e => { if (e.target.value.trim()) check(id); }); $("#" + id).addEventListener("input", e => { if (e.target.getAttribute("aria-invalid")) check(id); }); });
  form.addEventListener("submit", e => { e.preventDefault(); const bad = Object.keys(rules).filter(id => !check(id)); if (bad.length) return $("#" + bad[0]).focus(); puts("sentp", "With a real company it would now be on its way. This is a concept, so nothing was sent or saved. This is what the team would have received:"); $("#sentb").replaceChildren(el("dl", {}, ...[["From", $("#f1").value.trim()], ...($("#fbiz").hidden ? [] : [[$("#fbiz label").textContent, $("#f2").value.trim()]]), ["Email", $("#f3").value.trim()], ...($("#f4").value.trim() ? [["Phone", $("#f4").value.trim()]] : []), ["About", $("#f6").value], ["Message", $("#f5").value.trim()]].map(([a, b]) => el("div", {}, el("dt", { textContent: a }), el("dd", { textContent: b }))))); form.hidden = true; $("#sent").hidden = false; $("#sent").focus(); });
  $("#again").addEventListener("click", () => { $("#sent").hidden = true; form.hidden = false; $("#f1").focus(); });
}

/* ---------- Gentle reveals ---------- */
if (!still) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -10%" }); $$(".head, .quick, .stage, .who-i, .hand, .prom, .gc, .does, .calc-g, .eq-g, .dash, .join, .build, .port-g, .late-l, .veh-g, .proc-g, .end .wrap").forEach(e => { if (e.getBoundingClientRect().top > innerHeight) { e.classList.add("rv"); io.observe(e); } }); }
