// A kite on a string. The breeze holds it to his right: it stretches out low when he walks away from it
// and floats up high when he walks toward it. Two ribbons stream behind it. Same pixels as the robot, y points down.
import { ACCENT } from './puppet'
const LINE = 'rgb(92,84,78)', AIR = [186, 197, 211]
export const SIZE = 1.9
// Its corners around its middle, clockwise from the nose, and how far up its spine the crossbar sits
const RIM = [[0, -8.6], [6.9, -2.4], [0, 9.2], [-6.9, -2.4]], BAR = -2.4, FOOT = 9.2

const chain = (n, x, y) => Array.from({ length: n }, () => ({ x, y, px: x, py: y }))
// Verlet step for a hanging chain. ax, ay is its pull; follow is how much the air carries it. air is [x, y, ripple along the chain].
function swing(points, dt, gap, pins, ay, air, follow) {
  for (const [i, p] of points.entries()) {
    if (pins[i]) { p.px = p.x; p.py = p.y; p.x = pins[i][0]; p.y = pins[i][1]; continue }
    const vx = (p.x - p.px) / dt, vy = (p.y - p.py) / dt, breeze = air[0] + (air[2]?.(i) || 0)
    p.px = p.x; p.py = p.y
    p.x += (vx + (breeze - vx) * follow * dt) * dt; p.y += (vy + (ay + (air[1] - vy) * follow) * dt) * dt
  }
  for (let k = 0; k < 12; k++) for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.001
    if (d <= gap) continue
    const f = (d - gap) / d, pa = pins[i - 1], pb = pins[i], wa = pa ? 0 : pb ? 1 : 0.5, wb = pb ? 0 : pa ? 1 : 0.5
    a.x += dx * f * wa; a.y += dy * f * wa; b.x -= dx * f * wb; b.y -= dy * f * wb
  }
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const smooth = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v) }

// The wind, about 1. Gusts and lulls come and go without repeating.
export const wind = (t) => 1 + 0.24 * Math.sin(t * 0.47) + 0.16 * Math.sin(t * 0.83 + 1) + 0.09 * Math.sin(t * 1.61 + 2)

