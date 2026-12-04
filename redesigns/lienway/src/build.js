/* Builds the static pages for the Lienway concept site.
   Run from anywhere: node redesigns/lienway/src/build.js */
const fs = require("fs"), path = require("path");
const C = require("./content"), F = require("./fragments");
const { photo, P, stages, solutions, industries, faq } = C;
const OUT = path.resolve(__dirname, ".."), V = 9;
const BASE = "https://vickeyyadav7575-lgtm.github.io/vikas-portfolio-2026/redesigns/lienway/";
const DESC = "Lienway manages vehicle recovery, storage and resale for lenders, and keeps every step in one record.";

const img = (key, w, h, alt, o = {}) => `<img src="${photo(P[key], w, h, o.x || "")}" srcset="${photo(P[key], Math.round(w / 2), h && Math.round(h / 2), o.x || "")} ${Math.round(w / 2)}w, ${photo(P[key], w, h, o.x || "")} ${w}w" sizes="${o.sizes || "(max-width: 900px) 100vw, 50vw"}" width="${w}" height="${h || Math.round(w / 1.5)}" alt="${alt}"${o.eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"${o.pos ? ` style="object-position:${o.pos}"` : ""}>`;
const btn = (href, t, k = "p") => `<a class="btn btn-${k}" href="${href}">${t}</a>`;
const logo = `<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><path d="M7 4v14a9 9 0 0 0 9 9h5" /><path d="M14 4v12a3 3 0 0 0 3 3h4" /><circle cx="26.5" cy="23" r="3.5"/></svg>`;
const nav = [["Process", "#process"], ["Solutions", "#solutions"], ["Technology", "#technology"], ["Industries", "#industries"], ["Coverage", "#coverage"], ["Questions", "#questions"]];
const sol = s => solutions.find(x => x.slug === s);

const faqBlock = (list, id = "f") => `<div class="faq" data-faq>${list.map(([q, a], i) => `<div class="qa"><h3><button type="button" aria-expanded="false" aria-controls="${id}${i}" id="${id}b${i}">${q}<i aria-hidden="true"></i></button></h3><div class="qa-a" id="${id}${i}" role="region" aria-labelledby="${id}b${i}"><div><p>${a}</p></div></div></div>`).join("")}</div>`;

const finalCta = () => `<section class="final" id="contact"><div class="final-img" data-par>${img("duskTruck", 1920, 1080, "", { sizes: "100vw", x: "&exp=-2" })}</div><div class="wrap"><div class="final-t"><h2>Let’s make asset recovery more connected.</h2><p>Discover a smarter way to manage recovery operations, coordinate partners and support your financial workflows.</p></div>
<div class="formbox"><form id="form" novalidate><h3>Talk to our team</h3><p class="demo">This is a working demo. Nothing you type is sent or saved.</p><div class="flds">${field("name", "Name", "text", { req: 1, ac: "name", msg: "Enter your name." })}${field("email", "Work email", "email", { req: 1, ac: "email", msg: "Enter an email address, like name@company.com." })}${field("company", "Company", "text", { req: 1, ac: "organization", msg: "Enter your company name." })}${field("type", "Type of organization", "select", { req: 1, msg: "Choose the closest match.", opts: industries.map(x => [x.id, x.name]) })}${field("states", "States", "text", { wide: 1 })}${field("msg", "How can we help?", "area", { wide: 1 })}</div><button class="btn btn-p" type="submit">Request a consultation</button></form>
<div class="done" id="done" tabindex="-1" hidden><h3>Your request is complete.</h3><p>On a live site it would now go to the Lienway team. Because this is a concept, nothing was sent.</p><dl></dl><div class="acts"><button class="btn btn-i" type="button" id="again">Edit the request</button><a class="btn btn-o" href="../../contact.html">Contact the designer</a></div></div></div></div></section>`;

