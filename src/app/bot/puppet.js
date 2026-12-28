// The robot as a jointed pixel puppet. Head, torso, backpack and boots come from parts.png, one
// frame per angle; arms and legs are shaded live so they can reach anywhere. Units are his own
// pixels, y points down, and (0, 0) is the ground under him. He faces right; the caller flips him.
export const SIZE = 128, CX = 64, CY = 104

const ATLAS = { head: [0, 48, -100, 10, 17], front: [48, 48, -100, 10, 17], torso: [48, 22, -100, 10, 21], pack: [70, 22, -100, 10, 21], boot: [92, 18, -180, 15, 24] }
const OUT = [76, 70, 65], LIT = [108, 96, 88]
const NEAR = [[254, 247, 237], [246, 233, 219], [230, 215, 202], [213, 197, 183]]
const FAR = [[238, 225, 211], [230, 215, 202], [213, 197, 183], [190, 174, 161]]
// His one color, light to dark. The second is the main one; the chest light in parts.png matches it.
export const ACCENT = [[158, 214, 255], [88, 174, 246], [50, 132, 210], [36, 90, 148], [24, 58, 98]]
const EYES = { shut: ['###'], happy: ['.##.', '#..#', '#..#'], x: ['#.#', '.#.', '#.#'] }
// A boot seen from the front, toe toward you
const BOOT = ['..####..', '.#-mm=#.', '#--mm-=#', '#=-mm-=#', '#======#'], LEATHER = { '#': OUT, '=': LIT, '-': [136, 121, 111], m: [151, 135, 123] }
const mix = (a, b, t) => a + (b - a) * t
const rad = Math.PI / 180
export const turn = ([x, y], deg) => { const c = Math.cos(deg * rad), s = Math.sin(deg * rad); return [x * c - y * s, x * s + y * c] }
const plus = (a, b) => [a[0] + b[0], a[1] + b[1]]

// Two-bone reach from a to b. bend picks the side the joint folds to; the end stops at full stretch.
function reach(a, b, l1, l2, bend) {
  let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 0.001
  const m = Math.min(d, (l1 + l2) * 0.985); dx *= m / d; dy *= m / d; d = Math.max(m, Math.abs(l1 - l2) + 0.01)
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(l1 * l1 - k * k, 0)) * bend
  return [[a[0] + (dx * k + dy * h) / d, a[1] + (dy * k - dx * h) / d], [a[0] + dx, a[1] + dy]]
}

