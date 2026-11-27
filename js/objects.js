/* Chunky clay objects, the web cousin of the splash screen's 3D field (Habits/Views/SplashField.swift). */
(function () {
  "use strict";

  const WHITE = [255, 255, 255];
  const BLACK = [0, 0, 0];
  let gradientCount = 0;

  function toRgb(hex) {
    const value = hex.replace("#", "");
    return [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16));
  }

  function mix(hex, target, amount) {
    const rgb = toRgb(hex).map((c, i) => Math.round(c + (target[i] - c) * amount));
    return `rgb(${rgb.join(",")})`;
  }

  /** A light-from-top-left radial fill, so flat shapes read as solid. */
  function clay(color) {
    gradientCount += 1;
    const id = `clay-${gradientCount}`;
    const defs = `<defs><radialGradient id="${id}" cx="34%" cy="28%" r="80%">
      <stop offset="0" stop-color="${mix(color, WHITE, 0.5)}"/>
      <stop offset="0.45" stop-color="${color}"/>
      <stop offset="1" stop-color="${mix(color, BLACK, 0.28)}"/>
    </radialGradient></defs>`;
    return { defs, fill: `url(#${id})`, light: mix(color, WHITE, 0.65), dark: mix(color, BLACK, 0.3) };
  }

  const gloss = (cx, cy, rx, ry) =>
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" opacity="0.42" transform="rotate(-30 ${cx} ${cy})"/>`;

  function starPoints() {
    const points = [];
    for (let i = 0; i < 10; i += 1) {
      const radius = i % 2 === 0 ? 82 : 38;
      const angle = (Math.PI / 5) * i - Math.PI / 2;
      points.push(`${(100 + radius * Math.cos(angle)).toFixed(1)},${(106 + radius * Math.sin(angle)).toFixed(1)}`);
    }
    return points.join(" ");
  }
  const STAR = starPoints();

  const SHAPES = {
    ball: (c) => `<circle cx="100" cy="100" r="80" fill="${c.fill}"/>${gloss(70, 66, 22, 12)}`,
    drop: (c) => `<path d="M100 12C132 66 166 98 166 132a66 66 0 0 1-132 0c0-34 34-66 66-120z" fill="${c.fill}"/>${gloss(78, 112, 10, 22)}`,
    heart: (c) => `<path d="M100 178C42 134 14 98 14 64a44 44 0 0 1 86-14 44 44 0 0 1 86 14c0 34-28 70-86 114z" fill="${c.fill}"/>${gloss(52, 60, 18, 10)}`,
    star: (c) => `<polygon points="${STAR}" fill="${c.fill}" stroke="${c.fill}" stroke-width="26" stroke-linejoin="round"/>${gloss(84, 70, 12, 8)}`,
    ring: (c) => `<circle cx="100" cy="100" r="62" fill="none" stroke="${c.fill}" stroke-width="36"/><path d="M52 70a62 62 0 0 1 40-30" stroke="#fff" stroke-opacity="0.45" stroke-width="10" stroke-linecap="round" fill="none"/>`,
    moon: (c) => `<path d="M128 18a86 86 0 1 0 56 132A72 72 0 1 1 128 18z" fill="${c.fill}"/>${gloss(48, 88, 10, 24)}`,
    pill: (c) => `<g transform="rotate(-38 100 100)"><rect x="24" y="66" width="152" height="68" rx="34" fill="${c.light}"/>
      <path d="M100 66H58a34 34 0 0 0 0 68h42z" fill="${c.fill}"/>${gloss(58, 84, 16, 6)}</g>`,
    sun: (c) => {
      const rays = Array.from({ length: 8 }, (_, i) => {
        const a = (Math.PI / 4) * i;
        const p = (r) => `${(100 + r * Math.cos(a)).toFixed(1)} ${(100 + r * Math.sin(a)).toFixed(1)}`;
        return `M${p(70)}L${p(92)}`;
      }).join("");
      return `<path d="${rays}" stroke="${c.fill}" stroke-width="18" stroke-linecap="round"/><circle cx="100" cy="100" r="50" fill="${c.fill}"/>${gloss(82, 80, 14, 8)}`;
    },
    bolt: (c) => `<polygon points="112,14 42,116 96,116 82,186 160,82 106,82" fill="${c.fill}" stroke="${c.fill}" stroke-width="14" stroke-linejoin="round"/>`,
    note: (c) => `<path d="M104 152V40c22 4 46 18 50 48" stroke="${c.dark}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <ellipse cx="72" cy="152" rx="40" ry="32" fill="${c.fill}" transform="rotate(-18 72 152)"/>${gloss(58, 140, 12, 6)}`,
  };

  /** Returns the markup for one object. Unknown types fall back to a ball. */
  function markup(type, color) {
    const shape = SHAPES[type] || SHAPES.ball;
    const c = clay(color);
    return `<svg viewBox="0 0 200 200" aria-hidden="true">${c.defs}${shape(c)}</svg>`;
  }

  /** Scatters objects across a field. `layout` items are [type, x%, y%, size factor, rotation]. */
  function scatter(field, layout, colors) {
    const fragment = document.createDocumentFragment();
    layout.forEach(([type, x, y, k, r], i) => {
      const node = document.createElement("div");
      node.className = "obj";
      node.style.setProperty("--x", `${x}%`);
      node.style.setProperty("--y", `${y}%`);
      node.style.setProperty("--s", `calc(${k} * clamp(84px, 15vmax, 280px))`);
      node.style.setProperty("--r", `${r}deg`);
      node.style.setProperty("--d", `${(0.05 * i + Math.random() * 0.25).toFixed(2)}s`);
      node.style.setProperty("--t", `${(5 + Math.random() * 4).toFixed(1)}s`);
      node.innerHTML = markup(type, colors[i % colors.length]);
      fragment.appendChild(node);
    });
    field.replaceChildren(fragment);
  }

  window.Objects = Object.freeze({ markup, scatter, mix });
})();
