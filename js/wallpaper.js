/* Wallpaper maker: draws a HAAA-style wallpaper (clay objects + big raised letters) on a canvas and downloads it as a PNG. */
(function () {
  "use strict";

  const { Objects } = window;
  if (!Objects) {
    console.error("objects.js did not load, so the wallpaper maker can't draw.");
    return;
  }

  // ---------- Options ----------
  const COLORS = [
    ["Teal", "#33ccb8"], ["Blue", "#61a3ff"], ["Purple", "#b894ff"], ["Pink", "#ff8fc7"],
    ["Red", "#ff6b57"], ["Orange", "#ff9938"], ["Yellow", "#ffd433"], ["Green", "#80d157"],
  ]
  const SIZES = {
    phone: [["iPhone Pro Max", 1320, 2868], ["iPhone Pro", 1206, 2622], ["iPhone", 1179, 2556], ["Android", 1080, 2400]],
    tablet: [["iPad Pro 13″", 2064, 2752], ["iPad Pro 11″", 1668, 2420], ["iPad mini", 1488, 2266], ["iPad, landscape", 2752, 2064]],
    desktop: [["4K", 3840, 2160], ["MacBook Pro", 3024, 1964], ["QHD", 2560, 1440], ["Full HD", 1920, 1080]],
  }
  // The opening screen's layout: [type, x%, y%, size, rotation°].
  const BASE_LAYOUT = [
    ["ring", 9, 13, 1.05, -10], ["pill", 86, 11, 1, -15], ["heart", 63, 25, 0.95, 8], ["note", 28, 29, 0.85, -6],
    ["bolt", 97, 44, 0.85, 12], ["drop", 7, 53, 0.95, -8], ["sun", 17, 85, 1.05, 0], ["star", 62, 86, 1.15, 14],
    ["drop", 88, 73, 0.95, 10], ["moon", 99, 97, 1, -20], ["ball", 43, 6, 0.6, 0], ["ball", 40, 97, 0.75, 0],
    ["star", 2, 32, 0.55, -18], ["heart", 76, 50, 0.5, -12],
  ]
  const TYPES = ["ball", "drop", "heart", "star", "ring", "moon", "pill", "sun", "bolt", "note"]
  const MAX_TEXT = 12
  const OBJECT_UNIT = 0.15
  const PREVIEW_MAX_SIDE = 1100
  const STORE_KEY = "haaa-wallpaper"
  const INK_PRESETS = Object.freeze({ dark: "#2c2c2c", light: "#f5f5f5" })
  /** How dark the letters' sides are relative to their face, and how much deeper layers darken. */
  const SIDE_SHADE = 0.66
  const DEPTH_FADE = 0.3
  const inkHex = (ink) => INK_PRESETS[ink] || ink
  /** Font size used only to measure a word's proportions. */
  const REFERENCE_SIZE = 100

  const DEFAULTS = Object.freeze({ device: "phone", size: 1, text: "HAAA", color: "#33ccb8", ink: "dark", objects: true, amount: 14, scale: 100, seed: 0 })

  // ---------- Elements ----------
  const $ = (id) => document.getElementById(id)
  const form = $("wp-form")
  const sizeSelect = $("wp-size")
  const textInput = $("wp-text")
  const swatches = $("wp-swatches")
  const colorInput = $("wp-color")
  const inkInput = $("wp-ink")
  const objectsInput = $("wp-objects")
  const amountInput = $("wp-amount")
  const scaleInput = $("wp-scale")
  const canvas = $("wp-canvas")
  const device = $("wp-device")
  const dims = $("wp-dims")
  const status = $("wp-status")

  // ---------- State (validated, never mutated in place) ----------
  const isHex = (v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)
  const cleanText = (v) => String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, "").slice(0, MAX_TEXT)
  const clampInt = (v, lo, hi, fallback) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Math.round(Number(v)))) : fallback)

  function validate(raw) {
    const s = raw && typeof raw === "object" ? raw : {}
    const device = SIZES[s.device] ? s.device : DEFAULTS.device
    return Object.freeze({
      device,
      size: clampInt(s.size, 0, SIZES[device].length - 1, 0),
      text: typeof s.text === "string" ? cleanText(s.text) : DEFAULTS.text,
      color: isHex(s.color) ? s.color.toLowerCase() : DEFAULTS.color,
      ink: s.ink === "light" || s.ink === "dark" ? s.ink : isHex(s.ink) ? s.ink.toLowerCase() : "dark",
      objects: typeof s.objects === "boolean" ? s.objects : DEFAULTS.objects,
      amount: clampInt(s.amount, 4, 24, DEFAULTS.amount),
      scale: clampInt(s.scale, 60, 140, DEFAULTS.scale),
      seed: clampInt(s.seed, 0, 2 ** 31 - 1, 0),
    })
  }

  function load() {
    try {
      return validate(JSON.parse(localStorage.getItem(STORE_KEY) || "null") || DEFAULTS)
    } catch {
      return validate(DEFAULTS)
    }
  }

  function save(s) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(s)) } catch { /* Private mode: settings just won't be remembered. */ }
  }

  let state = load()
  const update = (change) => {
    state = validate({ ...state, ...change })
    save(state)
    syncControls()
    requestDraw()
  }

  // ---------- Layout ----------
  /** Small seeded random generator, so a shuffle can be reproduced and remembered. */
  function rng(seed) {
    let a = seed >>> 0
    return () => {
      a = (a + 0x6d2b79f5) >>> 0
      let t = Math.imul(a ^ (a >>> 15), 1 | a)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }

  function layout(s) {
    const r = rng(s.seed || 1)
    const palette = COLORS.map(([, c]) => c).filter((c) => c !== s.color)
    const offset = s.seed ? Math.floor(r() * palette.length) : 0
    return Array.from({ length: s.amount }, (_, i) => {
      const base = BASE_LAYOUT[i]
      if (base && s.seed === 0) return { type: base[0], x: base[1], y: base[2], k: base[3], rot: base[4], color: palette[i % palette.length] }
      const jitter = (v) => v + (r() - 0.5) * 10
      return {
        type: TYPES[Math.floor(r() * TYPES.length)],
        x: base ? jitter(base[1]) : r() * 100,
        y: base ? jitter(base[2]) : r() * 100,
        k: base ? base[3] : 0.45 + r() * 0.6,
        rot: (r() - 0.5) * 40,
        color: palette[(i + offset) % palette.length],
      }
    })
  }

  // ---------- Object images (SVG markup from objects.js, cached per shape and color) ----------
  const images = new Map()
  function objectImage(type, color) {
    const key = `${type}|${color}`
    if (!images.has(key)) {
      const markup = Objects.markup(type, color).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" ')
      const img = new Image()
      const ready = new Promise((resolve) => {
        img.onload = () => resolve(img)
        img.onerror = () => { console.error(`Could not draw the ${type} object.`); resolve(null) }
      })
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`
      images.set(key, ready)
    }
    return images.get(key)
  }

  // ---------- Drawing ----------
  async function draw(ctx, W, H, s) {
    ctx.save()
    ctx.fillStyle = s.color
    ctx.fillRect(0, 0, W, H)

    if (s.objects) {
      const unit = OBJECT_UNIT * Math.max(W, H) * (s.scale / 100)
      const items = layout(s)
      const imgs = await Promise.all(items.map((it) => objectImage(it.type, it.color)))
      items.forEach((it, i) => {
        const img = imgs[i]
        if (!img) return
        const size = it.k * unit
        ctx.save()
        ctx.translate((it.x / 100) * W, (it.y / 100) * H)
        ctx.rotate((it.rot * Math.PI) / 180)
        ctx.shadowColor = "rgba(0, 0, 0, 0.16)"
        ctx.shadowBlur = size * 0.11
        ctx.shadowOffsetY = size * 0.11
        ctx.drawImage(img, -size / 2, -size / 2, size, size)
        ctx.restore()
      })
    }

    drawWord(ctx, W, H, s)
    ctx.restore()
  }

  /** The big raised letters: a stack of darker layers for depth, a soft drop shadow, then the face. */
  function drawWord(ctx, W, H, s) {
    const word = s.text.trim().toUpperCase()
    if (!word) return
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    const size = fitWord(ctx, word, W, H)
    ctx.font = `${size}px Anton, Impact, sans-serif`

    const face = inkHex(s.ink)
    // The sides are the face color pushed toward black, so any color reads as solid 3D.
    const rgb = [1, 3, 5].map((i) => parseInt(face.slice(i, i + 2), 16))
    const side = rgb.map((c) => Math.round(c * SIDE_SHADE))
    const x = W / 2
    const y = H / 2
    const depth = Math.max(4, Math.round(size * 0.028))

    const fillAt = (dx, dy) => ctx.fillText(word, x + dx, y + dy)

    ctx.save()
    ctx.shadowColor = "rgba(0, 0, 0, 0.25)"
    ctx.shadowBlur = size * 0.09
    ctx.shadowOffsetX = size * 0.03
    ctx.shadowOffsetY = size * 0.055
    ctx.fillStyle = `rgb(${side.join(",")})`
    fillAt(depth, depth)
    ctx.restore()

    for (let i = depth; i >= 1; i -= 1) {
      const shade = side.map((c) => Math.round(c * (1 - (i / depth) * DEPTH_FADE)))
      ctx.fillStyle = `rgb(${shade.join(",")})`
      fillAt(i, i)
    }
    ctx.fillStyle = face
    fillAt(0, 0)
  }

  /** The biggest letter size that keeps the word inside the screen. */
  function fitWord(ctx, word, W, H) {
    ctx.font = `${REFERENCE_SIZE}px Anton, Impact, sans-serif`
    const widthPerSize = ctx.measureText(word).width / REFERENCE_SIZE
    return Math.min(H * 0.42, W * 0.62, (W * 0.84) / widthPerSize)
  }

  // ---------- Preview ----------
  const currentSize = () => SIZES[state.device][state.size]
  let drawToken = 0
  let framePending = false

  function requestDraw() {
    if (framePending) return
    framePending = true
    requestAnimationFrame(async () => {
      framePending = false
      const token = ++drawToken
      const [, W, H] = currentSize()
      const scale = Math.min(1, PREVIEW_MAX_SIDE / Math.max(W, H))
      const off = document.createElement("canvas")
      off.width = Math.round(W * scale)
      off.height = Math.round(H * scale)
      const ctx = off.getContext("2d")
      ctx.scale(scale, scale)
      await draw(ctx, W, H, state)
      if (token !== drawToken) return
      canvas.width = off.width
      canvas.height = off.height
      canvas.getContext("2d").drawImage(off, 0, 0)
      canvas.style.aspectRatio = `${W} / ${H}`
      device.dataset.device = W > H ? (state.device === "phone" ? "phone" : state.device === "tablet" ? "tablet-land" : "desktop") : state.device
      dims.textContent = `${currentSize()[0]} · ${W} × ${H} px`
      canvas.setAttribute("aria-label", `Preview: “${state.text || "no text"}” on ${state.color}, ${W} by ${H} pixels`)
    })
  }

  // ---------- Download ----------
  async function download() {
    const [name, W, H] = currentSize()
    const button = $("wp-download")
    button.disabled = true
    status.textContent = "Drawing your wallpaper…"
    try {
      const full = document.createElement("canvas")
      full.width = W
      full.height = H
      await draw(full.getContext("2d"), W, H, state)
      const blob = await new Promise((resolve, reject) => full.toBlob((b) => (b ? resolve(b) : reject(new Error("empty image"))), "image/png"))
      const slug = (state.text.trim() || "haaa").toLowerCase().replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "haaa"
      const link = document.createElement("a")
      link.href = URL.createObjectURL(blob)
      link.download = `${slug}-wallpaper-${W}x${H}.png`
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(link.href), 10000)
      status.textContent = `Saved for ${name} (${W} × ${H}).`
    } catch (error) {
      console.error("Wallpaper download failed:", error)
      status.textContent = "Sorry, that didn't work. Try a smaller screen size or another browser."
    } finally {
      button.disabled = false
    }
  }

  // ---------- Controls ----------
  COLORS.forEach(([name, hex]) => {
    const b = document.createElement("button")
    b.type = "button"
    b.className = "wp__swatch"
    b.style.setProperty("--c", hex)
    b.dataset.color = hex
    b.setAttribute("role", "radio")
    b.setAttribute("aria-label", name)
    b.addEventListener("click", () => update({ color: hex }))
    swatches.appendChild(b)
  })

  function fillSizes() {
    sizeSelect.replaceChildren(...SIZES[state.device].map(([name, W, H], i) => {
      const o = document.createElement("option")
      o.value = String(i)
      o.textContent = `${name} · ${W} × ${H}`
      return o
    }))
  }

  function syncControls() {
    form.querySelectorAll('input[name="device"]').forEach((r) => { r.checked = r.value === state.device })
    form.querySelectorAll('input[name="ink"]').forEach((r) => { r.checked = r.value === state.ink })
    inkInput.value = inkHex(state.ink)
    if (sizeSelect.dataset.device !== state.device) { fillSizes(); sizeSelect.dataset.device = state.device }
    sizeSelect.value = String(state.size)
    if (document.activeElement !== textInput) textInput.value = state.text
    swatches.querySelectorAll(".wp__swatch").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.color === state.color)))
    colorInput.value = state.color
    // The stage behind the preview takes on the wallpaper color.
    document.body.style.setProperty("--wp-bg", state.color)
    objectsInput.checked = state.objects
    amountInput.value = String(state.amount)
    scaleInput.value = String(state.scale)
    amountInput.disabled = scaleInput.disabled = !state.objects
  }

  form.addEventListener("change", (e) => {
    if (e.target.name === "device") update({ device: e.target.value, size: e.target.value === "desktop" ? 0 : 1 })
    if (e.target.name === "ink") update({ ink: e.target.value })
  })
  sizeSelect.addEventListener("change", () => update({ size: Number(sizeSelect.value) }))
  textInput.addEventListener("input", () => update({ text: textInput.value }))
  colorInput.addEventListener("input", () => update({ color: colorInput.value }))
  inkInput.addEventListener("input", () => update({ ink: inkInput.value }))
  objectsInput.addEventListener("change", () => update({ objects: objectsInput.checked }))
  amountInput.addEventListener("input", () => update({ amount: Number(amountInput.value) }))
  scaleInput.addEventListener("input", () => update({ scale: Number(scaleInput.value) }))
  $("wp-shuffle").addEventListener("click", () => update({ seed: 1 + Math.floor(Math.random() * 2147483000) }))
  $("wp-download").addEventListener("click", download)
  form.addEventListener("submit", (e) => e.preventDefault())

  syncControls()
  requestDraw()
  // Redraw once Anton has loaded, so the letters aren't drawn in a fallback font.
  if (document.fonts && document.fonts.load) {
    document.fonts.load('200px "Anton"').then(requestDraw).catch(() => console.warn("Anton didn't load; using a fallback font."))
  }
})();
