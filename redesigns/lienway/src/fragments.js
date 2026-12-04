/* Illustrated scene and interface fragments, reused across pages. All data in here is made up. */
const { stages, solutions, industries, states, photo, P } = require("./content");

const r = (x, y, w, h, f, rx = 0, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"${rx ? ` rx="${rx}"` : ""} ${extra}/>`;
const line = (d, s = "#33507A", w = 2, extra = "") => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" ${extra}/>`;
const windows = (x, y, cols, rows, dx, dy, w, h, seed) => {
  let o = "";
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const on = (i * 7 + j * 5 + seed) % 4 === 0;
    o += r(x + i * dx, y + j * dy, w, h, on ? "#F2C98A" : "#223A5E", 1);
  }
  return o;
};
const lamp = x => `${line(`M${x} 350V170q0-14 14-14h30`, "#2C456B", 5)}${r(x + 34, 153, 32, 6, "#F7E2BC", 3)}<path d="M${x + 36} 160L${x - 20} 350H${x + 120}L${x + 64} 160Z" fill="url(#lampGlow)"/>`;
const tree = (x, h) => `${r(x - 3, 350 - h * .4, 6, h * .4, "#16273F")}<ellipse cx="${x}" cy="${350 - h * .68}" rx="${h * .3}" ry="${h * .36}" fill="#14273F"/>`;
const house = (x, w, h, lit) => `${r(x, 350 - h, w, h, "#14263F")}<path d="M${x - 12} ${350 - h}L${x + w / 2} ${350 - h - 46}L${x + w + 12} ${350 - h}Z" fill="#1B3253"/>${r(x + 22, 350 - h + 26, 34, 30, lit ? "#F2C98A" : "#223A5E", 2)}${r(x + w - 58, 350 - 66, 34, 66, "#0E1C31", 2)}`;

