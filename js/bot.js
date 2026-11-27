/* The day bot: a calendar day with two pegs for antennas and two strokes for eyes.
   Coordinates are on a 1024-point square and match Shared/Mascot.swift and Shared/MascotFace.swift. */
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const VIEW_BOX = "132 116 760 780";
  const LEFT_X = 408;
  const RIGHT_X = 616;

  const line = (x1, y1, x2, y2) => `M${x1} ${y1}L${x2} ${y2}`;
  const pair = (eye) => `${eye(LEFT_X)} ${eye(RIGHT_X)}`;

  /** Happy arches, the `live(joy: 1)` face. */
  const happyEye = (x) => {
    const middle = x + (x < 512 ? -18 : 18);
    const base = 547;
    const top = 439;
    const left = middle - 56;
    const right = middle + 56;
    return `M${left} ${base}C${left} ${top} ${right} ${top} ${right} ${base}`;
  };

  /** Each face: eye path, stroke width, body stretch and lean in degrees. */
  const FACES = Object.freeze({
    open: { eyes: pair((x) => line(x, 464, x, 576)), width: 88, stretch: 1, lean: 0 },
    sleepy: { eyes: pair((x) => line(x - 56, 570, x + 56, 570)), width: 56, stretch: 0.9, lean: 0 },
    eager: { eyes: pair((x) => line(x, 420, x, 540)), width: 88, stretch: 1.04, lean: 0 },
    doubtful: { eyes: pair((x) => line(x + 46, 486, x + 46, 554)), width: 88, stretch: 1, lean: -5 },
    worried: {
      eyes: pair((x) => {
        const inward = x < 512 ? 22 : -22;
        return line(x + inward, 500, x - inward, 586);
      }),
      width: 88, stretch: 0.94, lean: 0,
    },
    panicked: { eyes: pair((x) => line(x, 478, x, 480)), width: 108, stretch: 1.04, lean: 3 },
    happy: { eyes: pair(happyEye), width: 54, stretch: 1, lean: -6 },
    dozing: { eyes: pair((x) => `M${x - 60} 540C${x - 52} 610 ${x + 52} 610 ${x + 60} 540`), width: 56, stretch: 0.9, lean: 0 },
  });

  function element(name, attributes) {
    const node = document.createElementNS(SVG_NS, name);
    Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, String(value)));
    return node;
  }

  /** Draws the body once; later calls only change the face. */
  function build(svg) {
    svg.setAttribute("viewBox", VIEW_BOX);
    const pose = element("g", { class: "bot__pose" });
    [326, 618].forEach((x) => pose.appendChild(element("rect", { class: "bot__body", x, y: 136, width: 80, height: 180, rx: 40 })));
    pose.appendChild(element("rect", { class: "bot__body", x: 182, y: 206, width: 660, height: 640, rx: 210 }));
    const blink = element("g", { class: "bot__blink" });
    blink.appendChild(element("path", { class: "bot__eyes" }));
    pose.appendChild(blink);
    svg.appendChild(pose);
  }

  function setFace(svg, faceName) {
    const face = FACES[faceName];
    if (!face) {
      console.warn(`Unknown bot face "${faceName}"`);
      return;
    }
    if (!svg.querySelector(".bot__pose")) build(svg);
    const eyes = svg.querySelector(".bot__eyes");
    eyes.setAttribute("d", face.eyes);
    eyes.setAttribute("stroke-width", String(face.width));
    svg.querySelector(".bot__pose").style.transform =
      `rotate(${face.lean}deg) scale(${2 - face.stretch}, ${face.stretch})`;
    svg.dataset.face = faceName;
  }

  function renderAll(root) {
    root.querySelectorAll("[data-bot]").forEach((svg) => setFace(svg, svg.dataset.face || "open"));
  }

  window.Bot = Object.freeze({ FACES, setFace, renderAll });
})();
