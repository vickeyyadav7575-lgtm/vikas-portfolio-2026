/* Balaji Industries concept: loader, 3D stage, product browser, gallery, enquiry. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ramp = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement, SITE = "https://balajiindustries.in/";

/* Product facts come from balajiindustries.in and the Balaji Industries catalogue. */
const P = [
  ["Aluminised Fire Proximity Suit", "proximity", "Aluminised fire proximity suit with hood and gold visor", "Hood, coat, trousers, gloves and boot covers with an aluminised outer layer, for work close to fire. The catalogue lists it with EN ISO 11612 and EN ISO 11611.", "aluminised-fire-proximity-suit"],
  ["Turnout Gear", "turnout", "Dark turnout jacket and trousers with yellow reflective bands and a fire helmet", "Structural fire fighting jacket and trousers. Balaji Industries has announced certification of its suit to BIS IS 16890:2024 and CE EN 469:2020 for Category 2.", "turnout-gear"],
  ["Fire Entry Suit", "entry", "Aluminised fire entry suit seen from the side", "A suit for entering fire, listed with EN 1486 in the catalogue. A non-aluminised fire entry suit is also made.", "fire-entry-suit"],
  ["Safety Products", "helmet", "Fire helmet with a gold visor", "Fire helmets, aluminised and aramid hoods, FR balaclavas, visors, safety shoes and leg guards.", "safety-product"],
  ["FR Clothing", "fr", "Red flame retardant coverall with reflective bands", "Flame resistant suits and coveralls. The FR coverall is listed with EN ISO 11612, EN ISO 11611 and EN 1149.", "fr-clothing-suit"],
  ["Safety Gloves", "gloves", "Aluminised aramid hand gloves", "Aramid, aluminised, leather aramid, knitted aramid and PVC gloves, plus fireman gloves listed with EN 659.", "safety-gloves"],
  ["Fire Blanket", "blanket", "Red fire blanket pack next to a white fibreglass blanket", "Fibreglass fire blankets in 0.5, 0.8 and 1 mm, listed with IS 11871, and Water Cool Jel blankets for burns.", "fire-blanket"],
  ["Chemical Suit", "chem", "Yellow PVC chemical suit with hood and face window", "PVC chemical suits with a hood and face window, plus PVC aprons and gloves.", "chemical-suit"],
  ["Dust Mask", "mask", "Yellow AiroFresh dust mask with a valve", "AiroFresh masks in five models: A-101, A-44, A-410, A-420 and A-95, listed as FFP1.", "airofresh-dust-mask"],
  ["Chemical Safety Suit", "airline", "Yellow PVC airline suit with a full hood and air hose", "Full body suits for chemical work, including a PVC airline suit with a full hood.", "chemical-safety-suit"],
  ["Fire Retardant Coverall", "coverall", "Orange inherent flame retardant coverall with reflective bands", "Coveralls in inherent flame retardant, FR, cotton and poly cotton. The IFR coverall is listed with EN ISO 11612, EN ISO 11611, EN 1149 and NFPA 2112.", "fire-retardant-coverall"],
  ["Molten Metal Garments", "molten", "Navy molten metal suit with jacket and trousers", "Suits, coats and jackets for work near molten metal. The catalogue lists a D3/E3 molten metal suit.", "molten-metal-garments"],
  ["Arc Flash Protection", "arc", "Navy arc flash suit with hood and green face shield", "Arc flash suits from 8 to 40 cal/cm², listed as HRC 2, 3 and 4, plus arc flash hoods, jackets and visors.", "arc-flash"],
  ["Aprons", "apron", "Aluminised apron on a mannequin", "Aluminised, aluminised aramid, aramid and PVC aprons.", "apron"],
  ["Cut Resistant Apparel", "cut", "Grey cut resistant sleeves on two arms", "Cut resistant sleeves in high performance polyethylene, with an E-glass or steel wire core.", "cut-resistant-apparels"]
];