export class Kite {
  constructor(x, y) {
    Object.assign(this, { x, y, vx: 0, vy: 0, tilt: 0, shown: 0, spin: 0, air: [0, 60], open: 0, held: true, size: SIZE, far: 1, edge: 1e9, ground: 1e9, length: 8, reel: 8, sag: 0, aim: 0.48, angle: 0, turn: 0, t: 0, wide: 1 })
    this.string = chain(13, x, y)
  }
  // Sends it up on the line from wherever it is. angle is where it hangs around his hand, 0 being straight up.
  launch(reel, hand) {
    this.held = false; this.open = 1; this.size = SIZE; this.reel = reel; this.pay = 62; this.hand = hand
    const dx = this.x - hand[0], dy = hand[1] - this.y
    this.length = Math.max(6, Math.hypot(dx, dy)); this.angle = Math.atan2(dx, dy); this.turn = 0
  }
  letGo() { this.free = true; this.held = false; this.freeFor = 0 }
  // Slides the whole thing over, motion and all, as when the window changes size
  shift(dx, dy) {
    this.x += dx; this.y += dy; if (this.hand) this.hand = [this.hand[0] + dx, this.hand[1] + dy]
    for (const p of this.string) { p.x += dx; p.px += dx; p.y += dy; p.py += dy }
  }
  // hand is where he holds the line
  step(dt, t, hand) {
    this.t = t; const blow = wind(t)
    if (this.held) this.spin = 0
    else if (this.free) {
      // Slips loose: sinks back for a beat, catches the wind, then winds up and away, down to a speck
      const f = (this.freeFor += dt), far = (this.far = 1 - smooth(f / 2.1)), pace = far ** 0.6
      const sail = clamp((14 + 52 * Math.cos(f * 3.4)) * pace, (40 - this.x) * 1.4, (this.edge - 30 - this.x) * 1.4), climb = Math.min((-8 + 168 * smooth(f / 0.45)) * pace, (this.y - 25) * 1.6)
      this.vx += (sail - this.vx) * 5 * dt; this.vy += (-climb - this.vy) * 5 * dt
      this.x += this.vx * dt; this.y += this.vy * dt
      const want = (Math.atan2(this.vx, Math.max(-this.vy, 34)) * 180 / Math.PI) * 0.8 // nose follows its path
      this.spin += ((want - this.tilt) * 34 - this.spin * 10) * dt; this.tilt += this.spin * dt
      this.wide = 0.88 + 0.12 * Math.cos(f * 3.4)
    } else {
      // It hangs back when he moves, then drifts round to where it's headed (aim). A gust lifts it, a lull lets it sink.
      const across = (hand[0] - this.hand[0]) * Math.cos(this.angle) + (hand[1] - this.hand[1]) * Math.sin(this.angle), was = [this.x, this.y]
      this.hand = hand; this.angle -= (across / this.length) * 0.4
      const lift = (blow - 1) * 0.3, most = Math.asin(clamp((this.edge - 30 - hand[0]) / this.length, 0, 0.98))
      const want = Math.min(this.aim - lift, most)
      this.turn += ((want - this.angle) * 1.6 - this.turn * 2.1) * dt; this.angle += this.turn * dt
      this.pay += (26 - this.pay) * dt * 2
      this.length += clamp(this.reel * (1 + (blow - 1) * 0.08) - this.length, -30, this.pay) * dt
      this.x = hand[0] + this.length * Math.sin(this.angle); this.y = hand[1] - this.length * Math.cos(this.angle)
      this.vx = (this.x - was[0]) / dt; this.vy = (this.y - was[1]) / dt
      this.spin += ((this.angle * 32 - 7 - this.tilt) * 9 - this.spin * 6) * dt // stands up and leans over with its line
      this.tilt += this.spin * dt; this.wide = 1
    }
    const n = this.string.length - 1, end = this.at(0, -1)
    if (this.free) {
      // The loose line trails along the path it took, rippling less and less as it shrinks into the distance
      swing(this.string, dt, (this.length * this.far) / n, { [n]: end }, 30, [8, 4, (i) => 85 * this.far ** 1.6 * (1 - i / n) * Math.sin(this.freeFor * 6.5 + i * 0.42)], 5 + 14 * (1 - this.far))
      this.string.forEach((p, i, s) => { // a little stiffness, so it bends rather than folds
        if (i && i < n) { p.x += ((s[i - 1].x + s[i + 1].x) / 2 - p.x) * 0.04; p.y += ((s[i - 1].y + s[i + 1].y) / 2 - p.y) * 0.04 }
        if (p.x > this.edge - 5) p.x = p.px = this.edge - 5
        if (p.x < 5) p.x = p.px = 5
      })
    } else if (!this.held) {
      // One clean curve that sags under its own weight, more when there's slack or the wind drops
      const apart = Math.hypot(end[0] - hand[0], end[1] - hand[1]), slack = Math.max(0, this.length - apart)
      this.sag += (Math.min(apart * (0.1 - (blow - 1) * 0.1) + slack * 0.9, apart * 0.3) - this.sag) * Math.min(1, dt * 3)
      const mx = (hand[0] + end[0]) / 2 + this.sag * 0.55, my = (hand[1] + end[1]) / 2 + this.sag * 1.1
      this.string.forEach((p, i) => { const u = i / n, v = 1 - u; p.px = p.x; p.py = p.y; p.x = v * v * hand[0] + 2 * u * v * mx + u * u * end[0]; p.y = v * v * hand[1] + 2 * u * v * my + u * u * end[1] })
    }
    // It's drawn at steps of 2 degrees, so its edges hold still rather than shimmer
    if (Math.abs(this.tilt - this.shown) > 1.7) this.shown = Math.round(this.tilt / 2) * 2
    // Which way the air pulls the ribbons: downwind, down, and against its own motion
    const pull = this.held ? [0, 60] : [(this.free ? 8 : 46 * blow) - this.vx, 60 - this.vy]
    this.air = this.air.map((v, i) => v + (pull[i] - v) * Math.min(1, dt * 3))
  }
  at(u, v) { const a = (this.shown * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), z = this.size * this.far; u *= this.wide * Math.max(this.open, 0.24) * z; v *= z; return [this.x + u * c - v * s, this.y + u * s + v * c] }
  // The line is drawn on a grid twice as fine as his pixels, so it can be one and a half of them wide
  drawLine(g) {
    if (this.held) return
    const p = this.string, w = this.far > 0.65 ? 1.5 : this.far > 0.35 ? 1 : 0.5, snap = (v) => Math.round((v - w / 2) * 2) / 2
    g.fillStyle = LINE
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], dx = b.x - a.x, dy = b.y - a.y, steep = Math.abs(dy) > Math.abs(dx), n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), 0.5) * 2)
      for (let j = 0; j <= n; j++) {
        const x = a.x + (dx * j) / n, y = a.y + (dy * j) / n
        if (steep) g.fillRect(snap(x), Math.round(y * 2) / 2, w, 0.5); else g.fillRect(Math.round(x * 2) / 2, snap(y), 0.5, w)
      }
    }
  }
  // A ribbon two pixels wide with a wave running down it. lean turns it from the wind, beat sets its place in the wave.
  ribbon(dot, [x, y], n, lean, beat, color) {
    const gap = 2.7 * this.far, wide = this.far > 0.4 ? 2 : 1, way = Math.atan2(this.air[0], this.air[1]) + lean, loose = this.held ? 0.3 : 1
    for (let i = 0; i < n; i++) {
      const a = way + loose * (0.12 + (0.62 * i) / n) * Math.sin(this.t * 3 - i * 0.75 + beat), flat = Math.abs(Math.sin(a)) > 0.71
      for (let j = 0; j < 3; j++) {
        x += (Math.sin(a) * gap) / 3; y = Math.min(y + (Math.cos(a) * gap) / 3, this.ground - 3) // it lies on the floor
        for (let w = 0; w < wide; w++) dot(x + (flat ? 0 : w), y + (flat ? w : 0), color)
      }
    }
  }
  draw(dot) {
    // Everything is measured from a whole pixel, so its edges don't crawl as it drifts
    const cx = Math.round(this.x), cy = Math.round(this.y), z = this.size * this.far, w = z * this.wide * Math.max(this.open, 0.24), angle = (this.shown * Math.PI) / 180, c = Math.cos(angle), s = Math.sin(angle)
    if (this.open > 0.5 && z > 0.3) {
      const foot = [cx - (FOOT - 0.7) * z * s, cy + (FOOT - 0.7) * z * c]
      this.ribbon(dot, foot, 7, -0.42, 1.9, ACCENT[2]); this.ribbon(dot, foot, 8, 0.12, 0, ACCENT[1])
    }
    const rim = RIM.map(([u, v]) => [u * w, v * z]), local = (i, j) => [i * c + j * s, j * c - i * s], turned = ([x, y]) => [x * c - y * s, x * s + y * c]
    const inside = ([x, y]) => rim.every(([x0, y0], k) => { const [x1, y1] = rim[(k + 1) % 4]; return (x1 - x0) * (y - y0) >= (y1 - y0) * (x - x0) })
    // the cloth, lighter on the right, around the spot where the spars cross
    const [hx, hy] = turned([0, BAR * z]).map(Math.round), far = Math.ceil(11 * z)
    dot(cx, cy, ACCENT[1])
    for (let j = -far; j <= far; j++) for (let i = -far; i <= far; i++) {
      if (!inside(local(i, j))) continue
      const hem = !(inside(local(i + 1, j)) && inside(local(i - 1, j)) && inside(local(i, j + 1)) && inside(local(i, j - 1)))
      const [x] = local(i - hx, j - hy)
      dot(cx + i, cy + j, hem && z > 0.4 ? ACCENT[2] : x < 0 ? ACCENT[1] : ACCENT[0])
    }
    // the spars, one pixel wide, out from there to each corner
    if (this.open > 0.6 && z > 0.75) for (const [x, y] of rim.map(turned)) {
      const n = Math.max(Math.abs(x - hx), Math.abs(y - hy))
      for (let i = 0; i < n; i++) dot(cx + hx + Math.round(((x - hx) * i) / n), cy + hy + Math.round(((y - hy) * i) / n), ACCENT[2])
    }
  }
}

// A curl of air: a thin line that sweeps out, rolls over at the end, and is gone
export class Gust {
  constructor(x, y, angle, long, curl, wait) { Object.assign(this, { x, y, angle, long, curl, t: -wait }) }
  step(dt) { return (this.t += dt) < 0.75 }
  at(d) {
    const { long, curl } = this, o = Math.max(0, d - long) / curl, r = curl * (1 - o / 9)
    const u = d < long ? d : long + r * Math.sin(o), v = d < long ? 1.5 * (1 - Math.cos((d / long) * Math.PI * 2)) : r * Math.cos(o) - curl
    const c = Math.cos(this.angle), s = Math.sin(this.angle); return [this.x + u * c - v * s, this.y + u * s + v * c]
  }
  draw(dot) {
    const all = this.long + this.curl * 5.6, tail = smooth((this.t - 0.2) / 0.55) * all, head = (1 - (1 - clamp(this.t / 0.5, 0, 1)) ** 2) * all
    for (let d = tail; d < head; d += 0.5) dot(...this.at(d), AIR)
  }
}