const scenes = [
  /* 1 lender */
  `${r(130, 110, 250, 240, "#152A47")}${windows(152, 134, 6, 5, 36, 36, 20, 22, 1)}${r(225, 316, 60, 34, "#F2C98A")}${r(150, 88, 210, 22, "#1E3A61")}
   ${r(620, 190, 180, 160, "#12233C")}${windows(640, 212, 4, 3, 38, 38, 20, 22, 2)}${lamp(880)}${tree(70, 90)}${tree(850, 70)}`,
  /* 2 VIN check: gantry the car passes under */
  `${r(330, 120, 14, 230, "#1E3A61")}${r(656, 120, 14, 230, "#1E3A61")}${r(318, 104, 364, 30, "#24446F", 4)}
   ${r(344, 134, 312, 4, "#63D7F2")}<path d="M350 138H650L690 350H310Z" fill="url(#scan)"/>${tree(140, 110)}${tree(190, 80)}${r(780, 220, 160, 130, "#12233C")}${windows(800, 240, 3, 2, 44, 44, 26, 24, 3)}`,
  /* 3 street, camera */
  `${house(70, 190, 110, true)}${house(720, 200, 120, false)}${tree(310, 100)}${tree(690, 90)}${line("M380 350V150h26", "#3C5F91", 6)}${r(398, 138, 40, 22, "#4A6FA3", 4)}<path d="M438 149L620 250V350H470Z" fill="url(#scan)"/>${lamp(930)}`,
  /* 4 agent collects */
  `${house(40, 180, 115, false)}${lamp(290)}${house(700, 190, 105, true)}${tree(660, 85)}${tree(930, 110)}`,
  /* 5 highway */
  `<path d="M0 350V290Q160 220 330 280T680 260T1000 300V350Z" fill="#0F2039"/>${r(470, 70, 10, 280, "#2C456B")}${r(230, 70, 250, 84, "#1C4F8F", 6)}<text x="254" y="108" fill="#fff" font-size="25" font-weight="600">Storage lot</text><text x="254" y="137" fill="#C9DCF7" font-size="18">Exit 14</text>${line("M0 322H1000", "#3B587F", 5)}${[...Array(12)].map((_, i) => r(i * 88, 322, 5, 28, "#2C456B")).join("")}`,
  /* 6 yard */
  `${r(80, 180, 230, 170, "#14263F")}${r(112, 230, 166, 120, "#0C1a2d")}${[0, 1, 2, 3, 4].map(i => line(`M112 ${246 + i * 22}H278`, "#22395B", 2)).join("")}<text x="112" y="214" fill="#9DB4D4" font-size="22" font-weight="600">Storage</text>
   ${[...Array(14)].map((_, i) => line(`M${360 + i * 46} 350V258`, "#2C456B", 3)).join("")}${[0, 1, 2, 3].map(i => line(`M360 ${268 + i * 22}H1000`, "#223A5C", 1.5)).join("")}${line("M820 350V90M790 92h60", "#2C456B", 6)}${r(784, 78, 30, 14, "#F7E2BC", 2)}${r(826, 78, 30, 14, "#F7E2BC", 2)}<path d="M786 92L690 350H950L856 92Z" fill="url(#lampGlow)"/>`,
  /* 7 auction */
  `<path d="M120 350V130L500 70L880 130V350Z" fill="#12243D"/>${line("M120 130L500 70L880 130", "#33507A", 5)}${r(170, 170, 660, 180, "#0B192C")}${[0, 1, 2, 3, 4].map(i => `${r(220 + i * 132, 150, 46, 7, "#F7E2BC", 3)}<path d="M${222 + i * 132} 157L${196 + i * 132} 350H${290 + i * 132}L${264 + i * 132} 157Z" fill="url(#lampGlow)"/>`).join("")}<text x="196" y="208" fill="#9DB4D4" font-size="22" font-weight="600">Lane 3</text>`,
  /* 8 closed */
  `${r(560, 100, 260, 250, "#152A47")}${windows(584, 126, 6, 5, 37, 37, 20, 22, 0)}${r(660, 316, 60, 34, "#F2C98A")}${r(580, 78, 220, 22, "#1E3A61")}${r(150, 200, 200, 150, "#12233C")}${windows(172, 222, 4, 3, 42, 36, 22, 20, 5)}${lamp(410)}${tree(890, 100)}`
];

const wheel = (x, y, R) => `<g class="wheel" style="transform-origin:${x}px ${y}px"><circle cx="${x}" cy="${y}" r="${R}" fill="#060C16"/><circle cx="${x}" cy="${y}" r="${R * .62}" fill="#8FA3BF"/>${[0, 60, 120].map(a => `<rect x="${x - R * .6}" y="${y - 2}" width="${R * 1.2}" height="4" fill="#2A3B55" transform="rotate(${a} ${x} ${y})"/>`).join("")}<circle cx="${x}" cy="${y}" r="${R * .2}" fill="#2A3B55"/></g>`;