/* ---------- Loader: fills as real steps finish, then gets out of the way ---------- */
const intro = $("#intro"), ringP = $(".ring-p"), t0 = performance.now();
let steps = 0, introDone = false;
const showIntro = !root.classList.contains("seen") && !reduced && intro;
function step() { steps++; if (ringP) ringP.style.strokeDashoffset = 100 - steps * 25; if (steps >= 4) finishIntro(); }
function finishIntro() {
  if (introDone) return; introDone = true;
  const wait = showIntro ? Math.max(0, 1150 - (performance.now() - t0)) : 0;
  setTimeout(() => { root.classList.add("go"); if (showIntro) intro.classList.add("out"); try { sessionStorage.setItem("bi-intro", "1"); } catch {} }, wait);
}
if (!showIntro) root.classList.add("go");
setTimeout(finishIntro, 2600);
step();
(document.fonts ? document.fonts.ready : Promise.resolve()).then(step);

/* ---------- Navigation ---------- */
const nav = $("#nav"), burger = $("#burger"), menu = $("#menu");
burger.addEventListener("click", () => { const o = burger.getAttribute("aria-expanded") !== "true"; burger.setAttribute("aria-expanded", o); burger.setAttribute("aria-label", o ? "Close menu" : "Open menu"); menu.classList.toggle("open", o); });
menu.addEventListener("click", e => { if (e.target.closest("a")) { burger.setAttribute("aria-expanded", "false"); burger.setAttribute("aria-label", "Open menu"); menu.classList.remove("open"); } });
addEventListener("keydown", e => { if (e.key === "Escape" && menu.classList.contains("open")) { burger.click(); burger.focus(); } });
const secs = $$("#menu a").map(a => [a, $(a.getAttribute("href"))]);
const spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) secs.forEach(([a, x]) => a.toggleAttribute("aria-current", x === e.target)); }), { rootMargin: "-45% 0px -50% 0px" });
secs.forEach(([, x]) => x && spy.observe(x));

/* ---------- 3D stage and scroll story ---------- */
const xp = $(".xp"), stage = $("#stage"), hero = $("#hero"), drag = $("#drag"), cue = $(".scroll-cue"), note = $(".model-note");
const chaps = [[$(".c1"), matchMedia("(max-width: 900px)").matches ? .31 : .18, matchMedia("(max-width: 900px)").matches ? .42 : .38], [$(".c2"), .42, .62]];

/* The headline types itself in, one letter at a time, once the loader has gone. Screen readers get the plain text. */
const h1 = $("h1", hero);
h1.setAttribute("aria-label", [...h1.children].map(l => l.textContent.trim()).join(" "));
let ci = 0;
for (const line of $$(".ln > span", h1)) {
  const text = line.textContent; line.textContent = ""; line.setAttribute("aria-hidden", "true");
  for (const c of text) { const sp = document.createElement("span"); sp.className = "ch"; sp.textContent = c; sp.style.setProperty("--i", ci++); line.append(sp); }
}
const caret = document.createElement("span"); caret.className = "caret"; caret.setAttribute("aria-hidden", "true"); caret.style.setProperty("--i", ci);
$$(".ln > span", h1).at(-1).append(caret);
h1.classList.add("typed");
const hots = Object.fromEntries($$(".hot").map(b => [b.dataset.id, b]));
const tips = Object.fromEntries($$(".tip").map(t => [t.id.slice(2), t]));
let scene = null, p = 0, dragged = false, tipOn = null;

function placeTips(anchors, prog) {
  const show = prog > .15 && prog < .3;
  for (const a of anchors) {
    const b = hots[a.id]; if (!b) continue;
    const on = show && a.on;
    b.classList.toggle("off", !on); b.tabIndex = on ? 0 : -1;
    b.style.transform = `translate(${a.x}px, ${a.y}px)`;
    const t = tips[a.id], left = a.x > stage.clientWidth - 280;
    t.style.transform = `translate(${left ? a.x - 262 : a.x + 24}px, ${a.y - 20}px)`;
    if (!on && tipOn === a.id) setTip(null);
  }
}
function setTip(id) { tipOn = id; for (const k in tips) tips[k].classList.toggle("on", k === id); }
for (const [id, b] of Object.entries(hots)) {
  b.addEventListener("pointerenter", () => setTip(id)); b.addEventListener("pointerleave", () => setTip(null));
  b.addEventListener("focus", () => setTip(id)); b.addEventListener("blur", () => setTip(null));
  b.addEventListener("click", () => setTip(tipOn === id ? null : id));
}