function page(file, o) {
  const depth = file.split("/").length - 1, R = depth ? "../".repeat(depth) : "./", url = BASE + file.replace(/index\.html$/, "");
    const body = typeof o.body === "function" ? o.body(R) : o.body;
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${o.title} | Lienway concept</title>
<meta name="description" content="${o.desc || DESC}">
<meta name="robots" content="noindex, nofollow">
<meta property="og:type" content="${o.article ? "article" : "website"}">
<meta property="og:title" content="${o.title} | Lienway, a concept site by Vikas Yadav">
<meta property="og:description" content="${o.desc || DESC}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${BASE}preview.jpg?v=${V}">
<meta property="og:image:width" content="1440">
<meta property="og:image:height" content="756">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#07111F">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%2307111F'/%3E%3Cpath d='M9 6v11a8 8 0 0 0 8 8h3' fill='none' stroke='%234A91FF' stroke-width='3'/%3E%3Ccircle cx='24' cy='22' r='3' fill='%2363D7F2'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preconnect" href="https://images.unsplash.com">
<link rel="modulepreload" href="https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400..700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${R}style.css?v=${V}">
<script>document.documentElement.classList.add("js")</script>
</head>
<body id="top">
<a class="skip" href="#main">Skip to content</a>
<aside class="concept" aria-label="About this site"><p>Concept site by Vikas Yadav. Lienway is not a real company.</p><a href="../../contact.html">Contact Vikas</a></aside>
<header class="nav${o.over ? " over" : ""}" id="nav"><div class="nav-in">
<a class="logo" href="#top" aria-label="Lienway, top of page">${logo}Lienway</a>
<nav id="menu" aria-label="Main">
${nav.map(([n, p]) => `<a href="${p}">${n}</a>`).join("\n")}
<a class="btn btn-p menu-cta" href="#contact">Request a consultation</a>
</nav>
<a class="btn btn-p btn-sm nav-cta" href="#contact">Request a consultation</a>
<button class="burger" id="burger" type="button" aria-expanded="false" aria-controls="menu"><span class="sr">Menu</span><i></i><i></i></button>
</div></header>
<main id="main">
${body}
</main>
<footer class="foot"><div class="wrap"><div class="foot-top"><div class="foot-brand"><a class="logo" href="#top" aria-label="Lienway, top of page">${logo}Lienway</a><p>${DESC}</p>${btn("#contact", "Request a consultation", "g")}</div>
<nav aria-label="Footer"><div><h2>Solutions</h2><ul>${[["Collateral recovery","recovery"],["Repossession management","management"],["Skip tracing and location","tracing"],["Remarketing and auctions","remarketing"],["Compliance and vendors","compliance"],["Financial institutions","industries"]].map(([a,c]) => `<li><a href="#${c}">${a}</a></li>`).join("")}</ul></div>
<div><h2>Explore</h2><ul>${nav.map(([n, p]) => `<li><a href="${p}">${n}</a></li>`).join("")}<li><a href="#contact">Contact</a></li></ul></div></nav></div>
<details class="about"><summary>About this concept, privacy and accessibility</summary><div><p>Lienway is a fictional company. File numbers, vendors, vehicles and figures on the page are samples. There are no customer quotes, partner logos or coverage claims, because there are no real ones to show. Nothing here is legal advice. The general rules mentioned come from the <a href="https://consumer.ftc.gov/articles/vehicle-repossession" target="_blank" rel="noopener">Federal Trade Commission</a> and the <a href="https://www.law.cornell.edu/ucc/9/part_6" target="_blank" rel="noopener">Uniform Commercial Code</a>.</p><p>The form runs only in your browser and sends nothing. The page sets no cookies. Photos load from Unsplash the typeface from Google Fonts and the 3D library from jsDelivr, so those services receive your IP address. The page is designed for keyboard, screen reader and reduced motion use, but has not had a formal audit.</p></div></details>
<div class="foot-end"><p>A design concept by <a href="../../">Vikas Yadav</a>. Vehicles and people in the photos have no connection with it.</p></div></div></footer>
<script src="${R}app.js?v=${V}" defer></script>
<script type="module" src="${R}hero3d.js?v=${V}"></script>
</body>
</html>
`;
  const f = path.join(OUT, file);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html.replace(/<h(\d)>\s+/g, "<h$1>"));
}

const tag = by => `<span class="by by-${by}">${by === "us" ? "Done by Lienway" : "Done by a licensed partner, managed by Lienway"}</span>`;
const process = () => `<div class="proc" data-proc>
<div class="proc-stage">${F.scene()}
 <div class="rec" aria-hidden="true"><b>File LW-20418</b><ul>${stages.map(s => `<li>${s.log}</li>`).join("")}</ul></div></div>
<ol class="proc-track">${stages.map((s, i) => `<li><button type="button" aria-pressed="${!i}" aria-controls="proc-panel"><i>${i + 1}</i><span>${s.short}</span></button></li>`).join("")}</ol>
<div class="proc-panel" id="proc-panel" aria-live="polite">${stages.map((s, i) => `<article${i ? " hidden" : ""}><div><h3>${s.name}</h3><p>${s.text}</p></div><dl><div><dt>Who is involved</dt><dd>${s.who}</dd></div><div><dt>Why it matters</dt><dd>${s.value}</dd></div></dl>${tag(s.by)}</article>`).join("")}</div>
<div class="proc-nav"><button type="button" class="btn btn-g btn-sm" data-prev disabled>Previous stage</button><button type="button" class="btn btn-p btn-sm" data-next>Next stage</button></div>
</div>`;


/* ---------- Home ---------- */
const HOME = () => page("index.html", { title: "Vehicle recovery for lenders, in one record", over: true, body: R => `
<section class="hero" id="hero">
<div class="hero-img"><img data-src="${photo(P.hauler, 2000, 0, "&sat=-88&exp=-1&con=8")}" alt=""><noscript><img src="${photo(P.hauler, 2000, 0, "&sat=-88&exp=-1&con=8")}" alt=""></noscript></div>
<div class="stage3d" id="stage3d" role="slider" tabindex="0" aria-label="3D recovery truck carrying a blue car. Use the left and right arrow keys to turn it." aria-valuemin="0" aria-valuemax="360" aria-valuenow="0"></div>
<div class="hero-pin" data-pin aria-hidden="true"><span><b>File LW-20418</b><i>Stage 4 of 8, being loaded</i></span></div>
<div class="wrap hero-t"><h1><span class="ln"><span>Moving asset</span></span> <span class="ln"><span>recovery forward.</span></span></h1>
<p>${DESC}</p>
<div class="acts">${btn("#contact", "Request a consultation")}${btn("#solutions", "Explore solutions", "g")}</div></div>
<div class="ctl"><span><svg viewBox="0 0 28 14" aria-hidden="true"><path d="M6 2L1.5 7 6 12M22 2l4.5 5L22 12M2 7h24"/></svg>Drag to look around</span><button class="btn btn-g btn-sm" type="button" id="loadBtn">Unload the car</button></div>
<a class="cue" href="#process"><span class="sr">Scroll to the process</span><i></i></a>
</section>

<section class="facts" aria-label="Lienway at a glance"><div class="wrap"><p>Recovering a vehicle usually takes several companies. Lienway gives the lender a single place to see all of them.</p><dl>
<div><dd data-count="8">8</dd><dt>stages, from assignment to closed file</dt></div><div><dd data-count="6">6</dd><dt>services that can be used together or alone</dt></div><div><dd data-count="1">1</dd><dt>record for each vehicle</dt></div></dl></div></section>

<section class="sec dark" id="process"><div class="wrap"><header class="head"><h2>One connected process. Every stage managed.</h2><p>Follow a single vehicle through all eight stages. Its record fills in as it goes.</p></header>${process()}</div></section>

<section class="s-rec" id="solutions"><span id="recovery"></span><div class="s-rec-img" data-par>${img("pickupNight", 1920, 1100, "Black pickup truck parked under a floodlight at night", { sizes: "100vw" })}</div><div class="wrap"><div class="s-rec-t"><h2>${sol("collateral-recovery").name}</h2><p>${sol("collateral-recovery").intro}</p>${btn("#process", "See all eight stages", "g")}</div>${F.recovery()}</div></section>

<section class="sec" id="management"><div class="wrap"><header class="head head-2"><h2>Know what every open file is waiting for.</h2><div><p>Repossession management puts assignments from many agencies into one list. Try the filters.</p></div></header>${F.board()}</div></section>

<section class="sec dark" id="tracing"><div class="wrap"><header class="head"><h2>From a whole city to one street.</h2><p>Skip tracing finds a vehicle that is no longer at the address on file. Add sources to see the search area shrink.</p></header>${F.trace()}</div></section>

<section class="sec" id="remarketing"><div class="wrap"><header class="head head-2"><h2>Sell each vehicle the way that suits it.</h2><div><p>Remarketing prepares and sells recovered vehicles. Choose a route to see what it suits.</p></div></header>${F.sale()}</div></section>

<section class="sec tint" id="compliance"><div class="wrap split"><div><h2>If the paperwork lapses, the work stops.</h2><p>${sol("compliance").intro}</p><ul class="ticks">${sol("compliance").benefits.map(b => `<li>${b}</li>`).join("")}</ul></div>${F.vendor()}</div></section>

<section class="sec" id="technology"><div class="wrap"><header class="head"><h2>Technology that keeps every operation connected.</h2><p>Seven views of the same record. Choose one to open it.</p></header>${F.tech()}</div></section>

<section class="sec dark ind" id="industries"><div class="wrap"><header class="head"><h2>Lenders have different problems. Start with yours.</h2></header>
<div class="ind-x" data-ind><div class="ind-l" role="tablist" aria-label="Industries" aria-orientation="vertical">${industries.map((x, i) => `<button role="tab" type="button" id="it${i}" aria-controls="ip${i}" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${x.name}</button>`).join("")}</div>
<div class="ind-p">${industries.map((x, i) => `<div role="tabpanel" id="ip${i}" aria-labelledby="it${i}"${i ? " hidden" : ""}><p class="ind-need">${x.need}</p><p>${x.help}</p><div class="acts"><a class="btn btn-p" href="#contact" data-for="${x.id}">${x.vendor ? "Join as a vendor" : "Talk about your accounts"}</a></div></div>`).join("")}</div></div></div></section>

<section class="sec" id="coverage"><div class="wrap"><header class="head head-2"><h2>Nationwide reach. Connected operations.</h2><div><p>Recovery needs a licensed partner in each state. Coverage is confirmed state by state, so tell us where your accounts are.</p></div></header>${F.map(R)}</div></section>

<section class="sec why tint"><div class="wrap"><div class="why-h"><h2>What lenders should expect from a recovery partner</h2></div><div class="why-l">
<div><h3>You can see it</h3><p>Every file shows its stage, its next step and who is responsible. You should not need to send an email to find out.</p></div>
<div><h3>It is checked first</h3><p>Holds, liens and vendor documents are reviewed before an agent is sent.</p></div>
<div><h3>One contact answers</h3><p>Agents, carriers, lots and auctions may all be involved. You still speak to one team.</p></div>
<div><h3>People are treated fairly</h3><p>Agents step back if someone objects. Belongings are listed and returned.</p></div></div></div></section>

<section class="sec faq-s" id="questions"><div class="wrap split"><div><h2>Common questions</h2><p>Something else on your mind? <a class="lnk" href="#contact">Ask our team</a></p></div>${faqBlock(faq)}</div></section>
${finalCta(R)}` });

const field = (id, label, type, o = {}) => `<div class="fld${o.wide ? " wide" : ""}"><label for="${id}">${label}${o.req ? "" : " <span>(optional)</span>"}</label>${type === "select" ? `<select id="${id}" name="${id}"${o.req ? " required" : ""}><option value="">Choose one</option>${o.opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select>` : type === "area" ? `<textarea id="${id}" name="${id}" rows="4"></textarea>` : `<input id="${id}" name="${id}" type="${type}"${o.ac ? ` autocomplete="${o.ac}"` : ""}${o.req ? " required" : ""}>`}${o.hint ? `<small id="${id}-h">${o.hint}</small>` : ""}<p class="err" id="${id}-e" data-msg="${o.msg || ""}" hidden></p></div>`;

HOME();
console.log("built");
