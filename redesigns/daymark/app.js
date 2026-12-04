import { plan, money, savings, loan, card } from "./month.js";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches, data = JSON.parse($("#data").textContent), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- Navigation ---------- */
const nav = $("#nav"), burger = $("#burger"), items = $$(".mi > button");
const closeMenus = keep => items.forEach(b => b !== keep && b.setAttribute("aria-expanded", "false"));
const drawer = open => { document.documentElement.classList.toggle("open", open); burger.setAttribute("aria-expanded", open); if (!open) closeMenus(); };
items.forEach(b => b.addEventListener("click", () => { const o = b.getAttribute("aria-expanded") !== "true"; closeMenus(b); b.setAttribute("aria-expanded", o); }));
burger.addEventListener("click", () => drawer(!document.documentElement.classList.contains("open")));
document.addEventListener("click", e => { if (!e.target.closest(".mi")) closeMenus(); if (e.target.closest("#menu a, .nav-r a, .logo")) { closeMenus(); drawer(false); } });
document.addEventListener("keydown", e => { if (e.key !== "Escape") return; const b = items.find(x => x.getAttribute("aria-expanded") === "true"); if (b) { closeMenus(); b.focus(); } else if (document.documentElement.classList.contains("open")) { drawer(false); burger.focus(); } });
$("#menu").addEventListener("focusout", e => { if (e.relatedTarget && !e.relatedTarget.closest(".mi") && !document.documentElement.classList.contains("open")) closeMenus(); });
matchMedia("(min-width: 1181px)").addEventListener("change", () => drawer(false));
const solid = () => nav.classList.toggle("solid", scrollY > 40); addEventListener("scroll", solid, { passive: true }); solid();
const spy = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const id = e.target.id; $$(".ml").forEach(a => a.getAttribute("href") === "#" + id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")); items.forEach(b => b.classList.toggle("cur", b.getAttribute("aria-controls") === "m-" + id)); }), { rootMargin: "-45% 0px -50%" });
$$("main > section[id]").forEach(s => spy.observe(s));

/* ---------- Tabs ---------- */
const tabLists = {};
$$("[role=tablist]").forEach(l => {
  const name = l.dataset.tabs || l.closest("[data-tabs]").dataset.tabs, tabs = $$("[role=tab]", l);
  const go = (t, focus) => { tabs.forEach(x => { const on = x === t; x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1; $("#" + x.getAttribute("aria-controls")).hidden = !on; }); if (focus) t.focus(); if (l.scrollWidth > l.clientWidth) l.scrollTo({ left: t.offsetLeft - 20, behavior: still ? "auto" : "smooth" }); l.dispatchEvent(new CustomEvent("tab", { detail: t.dataset.k })); };
  tabs.forEach((t, i) => { t.addEventListener("click", () => go(t)); t.addEventListener("keydown", e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], n = d ? (i + d + tabs.length) % tabs.length : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : -1; if (n >= 0) { e.preventDefault(); go(tabs[n], true); } }); });
  tabLists[name] = { el: l, go: k => { const t = tabs.find(x => x.dataset.k === k); t && go(t); } };
});