function story() {
  const r = xp.getBoundingClientRect(), span = r.height - innerHeight;
  p = clamp(-r.top / span, 0, 1) * .68; // the story ends after chapter two
  xp.style.setProperty("--p", p.toFixed(4));
  const h = ramp(p, .04, .13);
  hero.style.opacity = 1 - h; hero.style.translate = `0 ${-h * 40}px`; hero.style.visibility = h >= 1 ? "hidden" : "";
  for (const [el, a, b] of chaps) {
    const o = Math.min(ramp(p, a, a + .05), 1 - ramp(p, b - .05, b));
    el.style.opacity = o; el.style.visibility = o > 0 ? "visible" : "hidden"; el.style.translate = `0 ${(1 - o) * (p < a + .05 ? 24 : -24)}px`;
  }
  const full = p > .16 && p < .3;
  drag.style.opacity = !dragged && full ? 1 : 0;
  const rv = full; revealUi.style.opacity = rv ? 1 : 0; revealUi.style.visibility = rv ? "" : "hidden";
  cue.style.opacity = p < .03 ? 1 : 0;
  note.style.opacity = p > .31 && p < .63 ? 1 : 0;
  const out = ramp(p, .63, .68), cv = $("canvas", stage);
  if (cv) { cv.style.filter = out > 0 ? `blur(${out * 14}px) brightness(${1 - out * .5})` : ""; }
  scene && scene.setProgress(p);
}
addEventListener("scroll", () => requestAnimationFrame(story), { passive: true });
addEventListener("resize", story);

import("./suit3d.js?v=3").then(m => {
  step();
  try {
    scene = m.start(stage, { reduced, onReady: step, onFrame: placeTips, onDrag: () => { dragged = true; drag.style.opacity = 0; }, onReveal: showReveal });
    scene.ready.then(() => showReveal(scene.revealed));
  } catch (e) { flat(); }
  story();
}).catch(flat);
/* Suit reveal: the button does what hovering (or tapping) the suit does, for keyboards and screen readers. */
const revealUi = $("#reveal-ui"), revealBtn = $("#reveal"), revealHint = $("#reveal-hint");
function showReveal(on) {
  revealBtn.setAttribute("aria-pressed", on);
  $(".rv-t", revealBtn).textContent = on ? "Put the suit back on" : "See who's inside";
  const stand = scene && scene.models !== "glb";
  revealHint.innerHTML = on ? (stand ? "Stand-in person. Final 3D models to be added." : "")
    : '<span class="rv-mouse">or hover the suit</span><span class="rv-touch">or tap the suit</span>';
}
revealBtn.addEventListener("click", () => scene && scene.toggle());
function flat() { xp.classList.add("flat"); scene = null; step(); step(); story(); }

/* Keyboard turning for the suit when the stage has focus via a hotspot. */
addEventListener("keydown", e => { if (!scene || !stage.contains(document.activeElement)) return; if (e.key === "ArrowLeft") scene.turn(-.25); if (e.key === "ArrowRight") scene.turn(.25); });