export class Puppet {
  constructor(image) {
    const c = document.createElement('canvas'); c.width = image.width; c.height = image.height
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0)
    this.atlas = g.getImageData(0, 0, c.width, c.height)
    this.canvas = document.createElement('canvas'); this.canvas.width = this.canvas.height = SIZE
    this.g = this.canvas.getContext('2d'); this.frame = this.g.createImageData(SIZE, SIZE); this.px = this.frame.data
  }
  dot(x, y, c) {
    x = Math.round(x) + CX; y = Math.round(y) + CY
    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return
    const i = (y * SIZE + x) * 4; this.px[i] = c[0]; this.px[i + 1] = c[1]; this.px[i + 2] = c[2]; this.px[i + 3] = 255
  }
  part(name, at, deg, flip = 1, from = 0) {
    const [top, n, a0, step, count] = ATLAS[name], src = this.atlas, wrap = name === 'boot'
    let k = Math.round((deg - a0) / step); k = wrap ? ((k % count) + count) % count : Math.max(0, Math.min(count - 1, k))
    const ox = Math.round(at[0]), oy = Math.round(at[1])
    for (let j = from; j < n; j++) for (let i = 0; i < n; i++) {
      const s = ((top + j) * src.width + k * n + i) * 4
      if (src.data[s + 3]) this.dot(ox + (i - n / 2) * flip - (flip < 0 ? 1 : 0), oy + j - n / 2, [src.data[s], src.data[s + 1], src.data[s + 2]])
    }
    return a0 + k * step
  }
  // A tapered, outlined, softly lit limb through the given points, each [x, y, radius]
  limb(points, ramp, fade = 0) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
    for (const [x, y, r] of points) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r) }
    for (let y = Math.floor(y0); y <= y1 + 1; y++) for (let x = Math.floor(x0); x <= x1 + 1; x++) {
      let best = 9, nx = 0, ny = 0, along = 0
      for (let i = 0; i < Math.max(points.length - 1, 1); i++) {
        const [ax, ay, ar] = points[i], [bx, by, br] = points[i + 1] || points[i], ux = bx - ax, uy = by - ay
        const t = Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1))), qx = x - ax - ux * t, qy = y - ay - uy * t, r = ar + (br - ar) * t, d = Math.hypot(qx, qy) - r
        if (d < best) { best = d; nx = qx / r; ny = qy / r; along = (i + t) / Math.max(points.length - 1, 1) }
      }
      if (best > 0) continue
      const light = nx * 0.35 - ny * 0.9
      this.dot(x, y, best > -0.92 ? (light > 0.72 ? LIT : OUT) : ramp[light - along * fade > -0.08 ? 0 : light - along * fade > -0.3 ? 1 : light - along * fade > -0.52 ? 2 : 3])
    }
  }
  arm(shoulder, hand, bend, ramp) {
    // Up close the arm foreshortens rather than sticking an elbow out
    const l = Math.max(2.4, Math.min(5.9, Math.hypot(hand[0] - shoulder[0], hand[1] - shoulder[1]) * 0.54)), [elbow, end] = reach(shoulder, hand, l, l, bend)
    const s = shoulder.map(Math.round), h = end.map(Math.round), e = elbow.map((v) => Math.round(v * 2) / 2)
    if (l > 3.4) this.limb([[...e, 2.9], [...h, 2.6]], ramp)
    this.limb([[...s, 3.2], [s[0] + (e[0] - s[0]) * 0.45, s[1] + (e[1] - s[1]) * 0.45 + 0.6, 3.2]], ramp)
    this.limb([[...h, 3.2]], ramp)
    return h
  }
  leg(hip, foot, ramp, front) {
    const l = Math.max(3.5, Math.min(4.4, Math.hypot(foot[0] - hip[0], foot[1] - hip[1]) * 0.53)), [knee, end] = reach(hip, foot, l, l, 1)
    this.limb([[...hip, 3.7], [...knee, 3.5], [...end, 3]], ramp, 0.55)
    if (front) BOOT.forEach((row, j) => [...row].forEach((c, i) => LEATHER[c] && this.dot(Math.round(end[0]) + i - 4, Math.round(end[1]) + j - 1, LEATHER[c])))
    else this.part('boot', end, foot[2] || 0)
    return end
  }
  // p: hip [x, y], lean, head (degrees), face, gaze [x, y], look (-1 looks back), near/far hands and feet.
  // side and headSide: 1 is how he usually stands, 0 is square on to us, as he passes through when he turns.
  draw(p) {
    this.px.fill(0)
    const at = (x, y) => plus(p.hip, turn([x, y], p.lean)), s = p.spread ?? 3.7, side = p.side ?? 1, square = side < 0.45
    const neck = at(-2.1 * side, -13), nearArm = at(mix(-5.6, -3.6, side), -8.6), farArm = at(mix(5.6, 4.2, side), -9), out = {}
    this.leg(at(s, 0), p.farFoot, FAR, square)
    this.part('pack', plus(at((-9 + (p.squash || 0)) * side, -5.2), [p.shake || 0, 0]), p.lean)
    out.far = this.arm(farArm, p.farHand, p.farBend ?? -1, FAR)
    this.leg(at(-s, 0), p.nearFoot, NEAR, square)
    this.part('torso', at(0.9 * side, -5.2), p.lean)
    this.limb([[...at(mix(-4.5, -6, side), -12.6), 1.4], [...at(mix(4.5, 3, side), -12.8), 1.4]], [OUT, OUT, OUT, OUT])
    const facing = (p.headSide ?? 1) < 0.5, look = p.look ?? 1, a = facing ? this.part('front', neck, 0) : this.part('head', neck, p.head, look), H = (x, y) => { const v = turn([x, y], a); return plus([Math.round(neck[0]), Math.round(neck[1])], [v[0] * look, v[1]]) }
    // antenna, with a little lag
    const lag = p.lag || 0, [ax, ay] = facing ? [0, -21.4] : [-7.2, -18], b0 = H(ax, ay), b1 = H(ax - (facing ? 0 : 1) - lag * 0.5, ay - 2.4), tip = H(ax - (facing ? 0 : 2) - lag, ay - 5 + (facing ? 1 : 0))
    this.limb([[...b0, 1], [...b1, 0.9], [...tip, 0.9]], [OUT, OUT, OUT, OUT])
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 2; i++) this.dot(tip[0] + i, tip[1] + j, ACCENT[i < 0 ? (j > 0 ? 4 : 3) : j > 0 ? 2 : 1])
    // eyes: pills follow the head's tilt, the other shapes stay upright so they read cleanly; the lightest shade glows on the dark visor
    const eye = EYES[p.face], gaze = p.gaze || [0, 0]
    for (const [ex, ey] of facing ? [[-4, -9.6], [3, -9.6]] : [[5, -9.3], [9.8, -9.9]]) {
      const cx = ex + gaze[0], cy = ey + gaze[1], c = H(cx, cy), h = p.face === 'wide' ? 3.4 : p.face === 'half' ? 1 : 2.5
      if (eye) eye.forEach((row, j) => [...row].forEach((v, i) => v === '#' && this.dot(Math.floor(c[0] - eye[0].length / 2 + 0.5) + i, Math.floor(c[1] - eye.length / 2 + 0.5) + j, ACCENT[0])))
      else {
        const u = H(cx, cy - h), v = H(cx, cy + h), n = Math.round(Math.max(Math.abs(u[0] - v[0]), Math.abs(u[1] - v[1]))) || 1, tall = Math.abs(u[1] - v[1]) >= Math.abs(u[0] - v[0])
        for (let i = 0; i <= n; i++) { const x = u[0] + ((v[0] - u[0]) * i) / n, y = u[1] + ((v[1] - u[1]) * i) / n; this.dot(x, y, ACCENT[0]); this.dot(x + (tall ? 1 : 0), y + (tall ? 0 : 1), ACCENT[0]); if (p.face === 'wide') this.dot(x - (tall ? 1 : 0), y - (tall ? 0 : 1), ACCENT[0]) }
      }
    }
    if (p.between) p.between(this)
    out.near = this.arm(nearArm, p.nearHand, p.nearBend ?? -1, NEAR)
    // his hand is inside the backpack: the front of it covers the hand
    if (p.inPack) this.part('pack', plus(at(-9, -5.2), [p.shake || 0, 0]), p.lean, 1, 10)
    this.g.putImageData(this.frame, 0, 0)
    return out
  }
}
export const STAND = { hip: [0.8, -10.2], lean: 0, head: 0, face: 'open', nearFoot: [-7, -3.65, 0], farFoot: [4, -3.65, 0], nearHand: [2, -14], farHand: [15, -22] }
