/* Instapay concept page: the four river actions, and copying colour codes */
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const boats = [...document.querySelectorAll(".rb")];
  const pills = [...document.querySelectorAll(".pill")];
  const text = document.getElementById("actionText");
  const bankTo = document.getElementById("bankTo");

  /* each boat: [from %, to %, delay in ms]; null keeps it out of the scene */
  const ACTIONS = {
    send:    { to: "Mariam", say: "Send: one push and it’s across.", run: [[18, 64, 0]] },
    request: { to: "Mariam", say: "Request: ask, and it sails back to you.", run: [[64, 18, 0]] },
    donate:  { to: "Many", say: "Donate: small boats add up to a fleet.", run: [[18, 64, 0], [18, 52, 150], [18, 55, 260], [18, 36, 400], [18, 38, 520]] },
    bills:   { to: "Home", say: "Bills: they leave on time, one after another.", run: [[18, 68, 0], null, null, [18, 54, 450], [18, 42, 900]], line: true }
  };

  function play(name) {
    const act = ACTIONS[name];
    pills.forEach(p => p.setAttribute("aria-pressed", String(p.dataset.act === name)));
    text.textContent = act.say;
    bankTo.textContent = act.to;
    boats.forEach((boat, i) => {
      boat.getAnimations().forEach(a => a.cancel());
      const step = act.run[i];
      boat.style.opacity = step ? 1 : 0;
      if (!step) return;
      const [from, to, delay] = step;
      boat.style.top = act.line ? "38%" : "";
      boat.style.setProperty("--z", act.line ? ".6" : boat.dataset.z);
      boat.style.left = to + "%";
      const flip = to < from ? "scaleX(-1) " : "";
      boat.style.transform = flip;
      if (still) return;
      boat.animate([
        { left: from + "%", transform: flip + "rotate(-6deg)" },
        { transform: flip + "rotate(4deg)", offset: .6 },
        { left: to + "%", transform: flip + "rotate(0deg)" }
      ], { duration: 1500, delay, easing: "cubic-bezier(.3,.6,.2,1)", fill: "backwards" });
    });
  }
  boats.forEach(b => { b.dataset.z = b.style.getPropertyValue("--z"); });
  pills.forEach(p => p.addEventListener("click", () => play(p.dataset.act)));

  const live = document.getElementById("copied");
  document.querySelectorAll("[data-hex]").forEach(btn => {
    let timer;
    btn.addEventListener("click", async () => {
      let done = true;
      try { await navigator.clipboard.writeText(btn.dataset.hex); } catch { done = false; }
      btn.textContent = done ? "Copied" : "Can’t copy";
      live.textContent = done ? btn.dataset.hex + " copied" : "Copying is blocked in this browser";
      clearTimeout(timer);
      timer = setTimeout(() => { btn.textContent = btn.dataset.hex; }, 1400);
    });
  });
})();