exports.scene = () => `<svg class="scene" viewBox="0 0 1000 420" preserveAspectRatio="xMidYMax slice" role="img" aria-labelledby="sceneT">
<title id="sceneT">Illustration: one vehicle travels from the lender, through checks, a street, a tow truck, a highway, a storage lot and an auction, to the closed file.</title>
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#091627"/><stop offset="1" stop-color="#1B3A63"/></linearGradient>
<linearGradient id="lampGlow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7E2BC" stop-opacity=".28"/><stop offset="1" stop-color="#F7E2BC" stop-opacity=".02"/></linearGradient>
<linearGradient id="scan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#63D7F2" stop-opacity=".42"/><stop offset="1" stop-color="#63D7F2" stop-opacity=".04"/></linearGradient>
<linearGradient id="beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFF2D6" stop-opacity=".6"/><stop offset="1" stop-color="#FFF2D6" stop-opacity="0"/></linearGradient>
<linearGradient id="paint" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FBFFF"/><stop offset=".5" stop-color="#4A91FF"/><stop offset="1" stop-color="#2460BC"/></linearGradient>
</defs>
<rect width="1000" height="420" fill="url(#sky)"/>
<g class="sc-far">${[...Array(46)].map((_, i) => { const h = 50 + (i * 53) % 110; return r(i * 80 - 200, 350 - h, 70 + (i * 17) % 24, h, "#122A49"); }).join("")}</g>
<rect y="350" width="1000" height="70" fill="#0A1526"/><rect y="350" width="1000" height="2" fill="#3B587F"/>
<g class="sc-shift"><g class="sc-world">${scenes.map((s, i) => `<g transform="translate(${i * 1000} 0)">${s}</g>`).join("")}
${[...Array(82)].map((_, i) => r(i * 100, 384, 52, 4, "#3B587F", 2)).join("")}</g>
<g class="sc-truck">
 ${r(330, 306, 380, 12, "#C5D0DE", 2)}${r(330, 318, 380, 8, "#41597D")}
 <path d="M700 326V222q0-10 10-10h56q9 0 13 8l24 50 16 6q7 3 7 10v40Z" fill="#E7EDF5"/><path d="M722 228h40q5 0 7 4l18 38h-65Z" fill="#17304F"/>
 ${r(690, 208, 12, 112, "#9FB0C6")}${r(716, 202, 40, 9, "#FFB44A", 4)}${r(818, 290, 10, 12, "#FFE9BD", 2)}${r(330, 308, 8, 8, "#FF6B5E")}
 ${wheel(420, 332, 21)}${wheel(470, 332, 21)}${wheel(768, 332, 21)}<path class="beam" d="M828 290L1000 270V352L828 304Z" fill="url(#beam)"/>
</g>
<g class="sc-car">
 <path class="beam" d="M628 300L800 284V352L628 312Z" fill="url(#beam)"/>
 <path d="M372 330q-6 0-6-8v-32q0-12 10-16l22-6 34-38q8-9 20-9h80q12 0 21 8l34 34 40 9q13 3 14 16v34q0 8-8 8Z" fill="url(#paint)"/>
 <path d="M420 266l26-29q4-4 10-4h30v33ZM494 233h36q7 0 12 5l27 28h-75Z" fill="#0D1E36"/>
 <path d="M490 270v56M374 296h252" stroke="#1D4C97" stroke-width="2" fill="none"/>${r(502, 279, 18, 4, "#1D4C97", 2)}
 ${r(622, 290, 14, 12, "#FFF2D6", 3)}${r(366, 286, 8, 16, "#FF6B5E", 2)}
 ${wheel(424, 328, 23)}${wheel(578, 328, 23)}
</g></g></svg>`;

const st = (kind, text) => `<span class="st st-${kind}"><svg viewBox="0 0 12 12" aria-hidden="true">${{
  ok: '<path d="M2.5 6.3l2.4 2.4 4.6-5"/>', wait: '<circle cx="6" cy="6" r="4"/><path d="M6 3.8V6l1.6 1"/>', stop: '<path d="M6 2.2v4.6M6 9.6v.1"/>', go: '<path d="M2.5 6h7M6.6 3.2L9.5 6 6.6 8.8"/>' }[kind]}</svg>${text}</span>`;
exports.st = st;
const note = (t = "Sample data in a concept interface.") => `<p class="sample">${t}</p>`;

exports.recovery = () => `<div class="chain" aria-label="Who is involved in one recovery">
  ${[["Lender", "Sends one assignment"], ["Lienway", "Checks the file and picks the agent"], ["Licensed agent", "Recovers the vehicle"], ["Carrier", "Moves it to storage"], ["Storage lot", "Holds it securely"]].map(([a, b], i) => `<div class="chain-n${i === 1 ? " is-us" : ""}"><b>${a}</b><span>${b}</span></div>`).join("")}</div>`;