/* ---------- Products ---------- */
const list = $("#pr-list"), img = $("#pr-img"), sel = $("#enq-p");
let cur = 0, swapT;
P.forEach(([n]) => sel.add(new Option(n)));
$("#ft-products").innerHTML = P.map(([n, , , , u]) => `<li><a href="${SITE}${u}.php" target="_blank" rel="noopener">${n}</a></li>`).join("");
function show(i) {
  if (i === cur && img.dataset.k === P[i][1]) return;
  cur = i; const [n, k, alt, d, u] = P[i];
  $$("button", list).forEach(b => b.setAttribute("aria-pressed", +b.dataset.i === i));
  $("#pr-n").textContent = `${String(i + 1).padStart(2, "0")} / 15`; $("#pr-t").textContent = n; $("#pr-d").textContent = d;
  $("#pr-q").dataset.product = n; $("#pr-v").href = `${SITE}${u}.php`;
  img.classList.add("swap"); clearTimeout(swapT);
  const pre = new Image(); pre.src = `img/${k}.webp`;
  swapT = setTimeout(() => { const go = () => { img.src = pre.src; img.alt = alt; img.dataset.k = k; requestAnimationFrame(() => img.classList.remove("swap")); }; pre.complete ? go() : (pre.onload = go, pre.onerror = go); }, reduced ? 0 : 180);
}
img.dataset.k = "proximity";
list.addEventListener("click", e => { const b = e.target.closest("button"); if (b) show(+b.dataset.i); });
list.addEventListener("pointerover", e => { const b = e.target.closest("button"); if (b && e.pointerType === "mouse" && matchMedia("(min-width: 1181px)").matches) show(+b.dataset.i); });
list.addEventListener("focusin", e => { const b = e.target.closest("button"); if (b) show(+b.dataset.i); });
$$(".pr-tabs button").forEach(t => t.addEventListener("click", () => {
  $$(".pr-tabs button").forEach(x => x.setAttribute("aria-selected", x === t));
  const g = t.dataset.g; let first = -1;
  $$("li", list).forEach(li => { const on = g === "all" || li.dataset.g === g; li.hidden = !on; if (on && first < 0) first = +$("button", li).dataset.i; });
  show(first);
}));
$$(".pr-tabs button").forEach((t, i, a) => t.addEventListener("keydown", e => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { const n = a[(i + d + a.length) % a.length]; n.focus(); n.click(); } }));

/* Any "Enquire" link carries its product into the form. */
document.addEventListener("click", e => { const a = e.target.closest("[data-product]"); if (a) sel.value = a.dataset.product; });

/* ---------- Applications ---------- */
const ap = $("#ap");
const by = d => { const w = $("li", ap).getBoundingClientRect().width + 20; ap.scrollBy({ left: d * w, behavior: reduced ? "auto" : "smooth" }); };
$("#ap-prev").addEventListener("click", () => by(-1)); $("#ap-next").addEventListener("click", () => by(1));
ap.addEventListener("keydown", e => { if (e.key === "ArrowRight") { e.preventDefault(); by(1); } if (e.key === "ArrowLeft") { e.preventDefault(); by(-1); } });

/* ---------- Gallery ---------- */
const lb = $("#lb"), lbImg = $("#lb-img"); let opener = null;
$("#ga").addEventListener("click", e => { const g = e.target.closest(".g"); if (!g) return; opener = g; const i = $("img", g); lbImg.src = g.dataset.full; lbImg.alt = i.alt; lb.showModal(); });
$("#lb-x").addEventListener("click", () => lb.close());
lb.addEventListener("click", e => { if (e.target === lb) lb.close(); });
lb.addEventListener("close", () => opener && opener.focus());

/* ---------- Enquiry: writes an email, sends nothing itself ---------- */
const form = $("#enquiry"), err = $("#enq-err");
form.addEventListener("submit", e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(form)), miss = [];
  for (const k of ["name", "reach"]) { const bad = !String(f[k] || "").trim(); form.elements[k].setAttribute("aria-invalid", bad); if (bad) miss.push(k); }
  if (miss.length) { err.textContent = miss.includes("name") ? "Please add your name." : "Please add a phone number or email so we can reply."; form.elements[miss[0]].focus(); return; }
  err.textContent = "";
  const lines = [`Name: ${f.name.trim()}`];
  if (f.company.trim()) lines.push(`Company: ${f.company.trim()}`);
  lines.push(`Phone or email: ${f.reach.trim()}`, `Product: ${f.product}`);
  if (f.msg.trim()) lines.push("", f.msg.trim());
  const body = lines.join("\n");
  const a = document.createElement("a");
  a.href = `mailto:sales@balajiindustries.in?subject=${encodeURIComponent("Enquiry: " + f.product)}&body=${encodeURIComponent(body)}`;
  a.hidden = true; form.append(a); a.click(); a.remove();
});
form.addEventListener("input", e => e.target.removeAttribute("aria-invalid"));

/* ---------- Nav state and reveals ---------- */
function navState() { nav.classList.toggle("solid", scrollY > 30); }
addEventListener("scroll", navState, { passive: true }); navState();
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px" });
$$(".reveal, .reveal-img").forEach(el => io.observe(el));
story();
addEventListener("pagehide", e => { if (!e.persisted && scene) scene.dispose(); });
