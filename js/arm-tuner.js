/* Arm + icon tuner. Press T on the page to open it. */
(() => {
  const ITEMS = [
    ["arm-lu", "Arm: upper left", ["left", "top", "width"]],
    ["arm-lm", "Arm: middle left", ["left", "top", "width"]],
    ["arm-ru", "Arm: upper right", ["left", "top", "width"]],
    ["arm-rm", "Arm: middle right", ["left", "top", "width"]],
    ["i-figma", "Icon: Figma", ["left", "top", "size"]],
    ["i-miro", "Icon: Miro", ["left", "top", "size"]],
    ["i-chatgpt", "Icon: ChatGPT", ["left", "top", "size"]],
    ["i-maze", "Icon: Maze", ["left", "top", "size"]],
    ["i-framer", "Icon: Framer", ["left", "top", "size"]],
    ["i-relume", "Icon: Relume", ["left", "top", "size"]],
  ];
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;right:12px;top:70px;z-index:999;width:290px;max-height:85vh;overflow:auto;background:#050a14ee;color:#f4ede0;border:1px solid #d9ab52;border-radius:12px;padding:12px;font:12px/1.4 monospace;display:none";
  box.innerHTML = '<b>Arm + icon tuner</b> (T to hide)<br><label><input type="checkbox" id="atFreeze" checked> freeze sway, float + parallax</label>' +
    ITEMS.map(([className, label, keys]) =>
      `<div style="margin-top:10px"><u>${label}</u>` + keys.map((key) =>
        `<br>${key} <input type="range" data-a="${className}" data-k="${key}" min="${key === "size" ? 3 : -30}" max="${key === "size" ? 25 : 100}" step="0.1" style="width:150px"> <span></span>`
      ).join("") + "</div>"
    ).join("") +
    '<br><button id="atCopy" style="margin-top:10px">Copy CSS</button><pre id="atOut" style="white-space:pre-wrap;margin-top:8px"></pre>';
  document.body.appendChild(box);

  const freeze = box.querySelector("#atFreeze");
  const prop = (key) => key === "size" ? "width" : key;
  const getRange = (className, key) => box.querySelector(`[data-a="${className}"][data-k="${key}"]`);
  const isIcon = (className) => className.startsWith("i-");
  const percent = (pixels, reference) => pixels / reference * 100;
  const iconMargin = (size) => `-${(parseFloat(size) / 2).toFixed(2).replace(/\.?0+$/, "")}% 0 0 -${(parseFloat(size) / 2).toFixed(2).replace(/\.?0+$/, "")}%`;

  ITEMS.forEach(([className, , keys]) => {
    const el = document.querySelector("." + className);
    const styles = getComputedStyle(el);
    const width = el.parentElement.offsetWidth;
    const height = el.parentElement.offsetHeight;
    keys.forEach((key) => {
      const range = getRange(className, key);
      range.value = percent(parseFloat(styles[prop(key)]), key === "top" ? height : width).toFixed(1);
      range.nextElementSibling.textContent = range.value + "%";
    });
  });

  const output = () => {
    box.querySelector("#atOut").textContent = ITEMS.map(([className, , keys]) => {
      const declarations = keys.map((key) => `${prop(key)}: ${getRange(className, key).value}%;`);
      if (isIcon(className)) declarations.push(`margin: ${iconMargin(getRange(className, "size").value)};`);
      return `.${className} { ${declarations.join(" ")} }`;
    }).join("\n");
  };

  const setFrozen = (shouldFreeze) => {
    if (!window.gsap) return;
    if (shouldFreeze) {
      gsap.killTweensOf(".arm, .icon");
      gsap.set(".arm", { rotation: 0, scale: 1, opacity: 1 });
      gsap.set(".icon", { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1 });
      document.querySelectorAll(".layer").forEach((layer) => {
        gsap.killTweensOf(layer);
        gsap.set(layer, { x: 0, y: 0 });
      });
      return;
    }

    ITEMS.filter(([className]) => className.startsWith("arm-")).forEach(([className], index) => {
      const direction = className === "arm-lu" || className === "arm-lm" ? -1 : 1;
      gsap.to("." + className, {
        rotation: direction * (2 + (index % 2)),
        duration: 2.6 + index * 0.5,
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1,
        delay: index * 0.3,
      });
    });
    ITEMS.filter(([className]) => isIcon(className)).forEach(([className]) => {
      gsap.to("." + className, {
        y: "random(-14, 14)",
        x: "random(-6, 6)",
        rotation: "random(-7, 7)",
        duration: "random(2.4, 3.8)",
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1,
        delay: "random(0, 1)",
      });
    });
  };

  box.addEventListener("input", (event) => {
    const range = event.target;
    if (!range.dataset.a) return;
    const el = document.querySelector("." + range.dataset.a);
    const key = range.dataset.k;
    el.style[prop(key)] = range.value + "%";
    if (key === "size") el.style.margin = iconMargin(range.value);
    range.nextElementSibling.textContent = range.value + "%";
    output();
  });
  freeze.addEventListener("change", () => {
    if (box.style.display === "block") setFrozen(freeze.checked);
  });

  const copyButton = box.querySelector("#atCopy");
  copyButton.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(box.querySelector("#atOut").textContent);
      copyButton.textContent = "Copied";
    } catch (error) {
      copyButton.textContent = "Copy failed";
      console.error("Unable to copy tuner CSS to the clipboard.", error);
    }
  });
  document.addEventListener("mousemove", (event) => {
    if (box.style.display === "block" && freeze.checked && !box.contains(event.target)) event.stopPropagation();
  }, true);
  addEventListener("keydown", (event) => {
    if (event.key.toLowerCase() !== "t" || /input|textarea/i.test(event.target.tagName)) return;
    const opening = box.style.display === "none";
    box.style.display = opening ? "block" : "none";
    if (freeze.checked) setFrozen(opening);
    output();
  });
  output();
})();
