/* Builds index.html for the Daymark concept site.
   Run from anywhere: node redesigns/daymark/src/build.mjs */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import C from "./content.js"; import { plan, money } from "../month.js";
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), V = 1;
const BASE = "https://vickeyyadav7575-lgtm.github.io/vikas-portfolio-2026/redesigns/daymark/";
const DESC = "Daymark is a US banking concept for people and small businesses. See your whole month before it happens, try working calculators, and read costs in plain English.";

const I = { card: "M3 7h18v11H3zM3 11h18M6.5 15h4", jar: "M8 3h8M7 6h10v2l1.5 2.5V19a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-8.5L7 8zM5.5 14h13", lock: "M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3M12 15v2", cards: "M3 9h14v10H3zM3 12.5h14M7 9V5h14v10h-4", loan: "M12 3v18M16.5 7.5C16 6 14.3 5 12 5 9.500 5 7.500 6.200 7.500 8.500c0 4.800 9 2.200 9 7 0 2.300-2 3.500-4.500 3.500-2.600 0-4.400-1.100-4.800-3", biz: "M4 9l1.500-5h13L20 9M4 9v11h16V9M4 9c0 1.600 1.300 2.500 2.700 2.500S9.300 10.600 9.300 9c0 1.600 1.300 2.500 2.700 2.500s2.700-.9 2.700-2.500c0 1.600 1.300 2.500 2.600 2.500S20 10.600 20 9M9.500 20v-5h5v5", home: "M3 11.500 12 4l9 7.500M5.500 9.700V20h13V9.700M10 20v-6h4v6", phone: "M7 2.500h10v19H7zM10.500 18.500h3", help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.500 9.500A2.500 2.500 0 1 1 12 12.200V14M12 17v.2", search: "M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500 21 21", percent: "M19 5 5 19M7.500 10a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM16.500 19a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z", steps: "M3 20h4.500v-5H12v-5h4.500V5H21", month: "M4 5.500h16V20H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2", down: "M4 5v15h16M8 8l4 4 2.500-2L20 16M20 12v4h-4", shield: "M12 3 4.500 6v5.500c0 4.500 3 8 7.500 9.500 4.500-1.500 7.500-5 7.500-9.500V6zM8.500 12l2.500 2.500L15.500 10", car: "M3 16v-4l2.500-1L7.500 7h9l2 4 2.500 1v4h-2.500M9 16h6M3 16h1.500M6.500 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", x: "M6 6l12 12M18 6 6 18", calc: "M5 3h14v18H5zM8 7h8M8 12h.1M12 12h.1M16 12h.1M8 16h.1M12 16h.1M16 16h.1" };
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
const ph = (id, w, h) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&h=${h}&q=72`;
const photo = (id, w, h, alt, pos = "50% 50%", sizes = "100vw") => `<img src="${ph(id, w, h)}" srcset="${ph(id, w >> 1, h >> 1)} ${w >> 1}w, ${ph(id, w, h)} ${w}w" sizes="${sizes}" width="${w}" height="${h}" alt="${alt}" loading="lazy" decoding="async" style="object-position:${pos}">`;
const btn = (href, t, k = "p", x = "") => `<a class="btn btn-${k}" href="${href}"${x}>${t}</a>`;
const logo = `<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="17" width="12" height="12" rx="3"/><rect x="17" y="17" width="12" height="12" rx="3"/><rect class="up" x="17" y="3" width="12" height="12" rx="3"/></svg>`;
const sw = (id, t, sub = "", on = false) => `<label class="sw"><input type="checkbox" role="switch" id="${id}"${on ? " checked" : ""}><i aria-hidden="true"></i><span>${t}${sub ? `<small>${sub}</small>` : ""}</span></label>`;
const chips = (name, list) => `<div class="chips" role="group" aria-label="${name}">${list.map(([k, t], i) => `<button type="button" data-k="${k}" aria-pressed="${!i}">${t}</button>`).join("")}</div>`;

const menus = [
  ["Personal", "personal", [...C.products.map(p => [p.icon, p.name, p.line, "#personal", p.id])], ["#open", "Open an account"]],
  ["Business", "business", C.stages.map((s, i) => [["biz", "steps", "loan"][i], s.name, s.line, "#business", s.id]), ["#open", "What a business needs"]],
  ["Borrowing", "borrowing", [["loan", "Personal loans", "One cost, or combining debts.", "#borrowing", "once"], ["car", "Auto loans", "A new or used car.", "#borrowing", "car"], ["home", "Home loans", "Buying or refinancing.", "#borrowing", "home"], ["calc", "Loan calculator", "Monthly payment and total cost.", "#tools", "loan"]], ["#borrowing", "Compare all six"]]
];
const links = [["Digital banking", "#digital"], ["Tools", "#tools"], ["Learn", "#learn"], ["Help", "#help"]];
const quick = [["card", "Checking", "Everyday money", "#personal", "checking"], ["jar", "Savings", "Earn interest on it", "#personal", "savings"], ["cards", "Credit cards", "Compare two offers", "#tools", "cards"], ["loan", "Personal loans", "Borrow for one thing", "#borrowing", "once"], ["home", "Home loans", "Work out a payment", "#tools", "mortgage"], ["biz", "Business", "From first sale to payroll", "#business", "small"], ["phone", "Online banking", "Try the demo", "#digital", "overview"], ["help", "Support", "Find an answer", "#help", ""]];

const P0 = plan(), bars = P0.days.map(d => `<li data-n="${d.n}" style="--h:${(Math.max(0, d.bal) / 40).toFixed(1)}%"><i></i><span>${d.n}</span></li>`).join("");
const num = (id, label, v, min, max, step, pre = "", post = "") => `<div class="num"><label for="${id}">${label}</label><div class="inp">${pre ? `<b aria-hidden="true">${pre}</b>` : ""}<input id="${id}" type="text" inputmode="decimal" autocomplete="off" value="${v.toLocaleString("en-US")}" data-min="${min}" data-max="${max}" data-v="${v}">${post ? `<b aria-hidden="true">${post}</b>` : ""}</div><input type="range" min="${min}" max="${max}" step="${step}" value="${v}" aria-label="${label}" data-for="${id}"></div>`;
const out = (id, label, big) => `<div class="${big ? "big" : ""}"><dt>${label}</dt><dd id="${id}"></dd></div>`;
const tool = (id, name, inputs, outs, note) => `<div class="tool" id="t-${id}" role="tabpanel" aria-labelledby="tt-${id}"${id === "savings" ? "" : " hidden"}><div class="tool-in">${inputs}</div><div class="tool-out" aria-live="polite"><dl>${outs}</dl><figure data-chart="${id}"></figure><p class="note">${note}</p></div></div>`;
const tools = [["savings", "Savings"], ["loan", "Loan"], ["mortgage", "Mortgage"], ["cards", "Compare two cards"]];
const offer = (k, name, r, f, a) => `<fieldset><legend>${name}</legend>${num("c" + k + "r", "Rewards rate", r, 0, 6, .1, "", "%")}${num("c" + k + "f", "Annual fee", f, 0, 700, 5, "$")}${num("c" + k + "a", "Purchase APR", a, 0, 36, .1, "", "%")}</fieldset>`;

const demoTabs = [["overview", "Account overview", "Balances, what just happened and what is due next."], ["pay", "Payments and transfers", "Move money and see both balances before you confirm."], ["cardctl", "Card controls", "Lock a card, block online use or set a limit."], ["insights", "Financial insights", "Where the month went, compared with the last one."]];
const row = (t, s, a, inc) => `<li><span>${t}<small>${s}</small></span><b${inc ? ' class="in"' : ""}>${a}</b></li>`;
const views = {
  overview: `<div class="cols"><div><h4>Accounts</h4><ul class="rows big">${row("Checking", "Available", '<span data-bal="chk"></span>')}${row("Savings", "Rainy day", '<span data-bal="sav"></span>')}</ul><h4>Due next</h4><ul class="rows">${row("Gym", "Friday, June 26", "−$30.00")}${row("Birthday gift", "Saturday, June 27", "−$50.00")}</ul></div><div><h4>Recent</h4><ul class="rows">${row("Groceries", "Today", "−$88.00")}${row("Student loan", "Monday", "−$210.00")}${row("Car insurance", "Saturday", "−$118.00")}${row("Internet", "Thursday", "−$55.00")}${row("Paycheck", "June 15", "+$1,980.00", 1)}</ul></div></div>`,
  pay: `<form class="xfer" id="xfer"><h4>Move money</h4><div class="route"><div><small>From</small><b data-from>Checking</b><span data-after="from"></span></div><button type="button" class="swap" id="swap" aria-label="Swap direction"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/></svg></button><div><small>To</small><b data-to>Savings</b><span data-after="to"></span></div></div><label for="amt">Amount <output id="amtv" for="amt"></output></label><input type="range" id="amt" min="10" max="600" step="10" value="200"><button class="btn btn-p" type="submit" id="send"></button></form>`,
  cardctl: `<div class="cols"><div class="plastic-w"><div class="plastic" id="plastic">${logo}<span>Daymark</span><i></i><b>Debit &nbsp;•••• 0426</b><em>Locked</em></div></div><div><h4>Debit card</h4>${sw("lockc", "Lock this card", "Stops new purchases")}${sw("online", "Online purchases", "", true)}${sw("abroad", "Use outside the US")}<label for="lim">Daily limit <output id="limv" for="lim"></output></label><input type="range" id="lim" min="50" max="2000" step="50" value="500"></div></div>`,
  insights: `<h4>June so far, compared with May</h4><ul class="spend">${[["Home", 1505, 1505], ["Groceries", 359, 412], ["Loans and insurance", 328, 328], ["Phone and power", 117, 131], ["Getting around", 60, 60], ["Going out", 38, 96]].map(([n, a, b]) => `<li style="--a:${a / 15.05}%;--b:${b / 15.05}%"><span>${n}</span><i></i><b>${money(a)}</b><small>${a === b ? "Same as May" : money(b - a) + " less"}</small></li>`).join("")}</ul>`
};

const index = [
  ...C.products.map(p => [p.name, "Personal banking", "#personal", p.id]), ...C.loans.map(l => [l.name, "Borrowing", "#borrowing", l.tags.split(" ")[0]]), ...C.stages.map(s => [s.name, "Business banking", "#business", s.id]),
  ...tools.map(([k, n]) => [k === "cards" ? "Compare two credit cards" : n + " calculator", "Tools", "#tools", k]), ...demoTabs.map(([k, n]) => [n, "Digital banking demo", "#digital", k]), ["Report a payment you do not recognize", "Security", "#security", ""], ["What you need to open an account", "Opening an account", "#open", ""],
  ...C.topics.map(t => [t.name, "Learn", "#learn", t.id]), ...C.faq.map(([, q], i) => [q, "Help", "#help", "q" + i])
];

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Daymark: see your whole month coming | Banking concept</title>
<meta name="description" content="${DESC}">
<meta name="robots" content="noindex, nofollow">
<meta property="og:type" content="website">
<meta property="og:title" content="Daymark, a banking concept by Vikas Yadav">
<meta property="og:description" content="${DESC}">
<meta property="og:url" content="${BASE}">
<meta property="og:image" content="${BASE}preview.jpg?v=${V}">
<meta property="og:image:width" content="1440">
<meta property="og:image:height" content="756">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#081426">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect x='3' y='17' width='12' height='12' rx='3' fill='%23102744'/%3E%3Crect x='17' y='17' width='12' height='12' rx='3' fill='%23102744'/%3E%3Crect x='17' y='3' width='12' height='12' rx='3' fill='%23397EFF'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="modulepreload" href="https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Funnel+Display:wght@400..700&family=Inter:wght@400..650&display=swap" rel="stylesheet">
<link rel="stylesheet" href="./style.css?v=${V}">
<script>document.documentElement.classList.add("js")</script>
</head>
<body id="top">
<a class="skip" href="#main">Skip to content</a>
<aside class="concept" aria-label="About this site"><p>Concept site by Vikas Yadav. Daymark is not a real bank.</p><a href="../../contact.html">Contact Vikas</a></aside>
<header class="nav" id="nav"><div class="nav-in">
<a class="logo" href="#top" aria-label="Daymark, top of page">${logo}Daymark</a>
<nav id="menu" aria-label="Main">
${menus.map(([t, id, items, go]) => `<div class="mi"><button type="button" aria-expanded="false" aria-controls="m-${id}">${t}<svg viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4"/></svg></button><div class="mega" id="m-${id}"><div class="mega-in"><ul>${items.map(([i, n, l, h, k]) => `<li><a href="${h}" data-pick="${k}">${ic(i)}<span>${n}<small>${l}</small></span></a></li>`).join("")}</ul>${btn(go[0], go[1], "o")}</div></div></div>`).join("\n")}
${links.map(([t, h]) => `<a class="ml" href="${h}">${t}</a>`).join("\n")}
</nav>
<div class="nav-r"><button type="button" class="icb" data-open="dsearch" aria-label="Search this site">${ic("search")}</button><button type="button" class="login" data-open="dlogin">Log in</button>${btn("#open", "Open an account", "p btn-sm")}<button type="button" class="burger" id="burger" aria-expanded="false" aria-controls="menu" aria-label="Menu"><i></i><i></i></button></div>
</div></header>

<main id="main">
<section class="hero" id="hero"><div class="wrap">
<div class="hero-t"><h1>See your whole month coming.</h1><p>Daymark is a US bank for people and small businesses. It shows the days ahead, so you can fix a tight week before it starts.</p><div class="acts">${btn("#personal", "Explore accounts")}${btn("#open", "Open an account", "o")}</div></div>
<div class="stage" id="stage"><div class="cv" id="cv" role="slider" tabindex="0" aria-label="Day of the month" aria-valuemin="1" aria-valuemax="30" aria-valuenow="12"></div><ol class="bars" aria-hidden="true">${bars}</ol><div class="tip" id="tip" aria-hidden="true"><div><b></b><span></span><ul></ul></div></div></div>
<div class="what"><p class="low" aria-live="polite"><span id="lowt">Lowest day</span><b id="lowv">${money(P0.low.bal)}</b><span id="lowd">${P0.low.week}, June ${P0.low.n}</span></p><fieldset><legend>Try a change</legend>${sw("w-repair", "A $420 car repair")}${sw("w-rent", "Pay rent on the 16th")}${sw("w-save", "Save $150 each payday")}</fieldset></div>
<p class="fine">Sample month. Taller tiles mean a higher balance. <span class="if3d">Choose a day to read it, or drag to turn the calendar.</span></p>
</div></section>

<section class="quick" aria-label="Quick links"><div class="wrap"><ul>${quick.map(([i, n, l, h, k]) => `<li><a href="${h}"${k ? ` data-pick="${k}"` : ""}>${ic(i)}<b>${n}</b><span>${l}</span></a></li>`).join("")}</ul></div></section>

<section class="sec" id="personal"><div class="wrap"><div class="head"><h2>Accounts with the costs in view.</h2><p>Choose an account to see how it works and which numbers to check before you sign.</p></div>
<div class="sheet-w" data-tabs="personal"><div class="tabs-v" role="tablist" aria-label="Personal accounts" aria-orientation="vertical">${C.products.map((p, i) => `<button type="button" role="tab" id="pt-${p.id}" data-k="${p.id}" aria-controls="p-${p.id}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ""}>${ic(p.icon)}<span>${p.name}<small>${p.line}</small></span></button>`).join("")}</div>
<div class="sheets">${C.products.map((p, i) => `<article class="sheet" id="p-${p.id}" role="tabpanel" aria-labelledby="pt-${p.id}"${i ? " hidden" : ""}><div><h3>${p.name}</h3><p>${p.line}</p><ul class="ticks">${p.how.map(h => `<li>${h}</li>`).join("")}</ul><a class="lnk" href="${p.go[0]}"${p.go[2] ? ` data-pick="${p.go[2]}"` : ""}>${p.go[1]}</a></div><div class="terms"><h4>Costs and rates</h4><dl>${p.costs.map(([k]) => `<div><dt>${k}</dt><dd><span class="blank">Set by the bank</span></dd></div>`).join("")}</dl><p><b>Good to know.</b> ${p.know}</p></div></article>`).join("")}</div></div>
<p class="fine">Daymark is a concept, so it has no rates or fees. A real bank’s approved numbers would fill these blanks, on this page, before anyone applies.</p></div></section>

<section class="sec dark" id="digital"><div class="wrap"><div class="head head-2"><h2>Your bank. Wherever life takes you.</h2><p>Try it. Change something on the big screen and the phone hears about it.</p></div>
<div class="tabs-h" role="tablist" aria-label="Digital banking demo" data-tabs="digital">${demoTabs.map(([k, n], i) => `<button type="button" role="tab" id="dt-${k}" data-k="${k}" aria-controls="d-${k}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ""}>${n}</button>`).join("")}</div>
<div class="demo" id="demo"><div class="win"><div class="win-b"><span>${logo}Daymark</span><small>Demonstration data</small></div>${demoTabs.map(([k, n, l], i) => `<div class="view" id="d-${k}" role="tabpanel" aria-labelledby="dt-${k}"${i ? " hidden" : ""}><p class="view-l">${l}</p>${views[k]}</div>`).join("")}</div>
<div class="phone" id="phone"><div class="scr"><p class="clock">9:41<small>Wednesday, June 24</small></p><ul id="notes" aria-live="polite"><li><b>Groceries</b>$88.00 from checking</li></ul><p class="ph-b"><small>Checking</small><b data-bal="chk"></b></p></div></div></div></div></section>

<section class="sec" id="business"><div class="wrap"><div class="head head-2"><h2>Business banking for the stage you are at.</h2><p>The first sale, the first payroll and the second warehouse need different things.</p></div>
<div class="stagesb" data-tabs="business">${C.stages.map((s, i) => `<article class="st${i === 1 ? " on" : ""}" id="b-${s.id}">${photo(s.photo, 1200, 1000, s.alt, s.pos, "(max-width: 900px) 100vw, 60vw")}<button type="button" data-k="${s.id}" aria-expanded="${i === 1}" aria-controls="bb-${s.id}"><h3>${s.name}</h3></button><div class="st-b" id="bb-${s.id}"><div><p class="st-l">${s.line}</p><p>${s.text}</p><ul>${s.list.map(x => `<li>${x}</li>`).join("")}</ul></div></div></article>`).join("")}</div></div></section>

<section class="sec tint" id="tools"><div class="wrap"><div class="head"><h2>Do the math before you decide.</h2><p>Type your own numbers or drag the sliders. The starting figures are examples, not offers.</p></div>
<div class="tools"><div class="tabs-h" role="tablist" aria-label="Calculators" data-tabs="tools">${tools.map(([k, n], i) => `<button type="button" role="tab" id="tt-${k}" data-k="${k}" aria-controls="t-${k}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ""}>${n}</button>`).join("")}</div>
${tool("savings", "", num("s1", "First deposit", 1000, 0, 50000, 100, "$") + num("s2", "Added each month", 150, 0, 3000, 10, "$") + num("s3", "Interest rate", 4, 0, 10, .05, "", "%") + num("s4", "Years", 10, 1, 40, 1), out("so1", "Estimated balance", 1) + out("so2", "You put in") + out("so3", "Interest earned"), "Assumes the rate never changes, interest is added monthly, and each monthly amount goes in at the end of the month. Taxes and fees are not included.")}
${tool("loan", "", num("l1", "Loan amount", 18000, 500, 100000, 500, "$") + num("l2", "Interest rate", 8, 0, 36, .1, "", "%") + num("l3", "Years to repay", 5, 1, 12, 1), out("lo1", "Estimated monthly payment", 1) + out("lo2", "Total repaid") + out("lo3", "Total interest"), "Assumes a fixed rate and equal monthly payments. Fees are not included, so compare real offers by APR.")}
${tool("mortgage", "", num("m1", "Home price", 380000, 50000, 2000000, 5000, "$") + num("m2", "Down payment", 60000, 0, 1000000, 1000, "$") + num("m3", "Interest rate", 6.5, 0, 15, .05, "", "%") + num("m4", "Years", 30, 5, 40, 1), out("mo1", "Principal and interest each month", 1) + out("mo2", "Amount borrowed") + out("mo3", "Total interest") + out("mo4", "Total loan cost"), "Assumes a fixed rate. Property tax, homeowners insurance, mortgage insurance and closing costs are not included, so a real monthly payment will be higher.")}
${tool("cards", "", `<div class="two">${offer("a", "Card A", 2, 95, 24)}${offer("b", "Card B", 1, 0, 18)}</div>` + num("cs", "You spend each month", 1200, 0, 10000, 50, "$") + num("cb", "Balance you usually carry", 0, 0, 20000, 100, "$"), out("co1", "Better over one year", 1) + out("co2", "Card A, one year") + out("co3", "Card B, one year"), "Copy the numbers from two real offers. One year of rewards, less the annual fee, less simple interest on the balance you carry. Introductory offers and other benefits are not counted.")}
</div></div></section>

<section class="sec" id="borrowing"><div class="wrap"><div class="head"><h2>Six ways to borrow, side by side.</h2><p>Pick what you need the money for. Rates, limits and who qualifies would come from the bank.</p></div>
${chips("What do you need it for?", C.needs)}
<div class="cmp" role="table" aria-label="Loan types compared"><div class="cmp-h" role="row">${["Loan", "Good for", "Backed by", "How you repay", "Watch for"].map(h => `<span role="columnheader">${h}</span>`).join("")}</div>${C.loans.map(l => `<div class="cmp-r" role="row" data-tags="${l.tags}"><h3 role="rowheader">${l.name}</h3>${[["Good for", l.use], ["Backed by", l.back], ["How you repay", l.pay], ["Watch for", l.watch]].map(([k, v]) => `<p role="cell"><small>${k}</small>${v}</p>`).join("")}</div>`).join("")}</div>
<a class="lnk" href="#tools" data-pick="loan">Work out a monthly payment</a></div></section>

<section class="sec dark sec-s" id="security"><div class="wrap split"><div><h2>When something looks wrong, you decide.</h2><p class="lead">Here is what happens when a payment does not look like you. Answer the alert to see each step.</p>
<ol class="trail" id="trail"><li class="on"><b>You get an alert</b><span>The payment is held while you answer.</span></li><li><b>You answer</b><span>In the app, with your face, fingerprint or a code.</span></li><li><b>The card is locked</b><span>Nothing new can be charged to it.</span></li><li><b>A new card is on its way</b><span>You keep the same account.</span></li></ol></div>
<div class="alert-w"><div class="alert" id="alert"><p class="al-k">${ic("shield")}Daymark alert<small>Demo</small></p><div aria-live="polite"><h3 id="alh" tabindex="-1">Did you just make this payment?</h3><p class="al-a">$486.20</p><p id="alp">An online electronics store, 2:14 a.m. You have not shopped there before.</p></div><div class="acts" id="alacts"><button type="button" class="btn btn-p" data-a="no">No, it was not me</button><button type="button" class="btn btn-g" data-a="yes">Yes, it was me</button></div></div></div></div>
<div class="wrap"><ul class="prot"><li><h3>Two ways to prove it is you</h3><p>A password alone does not open the account on a new device.</p></li><li><h3>Alerts you choose</h3><p>By amount, by type of purchase, or for everything.</p></li><li><h3>Private by default</h3><p>You see who has access to your data and can switch it off.</p></li><li><h3>No promise of perfect</h3><p>No bank can stop all fraud. What matters is how fast you find out and what happens next.</p></li></ul>
<p class="fine">You will not see an FDIC or NCUA sign here, because Daymark is not a bank. To check a real one, use the <a href="https://banks.data.fdic.gov/bankfind-suite/bankfind" target="_blank" rel="noopener">FDIC’s BankFind<span class="sr"> (opens in a new tab)</span></a>.</p></div></section>

<section class="sec" id="learn"><div class="wrap"><div class="learn"><div class="learn-h"><h2>Financial knowledge for every stage of life.</h2><p class="lead">Six questions people ask most, answered in under a minute each.</p>${photo("1556910103-1c02745aae4d", 900, 760, "Two people talking and laughing while they cook at home", "60% 50%", "(max-width: 900px) 100vw, 40vw")}</div>
<ul class="topics">${C.topics.map(t => `<li><button type="button" data-topic="${t.id}">${ic(t.icon)}<span><b>${t.name}</b>${t.short}</span></button></li>`).join("")}</ul></div></div></section>

<section class="sec tint" id="help"><div class="wrap split help"><div><h2>How can we help?</h2><div class="lost"><h3>Lost your card?</h3><ol><li>Lock it in your bank’s app.</li><li>Call the number on your statement or the bank’s website.</li><li>Check recent payments and report any that are not yours.</li></ol><p>Daymark has no phone line. For a real card, contact the bank that issued it.</p></div></div>
<div><label class="find" for="fq">${ic("search")}<span class="sr">Search the questions</span><input id="fq" type="search" placeholder="Search the questions" autocomplete="off"></label>${chips("Filter questions", C.cats)}
<div class="faq">${C.faq.map(([c, q, a], i) => `<div class="qa" data-c="${c}" id="q${i}"><h3><button type="button" aria-expanded="false" aria-controls="qa${i}">${q}<i aria-hidden="true"></i></button></h3><div class="qa-a" id="qa${i}"><div><p>${a}</p></div></div></div>`).join("")}</div><p class="none" id="none" role="status" hidden>No question matches that. Try a shorter word, such as “fee” or “card”.</p></div></div></section>

<section class="sec final" id="open"><div class="wrap split"><div><h2>Your next financial chapter starts here.</h2><p class="lead">Opening an account is quicker when everything is on the table. Choose who it is for and tick things off.</p><div class="row-t" aria-hidden="true">${[30, 46, 38, 64, 58, 82, 100].map((h, i) => `<i style="--h:${h}%;--i:${i}"></i>`).join("")}</div></div>
<div class="ready"><div class="seg" role="group" aria-label="Who is the account for?">${Object.entries(C.checklists).map(([k, [n]], i) => `<button type="button" data-k="${k}" aria-pressed="${!i}">${n}</button>`).join("")}</div>
${Object.entries(C.checklists).map(([k, [n, l]], i) => `<ul class="checks" data-list="${k}"${i ? " hidden" : ""}>${l.map(x => `<li><label><input type="checkbox"><i aria-hidden="true"></i><span>${x}</span></label></li>`).join("")}</ul>`).join("")}
<p class="prog" id="prog" role="status"></p><div class="acts">${btn("#personal", "Explore our accounts")}${btn("../../contact.html", "Talk to the designer", "o")}</div><p class="fine">This is a concept, so there is no application to fill in. Nothing you tick is saved or sent.</p></div></div></section>
</main>

<footer class="foot"><div class="wrap"><div class="foot-g"><div><a class="logo" href="#top">${logo}Daymark</a><p>A banking concept designed and built by Vikas Yadav.</p></div>
${[["Personal", C.products.map(p => [p.name, "#personal", p.id])], ["Borrowing", [["Personal loans", "#borrowing", "once"], ["Auto loans", "#borrowing", "car"], ["Home loans", "#borrowing", "home"], ["Calculators", "#tools", "loan"]]], ["Business", C.stages.map(s => [s.name, "#business", s.id])], ["Support", [["Help", "#help"], ["Security", "#security"], ["Learn", "#learn"], ["Digital banking", "#digital"]]]].map(([t, l]) => `<nav aria-label="${t}"><h3>${t}</h3><ul>${l.map(([n, h, k]) => `<li><a href="${h}"${k ? ` data-pick="${k}"` : ""}>${n}</a></li>`).join("")}</ul></nav>`).join("")}</div>
<div class="legal"><p>Daymark is a fictional company. It is not a bank, credit union or lender, and it does not offer accounts, loans, insurance or advice. Balances and payments on this page are made up, and calculator results are estimates.</p><p><b>Privacy.</b> This page has no tracking and stores nothing you enter. Photos load from Unsplash, the typefaces from Google Fonts and the 3D library from jsDelivr, so those services receive your IP address.</p><p><b>Accessibility.</b> The page works with a keyboard and respects reduced motion. If something gets in your way, <a href="../../contact.html">tell the designer</a>.</p></div></div></footer>

<dialog id="dsearch" aria-label="Search"><form method="dialog"><label class="find" for="sq">${ic("search")}<span class="sr">Search this site</span><input id="sq" type="search" placeholder="Search accounts, tools and answers" autocomplete="off"></label><button class="icb" aria-label="Close search">${ic("x")}</button></form><ul id="sres"></ul><p id="snone" role="status"></p></dialog>
<dialog id="dlogin" aria-labelledby="dlh"><h2 id="dlh">There is no login here.</h2><p>On a real bank’s site, this button would take you to a separate, secure online banking site. Daymark is a concept, so it has no accounts and never asks for a password.</p><p>Before you log in to your own bank, check the address bar shows the bank’s exact web address.</p><form method="dialog" class="acts"><button class="btn btn-p">Close</button><a class="btn btn-o" href="#digital" data-pick="overview">Try the demo instead</a></form></dialog>
<dialog id="dtopic" aria-labelledby="dth"><form method="dialog"><button class="icb" aria-label="Close">${ic("x")}</button></form><h2 id="dth"></h2><div id="dtb"></div><p><a class="lnk" id="dts" target="_blank" rel="noopener"></a></p></dialog>
<script type="application/json" id="data">${JSON.stringify({ topics: C.topics, index }).replace(/</g, "\\u003c")}</script>
<script type="module" src="./app.js?v=${V}"></script>
</body>
</html>
`;
fs.writeFileSync(path.join(OUT, "index.html"), html); console.log("built", html.length);