/* Links can open the right tab, filter or question when they land on a section */
const pickers = {
  "#personal": k => tabLists.personal.go(k), "#digital": k => tabLists.digital.go(k), "#tools": k => tabLists.tools.go(k),
  "#business": k => stage(k), "#borrowing": k => need(k), "#learn": k => topic(k), "#help": k => { filter("all"); $("#fq").value = ""; search(); const q = $("#" + k + " button"); q && setQ(q, true); return q && q.closest(".qa"); }
};
document.addEventListener("click", e => { const a = e.target.closest("a[data-pick]"); if (!a) return; const k = a.dataset.pick, h = a.getAttribute("href"); const d = a.closest("dialog"); if (d) d.close(); const to = k && pickers[h] && pickers[h](k); if (to) { e.preventDefault(); history.pushState(null, "", h); setTimeout(() => to.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" }), 30); } });

/* ---------- Dialogs ---------- */
$$("dialog").forEach(d => d.addEventListener("click", e => { if (e.target === d) d.close(); }));
$$("[data-open]").forEach(b => b.addEventListener("click", () => { $("#" + b.dataset.open).showModal(); if (b.dataset.open === "dsearch") { $("#sq").value = ""; find(); $("#sq").focus(); } }));
function topic(id) { const t = data.topics.find(x => x.id === id); $("#dth").textContent = t.name; $("#dtb").replaceChildren(...t.body.map(x => Object.assign(document.createElement("p"), { textContent: x }))); const a = $("#dts"); a.href = t.src[1]; a.textContent = "Read more at " + t.src[0]; $("#dtopic").showModal(); }
$$("[data-topic]").forEach(b => b.addEventListener("click", () => topic(b.dataset.topic)));
const find = () => {
  const words = $("#sq").value.toLowerCase().split(/\s+/).filter(Boolean), hits = words.length ? data.index.filter(([n, s]) => words.every(w => (n + " " + s).toLowerCase().includes(w))).slice(0, 8) : data.index.filter(x => ["Checking", "Savings calculator", "Report a payment you do not recognize", "How do I open an account?"].includes(x[0]));
  $("#sres").replaceChildren(...hits.map(([n, s, h, k]) => { const li = document.createElement("li"), a = Object.assign(document.createElement("a"), { href: h, textContent: n }); a.dataset.pick = k; a.append(Object.assign(document.createElement("small"), { textContent: s })); li.append(a); return li; }));
  $("#snone").textContent = hits.length ? "" : "Nothing matches that. Try one word, such as “loan” or “card”.";
};
$("#sq").addEventListener("input", find); $("#dsearch form").addEventListener("submit", e => { if (e.submitter && e.submitter.matches(".icb") && document.activeElement !== $("#sq")) return; e.preventDefault(); if (document.activeElement === $("#sq")) { const a = $("#sres a"); a && a.click(); } else $("#dsearch").close(); });

/* ---------- Hero: the month ---------- */
const cv = $("#cv"), tip = $("#tip"), hero = $("#hero"), opt = { repair: $("#w-repair"), rent: $("#w-rent"), save: $("#w-save") };
let month = plan(), day = month.low.n, scene = null;
const say = d => `${d.week}, June ${d.n}. Balance ${money(d.bal)}. ${d.ev.map(e => e[0] + " " + money(e[1])).join(", ")}`;
const showDay = n => {
  day = n; const d = month.days[n - 1]; cv.setAttribute("aria-valuenow", n); cv.setAttribute("aria-valuetext", say(d)); tip.classList.toggle("neg", d.bal < 0);
  $("b", tip).textContent = money(d.bal); $("span", tip).textContent = `${d.week.slice(0, 3)}, June ${n}` + (n === month.low.n ? ", lowest day" : "");
  $("ul", tip).replaceChildren(...d.ev.map(e => { const li = document.createElement("li"); li.append(e[0], Object.assign(document.createElement("i"), { textContent: (e[1] > 0 ? "+" : "") + money(e[1]) })); return li; })); $$(".bars li").forEach((li, i) => li.classList.toggle("on", i === n - 1)); scene && scene.select(n);
};
const update = () => {
  month = plan({ repair: opt.repair.checked, rent: opt.rent.checked, save: opt.save.checked }); const l = month.low, w = $(".what");
  $("#lowt").textContent = month.under ? `${month.under} days below zero. Lowest` : "Lowest day"; $("#lowv").textContent = money(l.bal); $("#lowd").textContent = `${l.week}, June ${l.n}`; w.classList.toggle("neg", l.bal < 0);
  $$(".bars li").forEach((li, i) => { const d = month.days[i]; li.style.setProperty("--h", Math.max(1, d.bal / 40) + "%"); li.className = d.bal < 0 ? "neg" : d.ev.some(e => e[2] === "pay") ? "pay" : ""; });
  scene && scene.set(month); showDay(l.n);
};
Object.values(opt).forEach(i => i.addEventListener("change", update));
cv.addEventListener("keydown", e => { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -7, ArrowDown: 7 }[e.key], n = d ? clamp(day + d, 1, 30) : e.key === "Home" ? 1 : e.key === "End" ? 30 : 0; if (n) { e.preventDefault(); showDay(n); } });
const flat = () => { scene = null; hero.classList.remove("ready"); hero.classList.add("flat"); };
update();
import("./hero3d.js?v=" + new URL(import.meta.url).searchParams.get("v")).then(m => m.start(cv, {
  pick: showDay, move: (p, W) => { tip.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`; tip.classList.toggle("left", p.x > W - 190); }
})).then(s => { scene = s; hero.scene3d = s; hero.classList.add("ready"); s.set(month); s.select(day); cv.addEventListener("lost3d", flat); }).catch(e => { console.info("3D calendar not available, showing the flat one.", e.message); flat(); });

/* ---------- Digital banking demo ---------- */
const bank = { chk: 1663, sav: 4200 }, notes = $("#notes"), phone = $("#phone"); let flip = false;
const note = (t, s) => { const li = document.createElement("li"); li.append(Object.assign(document.createElement("b"), { textContent: t }), s); notes.prepend(li); while (notes.children.length > 3) notes.lastChild.remove(); if (!still) phone.animate([{ rotate: "0deg" }, { rotate: "-1.2deg" }, { rotate: "1.2deg" }, { rotate: "0deg" }], { duration: 260 }); };
const bals = () => $$("[data-bal]").forEach(e => e.textContent = money(bank[e.dataset.bal], 2));
const amt = $("#amt"), xf = () => { const [a, b] = flip ? ["sav", "chk"] : ["chk", "sav"], n = { chk: "Checking", sav: "Savings" }; amt.max = Math.max(10, Math.min(600, Math.floor(bank[a] / 10) * 10)); const v = +amt.value, ok = bank[a] >= v; $("[data-from]").textContent = n[a]; $("[data-to]").textContent = n[b]; $("#amtv").textContent = money(v); $("[data-after=from]").textContent = ok ? "Leaves " + money(bank[a] - v, 2) : "Not enough money"; $("[data-after=to]").textContent = "Becomes " + money(bank[b] + v, 2); $("#send").textContent = `Move ${money(v)} to ${n[b].toLowerCase()}`; $("#send").disabled = !ok; return [a, b, v, n]; };
amt.addEventListener("input", xf); $("#swap").addEventListener("click", () => { flip = !flip; xf(); });
$("#xfer").addEventListener("submit", e => { e.preventDefault(); const [a, b, v, n] = xf(); if (bank[a] < v) return; bank[a] -= v; bank[b] += v; bals(); xf(); note(`${money(v)} moved`, `From ${n[a].toLowerCase()} to ${n[b].toLowerCase()}`); }); bals(); xf();
$("#lockc").addEventListener("change", e => { const l = e.target.checked; $("#plastic").classList.toggle("locked", l); ["online", "abroad", "lim"].forEach(i => $("#" + i).disabled = l); note(l ? "Card locked" : "Card unlocked", "Debit card ending 0426"); });
$("#online").addEventListener("change", e => note("Online purchases " + (e.target.checked ? "on" : "off"), "Debit card ending 0426")); $("#abroad").addEventListener("change", e => note("Use outside the US " + (e.target.checked ? "on" : "off"), "Debit card ending 0426"));
const lim = $("#lim"), limv = () => $("#limv").textContent = money(+lim.value); lim.addEventListener("input", limv); lim.addEventListener("change", () => note("Daily limit changed", "Now " + money(+lim.value))); limv();
const demo = $("#demo");
if (!still && matchMedia("(hover: hover)").matches) { demo.addEventListener("pointermove", e => { const r = demo.getBoundingClientRect(); demo.style.setProperty("--x", ((e.clientX - r.left) / r.width - .5).toFixed(3)); demo.style.setProperty("--y", ((e.clientY - r.top) / r.height - .5).toFixed(3)); }); demo.addEventListener("pointerleave", () => { demo.style.setProperty("--x", 0); demo.style.setProperty("--y", 0); }); }

/* ---------- Business stages, loan filter ---------- */
function stage(k) { $$(".st").forEach(s => { const on = s.id === "b-" + k; s.classList.toggle("on", on); $("button", s).setAttribute("aria-expanded", on); }); }
$$(".st").forEach(s => s.addEventListener("click", () => stage($("button", s).dataset.k)));
const press = (box, k) => $$("button", box).forEach(b => b.setAttribute("aria-pressed", b.dataset.k === k));
const needs = $("#borrowing .chips");
function need(k) { press(needs, k); $$(".cmp-r").forEach(r => r.classList.toggle("dim", k !== "all" && !r.dataset.tags.split(" ").includes(k))); }
needs.addEventListener("click", e => { const b = e.target.closest("button"); b && need(b.dataset.k); });

/* ---------- Calculators ---------- */
const val = id => +$("#" + id).dataset.v, put = (id, t) => $("#" + id).textContent = t;
const spanY = n => n + (n === 1 ? " year" : " years");
const NS = "http://www.w3.org/2000/svg", mk = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p && p.append(e); return e; };
/* Two lines over time with a movable guide, plus the same numbers as a table */
const chart = (key, rows, names, filled) => {
  const f = $(`[data-chart=${key}]`), W = clamp(Math.round($(".tool:not([hidden]) .tool-out").clientWidth), 290, 640), H = W < 420 ? 210 : 240, L = 52, B = 26, T = 12, n = rows.length - 1, open = f.querySelector("details")?.open, peak = Math.max(1, ...rows.flat()), step = [1, 2, 2.5, 5, 10].map(m => m * 10 ** Math.floor(Math.log10(peak / 3))).find(s => peak / s <= 4) || peak / 3, max = Math.ceil(peak / step) * step, x = i => L + i / n * (W - L - 8), y = v => T + (1 - v / max) * (H - T - B), short = v => v >= 1e6 ? "$" + +(v / 1e6).toFixed(2) + "M" : v >= 1000 ? "$" + +(v / 1000).toFixed(1) + "k" : "$" + Math.round(v);
  f.replaceChildren(); const cap = Object.assign(document.createElement("figcaption"), { className: "key" }); const read = names.map((t, i) => { const s = document.createElement("span"), b = document.createElement("b"); s.className = "k" + i; s.append(t, b); cap.append(s); return b; }), yr = document.createElement("em"); cap.append(yr); f.append(cap);
  const s = mk("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `${names[0]} and ${names[1].toLowerCase()} over ${spanY(n)}. The table below has the numbers.` }, f);
  for (let v = 0; v <= max + 1e-6; v += step) { mk("line", { x1: L, x2: W - 8, y1: y(v), y2: y(v), class: "grid" }, s); mk("text", { x: L - 8, y: y(v) + 4, "text-anchor": "end" }, s).textContent = short(v); }
  const every = Math.ceil(n / (W < 420 ? 4 : 6)); for (let i = 0; i <= n; i += every) mk("text", { x: x(i), y: H - 6, "text-anchor": i ? "middle" : "start" }, s).textContent = i ? i : "Year 0";
  [0, 1].forEach(k => { const pts = rows.map((r, i) => `${x(i).toFixed(1)},${y(r[k]).toFixed(1)}`); if (filled) mk("path", { d: `M${pts.join("L")}L${k ? rows.map((r, i) => `${x(n - i).toFixed(1)},${y(rows[n - i][0]).toFixed(1)}`).join("L") : `${x(n)},${y(0)}L${x(0)},${y(0)}`}Z`, class: "f" + k }, s); mk("path", { d: "M" + pts.join("L"), class: "l" + k }, s); });
  const g = mk("line", { y1: T, y2: H - B, class: "guide" }, s), dots = [0, 1].map(k => mk("circle", { r: 5, class: "d" + k }, s));
  const at = i => { g.setAttribute("x1", x(i)); g.setAttribute("x2", x(i)); dots.forEach((d, k) => { d.setAttribute("cx", x(i)); d.setAttribute("cy", y(rows[i][k])); read[k].textContent = money(rows[i][k]); }); yr.textContent = "After " + spanY(i); };
  at(n); s.addEventListener("pointermove", e => { const r = s.getBoundingClientRect(); at(clamp(Math.round(((e.clientX - r.left) / r.width * W - L) / (W - L - 8) * n), 0, n)); }); s.addEventListener("pointerleave", () => at(n));
  const d = document.createElement("details"); d.open = !!open; d.innerHTML = `<summary>Show as a table</summary><div class="scroll" tabindex="0" role="region" aria-label="Numbers by year"><table><thead><tr><th>Year</th><th>${names[0]}</th><th>${names[1]}</th></tr></thead><tbody>${rows.map((r, i) => `<tr><td>${i}</td><td>${money(r[0])}</td><td>${money(r[1])}</td></tr>`).join("")}</tbody></table></div>`; f.append(d);
};
const calc = {
  s() { const r = savings(val("s1"), val("s2"), val("s3"), val("s4")); put("so1", money(r.total)); put("so2", money(r.paid)); put("so3", money(r.interest)); chart("savings", r.rows.map(x => [x.paid, x.total]), ["You put in", "Balance with interest"], true); },
  l() { const r = loan(val("l1"), val("l2"), val("l3")); put("lo1", money(r.pay, 2)); put("lo2", money(r.total)); put("lo3", money(r.interest)); chart("loan", r.rows.map(x => [x.left, x.interest]), ["Left to repay", "Interest paid so far"]); },
  m() { const a = Math.max(0, val("m1") - val("m2")), r = loan(a, val("m3"), val("m4")); put("mo1", money(r.pay, 2)); put("mo2", money(a)); put("mo3", money(r.interest)); put("mo4", money(r.total)); chart("mortgage", r.rows.map(x => [x.left, x.interest]), ["Left to repay", "Interest paid so far"]); },
  c() {
    const [a, b] = ["a", "b"].map(k => card(val("cs"), val(`c${k}r`), val(`c${k}f`), val("cb"), val(`c${k}a`))), d = Math.round(a.net) - Math.round(b.net), t = n => n < 0 ? `Costs ${money(-n)}` : `Worth ${money(n)}`;
    put("co1", d ? `Card ${d > 0 ? "A" : "B"}, by ${money(Math.abs(d))}` : "About the same"); put("co2", t(Math.round(a.net))); put("co3", t(Math.round(b.net)));
    $("[data-chart=cards]").innerHTML = `<table class="cards-t"><thead><tr><th></th><th>Card A</th><th>Card B</th></tr></thead><tbody>${[["Rewards", "rewards", 1], ["Annual fee", "fee", -1], ["Interest on your balance", "interest", -1]].map(([n, k, s]) => `<tr><th>${n}</th>${[a, b].map(c => `<td>${(s > 0 && c[k] ? "+" : "") + money(s * Math.round(c[k]) || 0)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  }
};
$$(".num").forEach(box => {
  const i = $("input[type=text]", box), r = $("input[type=range]", box), lo = +i.dataset.min, hi = +i.dataset.max, fam = i.id[0], whole = +r.step >= 1;
  const set = (v, from) => { i.dataset.v = v; if (from !== i) i.value = v.toLocaleString("en-US", { maximumFractionDigits: 2 }); if (from !== r) r.value = v; r.style.setProperty("--p", (v - lo) / (hi - lo) * 100 + "%"); calc[fam](); };
  i.addEventListener("input", () => { const t = i.value.replace(/[$,%\s]/g, ""), v = parseFloat(t); const ok = t !== "" && isFinite(v) && v >= lo && v <= hi; i.setAttribute("aria-invalid", !ok); let m = $(".err", box); if (!ok) { if (!m) { m = Object.assign(document.createElement("p"), { className: "err", id: i.id + "e" }); box.append(m); i.setAttribute("aria-describedby", m.id); } m.textContent = `Enter a number from ${lo.toLocaleString("en-US")} to ${hi.toLocaleString("en-US")}.`; } else { m && m.remove(); set(/^[lms][34]$/.test(i.id) && whole ? Math.round(v) : v, i); } });
  i.addEventListener("blur", () => { i.setAttribute("aria-invalid", false); $(".err", box)?.remove(); set(+i.dataset.v); });
  r.addEventListener("input", () => { i.setAttribute("aria-invalid", false); $(".err", box)?.remove(); set(+r.value, r); }); r.style.setProperty("--p", (r.value - lo) / (hi - lo) * 100 + "%");
});
const all = () => Object.values(calc).forEach(f => f()); all(); tabLists.tools.el.addEventListener("tab", all);
let wide = innerWidth; addEventListener("resize", () => { if (innerWidth !== wide) { wide = innerWidth; all(); } });

/* ---------- Security alert ---------- */
const trail = $$("#trail li"), acts = $("#alacts"), first = [$("#alh").textContent, $("#alp").textContent], timers = [];
const al = (h, p, n, again) => { $("#alh").textContent = h; $("#alp").textContent = p; trail.forEach((l, i) => l.classList.toggle("on", i < n)); acts.replaceChildren(...(again ? [Object.assign(document.createElement("button"), { type: "button", className: "btn btn-g", textContent: "Start again" })] : fresh)); $("#alert").classList.toggle("done", !!again); };
const fresh = [...acts.children];
acts.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; timers.splice(0).forEach(clearTimeout); const a = b.dataset.a; if (!a) al(...first, 1); else if (a === "yes") al("Thanks. The payment went through.", "Nothing else changes, and the card stays on.", 2, true); else { al("The payment was stopped.", "Your card is locked. A replacement is being made, and your account number stays the same.", 2, true); [3, 4].forEach((n, i) => timers.push(setTimeout(() => trail[n - 1].classList.add("on"), still ? 0 : 500 * (i + 1)))); } $("#alh").focus({ preventScroll: true }); });

/* ---------- Help ---------- */
const qas = $$(".qa"), cats = $("#help .chips"); let cat = "all";
const setQ = (b, o) => { b.setAttribute("aria-expanded", o); b.closest(".qa").classList.toggle("on", o); };
qas.forEach(q => $("button", q).addEventListener("click", e => setQ(e.currentTarget, e.currentTarget.getAttribute("aria-expanded") !== "true")));
function search() { const w = $("#fq").value.toLowerCase().split(/\s+/).filter(Boolean); let n = 0; qas.forEach(q => { const ok = (cat === "all" || q.dataset.c === cat) && w.every(x => q.textContent.toLowerCase().includes(x)); q.hidden = !ok; n += ok; }); $("#none").hidden = n > 0; }
function filter(k) { cat = k; press(cats, k); search(); }
cats.addEventListener("click", e => { const b = e.target.closest("button"); b && filter(b.dataset.k); }); $("#fq").addEventListener("input", search);

/* ---------- Opening checklist ---------- */
const seg = $(".seg"), lists = $$(".checks"), prog = () => { const l = lists.find(x => !x.hidden), c = $$("input", l), n = c.filter(x => x.checked).length; $("#prog").textContent = n === c.length ? "You have everything. You are ready to talk to a bank." : `${n} of ${c.length} ready`; $(".row-t").style.setProperty("--done", n / c.length); $$(".row-t i").forEach((t, i) => t.classList.toggle("on", i < Math.round(n / c.length * 7))); };
seg.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; press(seg, b.dataset.k); lists.forEach(l => l.hidden = l.dataset.list !== b.dataset.k); prog(); }); lists.forEach(l => l.addEventListener("change", prog)); prog();

/* ---------- Gentle reveals ---------- */
if (!still) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8%" }); $$(".head, .sheet-w, .demo, .stagesb, .tools, .cmp, .topics li, .prot li, .alert, .ready, .row-t, .learn-h img").forEach(e => { if (e.getBoundingClientRect().top > innerHeight) { e.classList.add("rv"); io.observe(e); } }); }
