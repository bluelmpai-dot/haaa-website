/* Page behavior: splash color, skin compare, skins, dial tabs. Data mirrors the Swift sources. */
(function () {
  "use strict";

  const { Bot, Objects } = window;
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const COLORS = Object.freeze({
    teal: "#33ccb8", blue: "#61a3ff", purple: "#b894ff", pink: "#ff8fc7",
    red: "#ff6b57", orange: "#ff9938", yellow: "#ffd433", green: "#80d157",
  });
  const INK = "#121212";
  const CHALK = "#f5f5f5";
  const WHITE = [255, 255, 255];
  const BLACK = [0, 0, 0];

  // ---------- Splash: a random color, like the app's welcome screen ----------
  const colorNames = Object.keys(COLORS);
  // Blue and pink sit next to the hero and footer, so the page never starts or ends on a seamless edge.
  const HERO_CHOICES = colorNames.filter((name) => name !== "blue" && name !== "pink");
  const heroName = HERO_CHOICES[Math.floor(Math.random() * HERO_CHOICES.length)];
  const hero = COLORS[heroName];
  const others = colorNames.filter((name) => name !== heroName).map((name) => COLORS[name]);
  root.style.setProperty("--hero", hero);

  const HERO_LAYOUT = [
    ["ring", 9, 13, 1.05, -10], ["pill", 86, 11, 1, -15], ["heart", 63, 25, 0.95, 8],
    ["note", 28, 29, 0.85, -6], ["bolt", 97, 44, 0.85, 12], ["drop", 7, 53, 0.95, -8],
    ["sun", 17, 85, 1.05, 0], ["star", 62, 86, 1.15, 14], ["drop", 88, 73, 0.95, 10],
    ["moon", 99, 97, 1, -20], ["ball", 43, 6, 0.6, 0], ["ball", 40, 97, 0.75, 0],
    ["star", 2, 32, 0.55, -18], ["heart", 76, 50, 0.5, -12],
  ];
  Objects.scatter(document.getElementById("field"), HERO_LAYOUT, others);

  document.querySelectorAll("[data-object]").forEach((node) => {
    node.innerHTML = Objects.markup(node.dataset.object, CHALK);
  });
  Bot.renderAll(document);

  // ---------- Compare skins: drag to reveal Ink over Chalk ----------
  const compareStage = document.getElementById("compare-stage");
  const compareRange = document.getElementById("compare-range");
  const setCut = () => compareStage.style.setProperty("--cut", `${compareRange.value}%`);
  compareRange.addEventListener("input", setCut);
  setCut();

  // ---------- Skins (Habits/Views/Skin.swift, light palettes) ----------
  const SKINS = [
    { name: "Chalk", bg: CHALK, ink: INK, body: hero, eyes: INK },
    { name: "Ink", bg: INK, ink: CHALK, body: hero, eyes: INK },
    { name: "Flood", bg: hero, ink: Objects.mix(hero, BLACK, 0.73), body: INK, eyes: CHALK },
    { name: "Mono", bg: "#ffffff", ink: INK, body: INK, eyes: "#ffffff" },
    { name: "Peony", bg: "#f087ab", ink: "#471c1c", body: "#471c1c", eyes: "#f087ab" },
    { name: "Bee", bg: COLORS.yellow, ink: INK, body: INK, eyes: COLORS.yellow },
    { name: "Grape", bg: COLORS.purple, ink: INK, body: INK, eyes: COLORS.purple },
  ];
  const skinSection = document.getElementById("skins");
  const skinRow = document.getElementById("skin-row");

  function selectSkin(index) {
    const skin = SKINS[index];
    skinSection.style.setProperty("--skin-bg", skin.bg);
    skinSection.style.setProperty("--skin-ink", skin.ink);
    skinRow.querySelectorAll(".skin").forEach((button, i) => button.setAttribute("aria-selected", String(i === index)));
  }

  SKINS.forEach((skin, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "skin";
    button.setAttribute("role", "option");
    button.style.cssText = `--bg:${skin.bg};--fg:${skin.ink};--body:${skin.body};--eyes:${skin.eyes}`;
    const bot = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    bot.classList.add("bot");
    bot.setAttribute("aria-hidden", "true");
    Bot.setFace(bot, "happy");
    const label = document.createElement("span");
    label.textContent = skin.name;
    button.append(bot, label);
    button.addEventListener("click", () => selectSkin(index));
    skinRow.appendChild(button);
  });
  // Opens on Peony: a colored page, not white.
  selectSkin(SKINS.findIndex((skin) => skin.name === "Peony"));

  const SWAP_MS = 250;

  // ---------- iPhone Duo: fold and unfold ----------
  const duoStage = document.getElementById("duo-stage");
  const duoImg = document.getElementById("duo-open-img");
  const duoTabs = [...document.querySelectorAll("[data-duo]")];
  const DUO_ALT = {
    "duo-open-today": "Haaa across the open iPhone Duo inner screen: Read 20 minutes with a 3D book",
    "duo-open-build": "Open iPhone Duo: a 3D lighthouse at 57 of 60 days",
    "duo-open-year": "Open iPhone Duo: the year wheel with a 57 day streak",
  };
  Object.keys(DUO_ALT).forEach((name) => { new Image().src = `assets/screens/${name}.jpg`; });

  function showDuo(tab) {
    duoTabs.forEach((other) => {
      const isOn = other === tab;
      other.classList.toggle("is-on", isOn);
      other.setAttribute("aria-selected", String(isOn));
    });
    const view = tab.dataset.duo;
    const isOpen = view !== "closed";
    const wasOpen = duoStage.classList.contains("is-open");
    duoStage.classList.toggle("is-open", isOpen);
    if (!isOpen || duoImg.src.endsWith(`${view}.jpg`)) return;
    const apply = () => {
      duoImg.src = `assets/screens/${view}.jpg`;
      duoImg.alt = DUO_ALT[view];
      duoImg.classList.remove("is-swapping");
    };
    if (!wasOpen || reduceMotion) return apply();
    duoImg.classList.add("is-swapping");
    setTimeout(apply, SWAP_MS);
  }
  duoTabs.forEach((tab) => tab.addEventListener("click", () => showDuo(tab)));

  // ---------- Dial tabs: swap the real screenshot ----------
  const SHOT_ALT = {
    "today-ink": "Today: the Read habit done, with a purple 3D book",
    building: "Build: a 3D lighthouse, 14 of 60 days",
    year: "Year: every day on one wheel, a 14 day streak",
    customize: "Customize: a grid of icons and eight colors",
  };
  const dialImg = document.getElementById("dial-img");
  const dialNote = document.getElementById("dial-note");
  const tabs = [...document.querySelectorAll("[data-shot]")];

  // Warm the cache so swaps don't flash.
  Object.keys(SHOT_ALT).forEach((name) => { new Image().src = `assets/screens/${name}.jpg`; });

  function showShot(tab) {
    tabs.forEach((other) => {
      const isOn = other === tab;
      other.classList.toggle("is-on", isOn);
      other.setAttribute("aria-selected", String(isOn));
    });
    dialNote.textContent = tab.dataset.note;
    const name = tab.dataset.shot;
    const apply = () => {
      dialImg.src = `assets/screens/${name}.jpg`;
      dialImg.alt = SHOT_ALT[name];
      dialImg.classList.remove("is-swapping");
    };
    if (reduceMotion) return apply();
    dialImg.classList.add("is-swapping");
    setTimeout(apply, SWAP_MS);
  }
  tabs.forEach((tab) => tab.addEventListener("click", () => showShot(tab)));

  // ---------- Reveal on scroll ----------
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.15 });
  document.querySelectorAll(".reveal").forEach((node) => revealObserver.observe(node));

  // ---------- Footer: habit marquee ----------
  const FOOT_HABITS = [
    "Read 10 Pages", "Take a Walk", "Drink Water", "No Late Snacks",
    "Morning Run", "No Phone in Bed", "Meditate", "No Soda",
  ];
  const habitPalette = Object.values(COLORS);
  const track = document.getElementById("foot-track");
  const marqueeItems = [...FOOT_HABITS, ...FOOT_HABITS].map((name, i) => {
    const item = document.createElement("span");
    item.className = "foot__item";
    const dot = document.createElement("i");
    dot.style.setProperty("--c", habitPalette[i % habitPalette.length]);
    item.append(dot, name);
    return item;
  });
  track.replaceChildren(...marqueeItems);

  // ---------- Footer: the day bot peeks up and watches the pointer ----------
  const EYE_REACH_X = 46;
  const EYE_REACH_Y = 24;
  const SMILE_MS = 1400;
  const peek = document.getElementById("foot-peek");
  const footBot = document.getElementById("foot-bot");
  const footEyes = footBot.querySelector(".bot__eyes");
  let isSmiling = false;

  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    peek.classList.add("is-in");
    observer.disconnect();
  }, { threshold: 0.3 }).observe(peek);

  function lookAt(event) {
    const box = footBot.getBoundingClientRect();
    const dx = (event.clientX - (box.left + box.width / 2)) / (window.innerWidth / 2);
    const dy = (event.clientY - (box.top + box.height * 0.4)) / (window.innerHeight / 2);
    const clampUnit = (v) => Math.max(-1, Math.min(1, v));
    footEyes.style.transform = `translate(${(clampUnit(dx) * EYE_REACH_X).toFixed(1)}px, ${(clampUnit(dy) * EYE_REACH_Y).toFixed(1)}px)`;
  }

  function smile(on) {
    isSmiling = on;
    Bot.setFace(footBot, on ? "happy" : "open");
  }

  if (!reduceMotion) {
    document.querySelector(".foot").addEventListener("pointermove", lookAt);
  }
  footBot.addEventListener("pointerenter", () => smile(true));
  footBot.addEventListener("pointerleave", () => smile(false));
  footBot.addEventListener("click", () => {
    smile(true);
    setTimeout(() => { if (isSmiling) smile(false); }, SMILE_MS);
  });
})();