const rows = [
  ["LW-20418", "Midsize sedan", "Transport", "Arrives at storage", "Carrier", "go"],
  ["LW-20422", "Full-size pickup", "Verification", "Confirm lien holder", "You", "you"],
  ["LW-20431", "Compact sedan", "Location", "Check second address", "Lienway", "go"],
  ["LW-20437", "Luxury sedan", "On hold", "Hold placed by lender", "You", "you hold"],
  ["LW-20440", "Cargo van", "Storage", "Approve sale release", "You", "you"],
  ["LW-20446", "Crew-cab truck", "Sale", "Runs in next auction", "Auction", "go"]
];
exports.board = () => `<div class="ui board" data-board>
  <div class="ui-top"><b>Assignments</b><div class="seg" role="group" aria-label="Filter assignments">
    <button type="button" aria-pressed="true" data-f="all">All 6</button><button type="button" aria-pressed="false" data-f="you">Needs you 3</button><button type="button" aria-pressed="false" data-f="hold">On hold 1</button></div></div>
  <div class="tbl" tabindex="0" role="region" aria-label="Sample assignments"><table><thead><tr><th scope="col">File</th><th scope="col">Vehicle</th><th scope="col">Stage</th><th scope="col">Next step</th><th scope="col">Waiting on</th></tr></thead>
  <tbody>${rows.map(x => `<tr data-k="${x[5]}"><th scope="row">${x[0]}</th><td>${x[1]}</td><td>${x[5].includes("hold") ? st("stop", "On hold") : x[2]}</td><td>${x[3]}</td><td>${x[4] === "You" ? "<strong>You</strong>" : x[4]}</td></tr>`).join("")}</tbody></table></div>
  ${note()}</div>`;

exports.trace = () => {
  let g = "";
  for (let i = 0; i < 13; i++) g += line(`M${-60 + i * 62} 0L${i * 62 - 10} 400`, "#1D3252", i % 4 === 1 ? 9 : 3);
  for (let i = 0; i < 8; i++) g += line(`M0 ${20 + i * 56}L640 ${i * 56 - 16}`, "#1D3252", i % 3 === 1 ? 9 : 3);
  return `<div class="ui trace" data-trace><div class="trace-map"><svg viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Drawing of a street map with a search area that gets smaller as sources are added">
    <rect width="640" height="400" fill="#0C1A2E"/>${g}<path d="M0 330Q160 290 300 340T640 320V400H0Z" fill="#123050"/>
    <circle class="area" cx="352" cy="186" r="170"/><g class="dot"><circle cx="352" cy="186" r="7" fill="#63D7F2"/></g></svg>
    <p class="trace-out" aria-live="polite"><span>Search area</span><b data-out>Whole city</b></p></div>
  <fieldset class="trace-src"><legend>Add sources</legend>
    ${[["Address history", "Two records agree on a neighborhood"], ["Plate reader sighting", "Photographed on the same street twice"], ["Agent field check", "Vehicle seen and plate confirmed"]].map(([a, b]) => `<label><input type="checkbox"><span><b>${a}</b><small>${b}</small></span></label>`).join("")}
    ${note("Drawn map with made-up data. No real person, vehicle or place.")}</fieldset></div>`;
};

const cars = [["ram", "Full-size pickup", "Dark blue pickup truck on a gravel road", "Runs and drives", "Online sale"], ["sedan", "Luxury sedan", "Dark sedan parked by a hedge", "Minor body marks", "Physical auction"], ["dually", "Crew-cab truck", "White crew-cab truck on a highway", "High mileage", "Dealer direct"]];
exports.sale = () => `<div class="sale" data-sale>
  <div class="lots">${cars.map(c => `<figure class="lot" data-ch="${c[4]}"><img src="${photo(P[c[0]], 560, 380)}" width="560" height="380" alt="${c[2]}" loading="lazy" decoding="async"><figcaption><b>${c[1]}</b><span>${c[3]}</span><em>${c[4]}</em></figcaption></figure>`).join("")}</div>
  <div class="routes" role="group" aria-label="Compare sale routes">${[["Physical auction", "Many buyers in one place, and they can inspect the vehicle. It has to be moved there and wait for a sale day."], ["Online sale", "Can be listed from the storage lot. Buyers rely on photos and the condition report, so those must be good."], ["Dealer direct", "Offered to selected dealers first. Suits clean, recent vehicles. Fewer bidders, so keep evidence of fair value."]].map(([a, b], i) => `<button type="button" aria-pressed="${!i}" data-ch="${a}"><b>${a}</b><span>${b}</span></button>`).join("")}</div>
  ${note("Sample listings. These vehicles are not for sale.")}</div>`;

