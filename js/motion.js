/* Motion: eased wheel scrolling, calm parallax, headline lines, reveals. */
(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const root = document.documentElement;
  const hero = document.querySelector(".hero");
  const heroCenter = document.querySelector(".hero__center");

  /** How much of the remaining distance the page covers each frame. Lower is softer. */
  const SCROLL_EASE = 0.085;
  const SCROLL_REST = 0.4;
  const LINE_HEIGHT_PX = 16;
  const HERO_SCALE_LOSS = 0.08;
  const HERO_DRIFT = 0.25;
  const OBJECT_DEPTH_RANGE = [0.06, 0.2];
  const OFFSCREEN_MARGIN = 300;

  // ---------- Headlines: wrap each line so it can rise out of a mask ----------
  document.querySelectorAll("h2.shout").forEach((heading) => {
    const lines = heading.innerHTML.split(/<br\s*\/?>/i);
    heading.innerHTML = lines
      .map((line, i) => `<span class="line" style="--l:${i}"><span class="line__inner">${line.trim()}</span></span>`)
      .join("");
  });

  // ---------- Staggers ----------
  document.querySelectorAll("[data-stagger]").forEach((group) => {
    [...group.children].forEach((child, i) => child.style.setProperty("--i", i));
  });
  document.querySelectorAll(".skin").forEach((card, i) => {
    card.classList.add("reveal");
    card.style.setProperty("--i", i);
  });

  // ---------- Reveals ----------
  const REVEAL_CLEANUP_MS = 1600;
  /** Once shown, drop the reveal classes from cards so their own hover lifts work again. */
  function settle(node) {
    if (node.querySelector(".line") || node.matches(".duo__stage")) return;
    setTimeout(() => node.classList.remove("reveal", "is-in"), REVEAL_CLEANUP_MS);
  }

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      revealObserver.unobserve(entry.target);
      settle(entry.target);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".reveal:not(.is-in)").forEach((node) => revealObserver.observe(node));

  // ---------- Parallax: positions cached, so scrolling never measures the page ----------
  const [lowDepth, highDepth] = OBJECT_DEPTH_RANGE;
  const layers = [
    ...[...document.querySelectorAll(".obj")].map((node) => ({
      node, depth: lowDepth + Math.random() * (highDepth - lowDepth), base: "-50% calc(-50% + ", center: 0,
    })),
    ...[...document.querySelectorAll("[data-depth]")].map((node) => ({
      node, depth: Number(node.dataset.depth) * 0.5, base: "0 calc(0px + ", center: 0,
    })),
  ];

  /** Layout position on the page, ignoring transforms (the drop-in animation and tilts). */
  function pageTop(node) {
    let top = 0;
    for (let el = node; el; el = el.offsetParent) top += el.offsetTop;
    return top;
  }

  function measure() {
    layers.forEach((layer) => {
      layer.center = pageTop(layer.node) + layer.node.offsetHeight / 2;
    });
  }

  function applyParallax(y, viewport) {
    const middle = y + viewport / 2;
    layers.forEach((layer) => {
      const distance = layer.center - middle;
      if (Math.abs(distance) > viewport / 2 + OFFSCREEN_MARGIN) return;
      layer.node.style.translate = `${layer.base}${(-distance * layer.depth).toFixed(2)}px)`;
    });

    const heroHeight = hero.offsetHeight;
    const t = Math.min(1, Math.max(0, y / heroHeight));
    heroCenter.style.transform = `translate3d(0, ${(t * heroHeight * HERO_DRIFT).toFixed(1)}px, 0) scale(${1 - t * HERO_SCALE_LOSS})`;
    heroCenter.style.opacity = String(Math.max(0, 1 - t * 1.4));
  }

  // ---------- Frame: everything that follows the scroll position ----------
  function render() {
    const y = window.scrollY;
    const viewport = window.innerHeight;
    if (!reduceMotion) applyParallax(y, viewport);
  }

  let framePending = false;
  function requestRender() {
    if (framePending) return;
    framePending = true;
    requestAnimationFrame(() => {
      framePending = false;
      render();
    });
  }

  // ---------- Eased wheel scrolling (mouse and trackpad only; touch stays native) ----------
  const smooth = { on: finePointer && !reduceMotion, target: window.scrollY, current: window.scrollY, running: false };
  const maxScroll = () => root.scrollHeight - window.innerHeight;
  const clamp = (value) => Math.min(maxScroll(), Math.max(0, value));

  function step() {
    smooth.current += (smooth.target - smooth.current) * SCROLL_EASE;
    if (Math.abs(smooth.target - smooth.current) < SCROLL_REST) smooth.current = smooth.target;
    window.scrollTo(0, smooth.current);
    render();
    if (smooth.current === smooth.target) {
      smooth.running = false;
      return;
    }
    requestAnimationFrame(step);
  }

  function glideTo(y) {
    smooth.target = clamp(y);
    if (smooth.running) return;
    smooth.running = true;
    smooth.current = window.scrollY;
    requestAnimationFrame(step);
  }

  /** A sideways scroller under the pointer keeps its own horizontal wheel movement. */
  function scrollsSideways(event) {
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) && !event.shiftKey) return false;
    return Boolean(event.target.closest(".strip__row, .skin-row"));
  }

  function onWheel(event) {
    if (event.ctrlKey || scrollsSideways(event)) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? LINE_HEIGHT_PX : event.deltaMode === 2 ? window.innerHeight : 1;
    const base = smooth.running ? smooth.target : window.scrollY;
    glideTo(base + event.deltaY * unit);
  }

  function onAnchorClick(event) {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute("href").slice(1);
    // A bare "#" is a placeholder (the App Store link until there is one): stay put.
    if (!id) {
      event.preventDefault();
      return;
    }
    const destination = document.getElementById(id);
    if (!destination) return;
    event.preventDefault();
    glideTo(destination.getBoundingClientRect().top + window.scrollY);
    history.replaceState(null, "", `#${id}`);
  }

  if (smooth.on) {
    // Native smooth-scroll would fight the per-frame positioning.
    root.style.scrollBehavior = "auto";
    window.addEventListener("wheel", onWheel, { passive: false });
    document.addEventListener("click", onAnchorClick);
  }

  // Keyboard, scrollbar and touch scrolling stay native; keep the glide in step with them.
  window.addEventListener("scroll", () => {
    if (!smooth.running) {
      smooth.target = window.scrollY;
      smooth.current = window.scrollY;
    }
    requestRender();
  }, { passive: true });

  window.addEventListener("resize", () => {
    measure();
    requestRender();
  });
  window.addEventListener("load", () => {
    measure();
    requestRender();
  });
  document.getElementById("skin-row").addEventListener("click", () => setTimeout(requestRender, 520));

  measure();
  render();

  // ---------- Compare: one gentle sweep when it first shows, so it reads as draggable ----------
  const range = document.getElementById("compare-range");
  const stage = document.getElementById("compare-stage");
  if (!range || !stage || reduceMotion) return;

  const SWEEP = [[0, 50], [900, 30], [1900, 70], [2800, 50]];
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function setRange(value) {
    range.value = String(value);
    range.dispatchEvent(new Event("input"));
  }

  function sweep() {
    const start = performance.now();
    let userTookOver = false;
    range.addEventListener("pointerdown", () => { userTookOver = true; }, { once: true });
    const tick = (now) => {
      if (userTookOver) return;
      // A frame's timestamp can be a touch earlier than `start`; never let time run negative.
      const t = Math.max(0, now - start);
      const next = Math.max(1, SWEEP.findIndex(([at]) => at > t));
      if (t >= SWEEP[SWEEP.length - 1][0]) return setRange(50);
      const [t0, v0] = SWEEP[next - 1];
      const [t1, v1] = SWEEP[next];
      setRange(v0 + (v1 - v0) * ease((t - t0) / (t1 - t0)));
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  const sweepObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    sweepObserver.disconnect();
    setTimeout(sweep, 700);
  }, { threshold: 0.6 });
  sweepObserver.observe(stage);
})();
