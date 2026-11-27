/* Nav: frosted bar whose text turns light over dark backgrounds and dark over light ones. */
(function () {
  "use strict";

  const bar = document.querySelector(".bar");
  const brand = bar && bar.querySelector(".brand");
  if (!bar || !brand) return;

  /** Below this relative luminance the background counts as dark and the nav text turns light. */
  const DARK_LUMINANCE = 0.42;

  // Computed colors can come back as rgb(), color(srgb …), oklab() and more; a 1×1 canvas turns any of them into sRGB bytes.
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const luminanceCache = new Map();

  /** Relative luminance (0–1) of a CSS color, or null when it is fully transparent. */
  function luminance(color) {
    if (luminanceCache.has(color)) return luminanceCache.get(color);
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = "rgba(0, 0, 0, 0)";
    probe.fillStyle = color;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
    const level = a === 0 ? null : (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    luminanceCache.set(color, level);
    return level;
  }

  /** The first solid background behind a point: a phone frame, a card, or the section itself. */
  function backgroundLevelAt(x, y) {
    const hit = document.elementsFromPoint(x, y).find((node) => !bar.contains(node));
    for (let el = hit; el && el !== document.documentElement; el = el.parentElement) {
      const level = luminance(getComputedStyle(el).backgroundColor);
      if (level !== null) return level;
    }
    return luminance(getComputedStyle(document.body).backgroundColor);
  }

  function update() {
    // Read behind the wordmark: it's the part of the nav without its own backing.
    const box = brand.getBoundingClientRect();
    const level = backgroundLevelAt(box.left + box.width * 0.7, box.top + box.height / 2);
    bar.classList.toggle("is-on-dark", level !== null && level < DARK_LUMINANCE);
  }

  let pending = false;
  function requestUpdate() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      update();
    });
  }

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);
  // Sections that change color in place (the wallpaper maker, random heroes) settle after a transition.
  document.addEventListener("transitionend", (event) => {
    if (event.propertyName.startsWith("background") && !bar.contains(event.target)) requestUpdate();
  });
  new MutationObserver(requestUpdate).observe(document.body, { attributes: true, attributeFilter: ["style", "class"] });
  window.addEventListener("load", requestUpdate);
  update();
})();