exports.vendor = () => `<div class="ui vendor" data-vendor><div class="ui-top"><div><b>Sample recovery agency</b><small>Field agent, one state</small></div><span data-vst aria-live="polite">${st("ok", "Can take work")}</span></div>
  <ul class="docs">${[["State license", "Valid"], ["Insurance certificate", "Valid"], ["Surety bond", "Valid"], ["Staff training record", "Valid"], ["Storage lot inspection", "Valid"]].map(([a, b], i) => `<li${i === 1 ? " data-ins" : ""}><svg viewBox="0 0 20 24" aria-hidden="true"><path d="M2 1h11l5 5v17H2zM13 1v5h5M6 12h8M6 16h8"/></svg><b>${a}</b><span>${st("ok", b)}</span></li>`).join("")}</ul>
  <label class="switch"><input type="checkbox" role="switch"><i></i><span>Let the insurance expire</span></label>${note("Sample vendor. Try the switch to see what happens.")}</div>`;


/* Technology showcase */
const kpi = a => `<dl class="kpis">${a.map(([l, v]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
const weeks = [42, 45, 44, 49, 53, 51, 56, 54, 50, 47, 45, 41];
const chart = () => {
  const x = i => 40 + i * 50, y = v => 190 - (v - 30) * 5.6;
  return `<figure class="chart" data-chart='${JSON.stringify(weeks)}'><figcaption>Open assignments by week</figcaption><div class="chart-in"><svg viewBox="0 0 620 220" role="img" aria-label="Line chart. Open assignments rise from 42 in week 1 to 56 in week 7, then fall to 41 in week 12.">
  ${[30, 40, 50, 60].map(v => `<path d="M40 ${y(v)}H590" stroke="#E3E8EF"/><text x="28" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join("")}
  ${weeks.map((_, i) => i % 2 ? "" : `<text x="${x(i)}" y="212" text-anchor="middle">Wk ${i + 1}</text>`).join("")}
  <path class="draw" pathLength="1" d="M${weeks.map((v, i) => `${x(i)} ${y(v)}`).join("L")}" fill="none" stroke="#1B5FD0" stroke-width="2" stroke-linejoin="round"/>
  <path class="cross" d="M0 22V190" stroke="#8A99AD" hidden/><circle class="pt" r="5" fill="#1B5FD0" stroke="#fff" stroke-width="2" hidden/></svg><output class="tip" hidden></output></div></figure>`;
};
const bars = [["Verification", 2], ["Location", 9], ["Recovery", 5], ["Transport", 2], ["Storage", 12], ["Sale", 16], ["Closure", 4]];
const table = (h, b) => `<div class="tbl" tabindex="0" role="region" aria-label="Sample table"><table><thead><tr>${h.map(x => `<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>${b.map(x => `<tr>${x.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join("")}</tr>`).join("")}</tbody></table></div>`;

exports.tech = () => {
  const tabs = [
    ["Recovery dashboard", "Start the day here. It shows how much is open and what is waiting for you.",
      kpi([["Open files", "41"], ["Need a decision", "6"], ["In transport", "5"], ["Ready for sale", "8"]]) + chart()],
    ["Assignment tracking", "One vehicle, opened up. Finished stages are dated and the next step names its owner.",
      `<div class="case"><div class="case-h"><b>LW-20418</b><span>Midsize sedan</span>${st("go", "In transport")}</div><ol>${stages.map((s, i) => `<li class="${i < 4 ? "done" : i === 4 ? "now" : ""}"><b>${s.name}</b><span>${i < 4 ? ["Mon 9:12 am", "Mon 2:40 pm", "Wed 11:05 am", "Thu 6:20 am"][i] : i === 4 ? "Waiting on carrier" : "Not started"}</span></li>`).join("")}</ol></div>`],
    ["Vendor management", "Agents, carriers and lots together, with the state they work in and whether they can take jobs.",
      table(["Vendor", "Type", "Open jobs", "Status"], [["Agency A", "Recovery agent", "7", st("ok", "Can take work")], ["Agency B", "Recovery agent", "3", st("wait", "Bond due soon")], ["Carrier C", "Transport", "5", st("ok", "Can take work")], ["Lot D", "Storage", "12", st("ok", "Can take work")], ["Agency E", "Recovery agent", "0", st("stop", "Paused, no insurance")]])],
    ["Compliance", "What each file must contain before it can move to the next stage.",
      table(["Required item", "Needed before", "Status"], [["Lien confirmation", "Recovery", st("ok", "On file")], ["Bankruptcy check", "Recovery", st("ok", "On file")], ["Military status check", "Recovery", st("ok", "On file")], ["Belongings list", "Storage sign-off", st("wait", "Waiting on lot")], ["Notice of sale", "Sale", st("stop", "Not sent yet")]])],
    ["Vehicle inventory", "Every vehicle in storage, where it is, and why it is still there.",
      table(["Vehicle", "Location", "Days held", "Waiting for"], [["Cargo van", "Lot D, row 4", "11", "Your sale release"], ["Compact sedan", "Lot D, row 7", "6", "Condition report"], ["Full-size pickup", "Lot F, row 1", "18", "Auction date"], ["Minivan", "Lot F, row 2", "3", "Notice period"]])],
    ["Remarketing status", "Vehicles on their way to a sale, grouped by how close they are.",
      `<div class="kan">${[["Getting ready", ["Compact sedan", "Minivan"]], ["Approved", ["Cargo van"]], ["On sale", ["Crew-cab truck", "Full-size pickup"]], ["Sold", ["Hatchback"]]].map(([h, c]) => `<section><h4>${h} <span>${c.length}</span></h4>${c.map(x => `<p>${x}</p>`).join("")}</section>`).join("")}</div>`],
    ["Analytics", "Where time goes, stage by stage, so you know which delay to fix first.",
      `<figure class="hbars"><figcaption>Average days spent in each stage</figcaption>${bars.map(([l, v]) => `<div title="${l}: ${v} days"><span>${l}</span><i style="--v:${v / 16}"></i><b>${v}</b></div>`).join("")}</figure>`]
  ];
  return `<div class="app" data-tabs><div class="app-side" role="tablist" aria-label="Parts of the platform" aria-orientation="vertical">${tabs.map((t, i) => `<button role="tab" type="button" id="tt${i}" aria-controls="tp${i}" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${t[0]}</button>`).join("")}</div>
  <div class="app-main">${tabs.map((t, i) => `<div role="tabpanel" id="tp${i}" aria-labelledby="tt${i}" tabindex="0"${i ? " hidden" : ""}><p class="app-say">${t[1]}</p>${t[2]}</div>`).join("")}${note()}</div></div>`;
};

exports.map = root => `<div class="cover" data-cover><div class="tiles" role="group" aria-label="Choose states">${states.map(([c, n, x, y]) => `<button type="button" aria-pressed="false" aria-label="${n}" data-n="${n}" style="--x:${x};--y:${y}">${c}</button>`).join("")}</div>
  <div class="cover-side"><label class="cover-sel">Add a state<select><option value="">Choose a state</option>${states.map(s => s[1]).sort().map(n => `<option>${n}</option>`).join("")}</select></label>
  <div aria-live="polite"><h3 data-ch>No states selected</h3><p data-ct>Choose the states where you have accounts. They will be added to your inquiry.</p></div>
  <div class="cover-act"><a class="btn btn-p" data-go href="#contact">Ask about coverage</a><button class="btn btn-g" type="button" data-clear hidden>Clear</button></div></div></div>`;
