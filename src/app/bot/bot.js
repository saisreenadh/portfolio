// What he does: strolls back and forth flying his kite. Click him and he lets go, falls over,
// gets back up, digs a new kite out of his backpack, and sends it up.
import { Puppet, STAND, CX, CY, ACCENT, turn } from './puppet'
import { Kite, Gust, SIZE } from './kite'
import { Hill, GRASS } from './hill'

export const TICK = 1 / 30
const FLOOR = -3.65, LINE_LENGTH = 78, PACE = 16, SINK = 2 // his boots stand this deep in the grass
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t
const ease = { io: (t) => t * t * (3 - 2 * t), in: (t) => t * t, out: (t) => 1 - (1 - t) ** 2 }

// Key poses for the fall and the new kite. h hip, l lean, d head tilt, n/f near and far, F foot, H hand.
const key = (t, h, l, d, nF, fF, nH, fH, e = 'io') => ({ t, e, v: [...h, l, d, ...nF, ...fF, ...nH, ...fH] })
const UP = 2.05, GRAB = 4.05, THROW = 6.58, END = 7.6
const KEYS = [
  key(0, [0.8, -10.2], 0, 0, [-7, FLOOR, 0], [4, FLOOR, 0], [2, -14], [14, -22]),
  key(0.1, [0.8, -12], -4, -14, [-7, -4.8, 16], [4, -4.8, 16], [-8, -20], [15, -28], 'out'), // startled, up on his toes
  key(0.2, [0, -11.4], -8, -12, [-7, FLOOR, 0], [4.5, -4.6, 0], [-10, -22], [15.5, -30]), // grabs after the line
  key(0.36, [-2.4, -10.6], -24, -24, [-6, FLOOR, -14], [8, -7.5, -34], [-9, -27], [12, -29], 'in'), // teetering on one heel
  key(0.52, [-6.4, -8.6], -54, -42, [0, -6, -50], [3, -13, -66], [-8, -27], [4, -26], 'in'),
  key(0.62, [-9, -6.4], -82, -46, [-3, -10, -72], [-2, -16, -84], [-14, -18], [-9, -20], 'in'), // thud
  key(0.74, [-9.4, -8], -78, -38, [-5, -14, -92], [-4, -18, -98], [-15, -8], [-16, -18], 'out'),
  key(0.88, [-9, -6.4], -82, -43, [-3.5, -10, -70], [-2, -14, -76], [-12, -3.6], [-14, -15], 'in'),
  key(UP - 0.25, [-9, -6.4], -82, -43, [-3.5, -9, -66], [-2, -13, -72], [-12, -3.6], [-14, -15]),
  key(UP, [-9, -6.4], -74, -36, [-2, -6, -40], [-1, -9, -48], [-13, -4], [-10, -16], 'out'),
  key(2.42, [-9, -5], -12, -4, [-1.4, FLOOR, -26], [2, FLOOR, -26], [-16, -4], [-1, -10]), // sits up
  key(3.02, [-9, -5], -13, -15, [-1.4, FLOOR, -26], [2, FLOOR, -26], [-16, -4], [-1, -10]),
  key(3.3, [-5.5, -6.2], 28, 12, [-6, FLOOR, 0], [3.4, FLOOR, 0], [3, -5], [8, -6]), // hands down, feet under
  key(3.54, [-1, -8.8], 17, 6, [-7, FLOOR, 0], [4, FLOOR, 0], [4, -12], [10, -12]),
  key(3.76, [0.8, -11], -4, -5, [-7, FLOOR, 0], [4, FLOOR, 0], [0, -12], [9, -14], 'out'),
  key(3.92, [0.8, -10.2], 0, 0, [-7, FLOOR, 0], [4, FLOOR, 0], [0, -12], [8, -13]),
  key(GRAB, [0.8, -10.2], 0, 0, [-7, FLOOR, 0], [4, FLOOR, 0], [0, -12], [8, -13]),
  key(4.34, [1.6, -10], 4, 10, [-7, FLOOR, 0], [4, FLOOR, 0], [-11, -23], [8, -13]), // reaches back
  key(4.5, [1.6, -9.8], 3, 12, [-7, FLOOR, 0], [4, FLOOR, 0], [-9, -17.5], [8, -13], 'in'),
  key(5.06, [1.6, -9.8], 3, 12, [-7, FLOOR, 0], [4, FLOOR, 0], [-9, -17.5], [8, -13]),
  key(5.24, [0.2, -10.6], -4, -4, [-7, FLOOR, 0], [4, FLOOR, 0], [-14, -24], [9, -14], 'out'), // there it is
  key(5.5, [0.4, -10.3], -3, -2, [-7, FLOOR, 0], [4, FLOOR, 0], [-14, -24], [9, -14]),
  key(5.64, [1.2, -10], 4, 4, [-7, FLOOR, 0], [4, FLOOR, 0], [-1, -14.5], [12, -15]), // brings it round, low across his chest
  key(5.8, [0.8, -10.4], 1, 0, [-7, FLOOR, 0], [4, FLOOR, 0], [9, -16], [14.5, -17], 'out'),
  key(6.24, [0.8, -10.2], 1, -2, [-7, FLOOR, 0], [4, FLOOR, 0], [9, -16], [14.5, -17]),
  key(6.46, [-0.8, -9], -10, -8, [-7, FLOOR, 0], [4, FLOOR, 0], [6, -14], [11, -14]), // winds up
  key(THROW + 0.08, [2, -11.2], 9, -10, [-7, FLOOR - 1, 14], [4, FLOOR, 0], [10, -20], [15.5, -27], 'in'), // and up it goes
  key(7, [1.2, -10.4], 2, -14, [-7, FLOOR, 0], [4, FLOOR, 0], [4, -14], [14.5, -23], 'out'),
  key(END, [0.8, -10.2], 0, -11, [-7, FLOOR, 0], [4, FLOOR, 0], [2, -14], [14.6, -22.3]),
]
function keyed(t) {
  let i = 1; while (i < KEYS.length - 1 && KEYS[i].t < t) i++
  const a = KEYS[i - 1], b = KEYS[i], u = ease[b.e](clamp((t - a.t) / (b.t - a.t), 0, 1)), v = a.v.map((x, k) => mix(x, b.v[k], u))
  return { hip: [v[0], v[1]], lean: v[2], head: v[3], nearFoot: v.slice(4, 7), farFoot: v.slice(7, 10), nearHand: v.slice(10, 12), farHand: v.slice(12, 14) }
}

export class Bot {
  constructor(sheet) {
    this.puppet = new Puppet(sheet); this.t = 0; this.n = 0; this.x = null; this.dir = this.yaw = this.face = this.headYaw = this.eyes = -1; this.gone = []; this.bits = []; this.gusts = []; this.gust = 0
    this.mode = 'fly'; this.blink = 2; this.lag = 0; this.lagV = 0; this.tilt = this.lean = this.bob = this.v = 0; this.settle()
  }
  // Standing still, with nothing on his mind
  settle() { this.v = this.glance = this.cheer = this.rest = 0; this.goal = null; this.tug = 4; this.grip = [0, 0] }
  // Both feet down where he stands
  plant() { const foot = (rest) => ({ x: Math.round(this.x + rest * this.dir), t: 1, landed: 1, rel: 0 }); this.near = foot(-7); this.far = foot(4) }
  // How far down he's lying, 0 to 1
  get down() { const a = this.mode === 'act' ? this.a : 0; return clamp((a - 0.3) / 0.3, 0, 1) * clamp((3.4 - a) / 0.7, 0, 1) }
  // The ground under him, or under his middle when he's lying down
  get y() { return this.hill.at(this.x - this.dir * 14 * this.down) + SINK + this.down * 1.4 }
  // w, h: the space he has, in his own pixels. floor: how low the ends of his hill sit. left: keep right of this, as far as there's room.
  resize(w, h, floor, left = 0) {
    const first = this.x === null, was = { x: this.x, w: this.w, y: first ? 0 : this.y }
    this.w = w; this.reel = Math.min(LINE_LENGTH, Math.round(h * 0.4), h - 60)
    this.max = w - 78; this.min = Math.max(40, this.max - 118, Math.min(left, this.max - 16))
    const ends = [Math.max(8, this.min - 30), w - 14]
    if (!this.hill || this.hill.left !== ends[0] || this.hill.right !== ends[1] || this.hill.floor !== floor) this.hill = new Hill(...ends, floor, this.hill)
    if (first) {
      this.x = Math.round(mix(this.min, this.max, 0.75)); this.plant()
      this.kite = new Kite(this.x + 40, this.y - 85); this.kite.edge = w; this.kite.launch(this.reel, this.hand()); this.kite.length = this.reel
      for (let i = 0; i < 480; i++) this.kite.step(1 / 120, i / 120 - 4, this.hand())
      return
    }
    // He keeps his distance from the right edge, and everything moves with him as one piece
    this.x = was.x + Math.round(clamp(was.x + w - was.w, this.min, this.max) - was.x)
    const dx = this.x - was.x, dy = this.y - was.y
    const k = this.kite
    if (k) { k.shift(dx, dy); k.reel = this.reel }
    if (k && !k.held && k.length > this.reel * 1.1) { const { air } = k; k.length = this.reel; k.step(TICK / 4, this.t, k.hand); k.air = air } // a much shorter window: reel it in now
    for (const k of this.gone) k.shift(clamp(k.x + dx, 14, w - 32) - k.x, Math.max(k.y + dy, 18) - k.y)
    for (const b of [...this.bits, ...this.gusts]) { b.x += dx; b.y += dy }
    if (this.grab) this.grab = [this.grab[0] + dx, this.grab[1] + dy]
    if (this.hx !== undefined) this.hx += dx
    for (const f of [this.near, this.far]) { f.x += dx; f.from += dx; f.to += dx }
    if (this.goal) this.goal.x = clamp(this.goal.x + dx, this.min, this.max)
  }
  hand() {
    if (this.mode === 'act') { const h = keyed(this.a).farHand; return [this.x + h[0] * this.dir, this.y + h[1]] }
    // The kite is always to the right: in front of him it's in his far hand, behind him in his near one
    const pull = this.kite?.angle || 0
    return [this.x + 12.75 + 0.75 * this.yaw + Math.sin(pull) * 1.2 + this.grip[0], this.y - 21.5 - Math.cos(pull) * 1.2 + this.grip[1]]
  }
  isDown() { return this.mode === 'act' && this.a > 0.5 && this.a < 3.2 }
  poke() {
    if (this.mode === 'act' && !(this.kite && !this.kite.held)) { if (this.a > 0.9 && this.a < UP) { this.a = 0.62; this.thump() } return } // poked while dazed: another bounce
    if (this.x - this.dir * 44 < 4 || this.x - this.dir * 44 > this.w - 4) this.dir *= -1 // no room behind him: go the other way
    this.yaw = this.face = this.dir
    const k = this.kite
    if (k) {
      const [x, y] = this.hand(), rad = Math.PI / 180, room = (x, long) => Math.min(x, this.w - long - 12)
      this.gusts = [new Gust(room(x + 4, 24), y - 4, -10 * rad, 24, 3.4, 0.02), new Gust(room(x + 2, 40), y - 24, -20 * rad, 40, 4.6, 0.1), new Gust(room(k.x - 26, 30), k.y + 12, -26 * rad, 30, 3.6, 0.22)]
      this.gust = 1; k.open = 1; k.letGo(); this.gone.push(k); this.kite = null
    }
    this.behind = this.dir < 0; this.flipped = false
    this.from = this.pose(); this.mode = 'act'; this.a = 0
    this.settle()
  }
  // Loose bits: puffs of dust and blades of grass, which end where they land.
  bit(x, vx, vy, more) { this.bits.push({ x, y: this.hill.at(x) - 1, vx, vy, pull: 260, life: 3, ...more }) }
  step(x) { this.bit(x - this.dir * 4, -this.dir * 12, -5, { pull: 0, life: 0.42, puff: true }); for (let i = 0; i < 3; i++) this.bit(x - this.dir * (2 + i), -this.dir * (6 + Math.random() * 16), -26 - Math.random() * 16, { c: GRASS[i], tall: i === 1 ? 2 : 1 }) }
  thump() {
    const x = this.x - this.dir * 15, any = (a, b) => a + Math.random() * (b - a)
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) this.bit(x + s * (8 + i * 3), s * (22 + i * 10), -7 - i * 3, { pull: 0, life: 0.55 - i * 0.05, puff: true })
    for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1; this.bit(x + s * any(8, 24), s * any(10, 52), any(-112, -56), { c: GRASS[i % 4], tall: 1 + (i % 3) }) }
    this.hill.shake(x)
  }

  tick() {
    const dt = TICK; this.t += dt; this.n++
    if ((this.blink -= dt) < -0.12) this.blink = 1.6 + Math.random() * 3.4
    this.cheer = Math.max(0, this.cheer - dt)
    if (this.mode === 'act') this.act(dt); else this.fly(dt)
    this.swivel(dt)
    // the kite, in fine steps so the line stays taut
    for (const k of [this.kite, ...this.gone]) if (k) { k.edge = this.w; k.ground = this.hill.at(k.x) }
    // his hand moves in whole pixels; the line gets it eased so no kinks run up it
    const hand = this.hand(), last = this.grab || hand, soft = this.kite?.held ? 1 : 0.5, grab = (this.grab = last.map((v, i) => mix(v, hand[i], soft)))
    for (let i = 0; i < 4; i++) { if (this.kite) this.kite.step(dt / 4, this.t + (i * dt) / 4, last.map((v, j) => mix(v, grab[j], (i + 1) / 4))); for (const k of this.gone) k.step(dt / 4, this.t, [0, 0]) }
    this.gone = this.gone.filter((k) => k.far > 0.05)
    this.bits = this.bits.filter((b) => {
      if (b.puff) { b.vx *= 0.9; b.vy *= 0.92 } else b.vy += b.pull * dt
      b.x += b.vx * dt; b.y += b.vy * dt
      return (b.life -= dt) > 0 && (b.puff || b.y < this.hill.at(b.x) + 1)
    })
    this.gusts = this.gusts.filter((g) => g.step(dt)); this.gust *= 1 - dt * 2.4
    this.hill.step(dt, this.t, this.x - this.dir * 14 * this.down, mix(9, 26, this.down), this.gust)
    this.tilt += ((this.mode === 'fly' && this.watching() ? -12 : 0) - this.tilt) * Math.min(1, dt * 9)
    // the antenna trails behind whatever his head does
    const p = this.pose(), hx = this.x + (p.hip[0] + p.lean * 0.35 + p.head * 0.3) * this.dir
    this.lagV += ((hx - (this.hx ?? hx)) * 380 - this.lag * 190 - this.lagV * 9) * dt
    this.lag = clamp(this.lag + this.lagV * dt, -2.5, 2.5); this.hx = hx
  }
  // Turns his head toward eyes and his body toward face, both by way of the front
  swivel(dt) {
    this.headYaw += clamp(this.eyes - this.headYaw, -8 * dt, 8 * dt); this.yaw += clamp(this.face - this.yaw, -5.2 * dt, 5.2 * dt)
    const dir = this.yaw < 0 ? -1 : 1
    if (dir !== this.dir) { this.dir = dir; [this.near, this.far] = [this.far, this.near] } // the leg nearest us is now the other one
  }
  side() { return ease.io(Math.min(1, Math.abs(this.yaw) / 0.85)) }
  // Somewhere else to stroll to: never the same spot twice, and never up against an edge
  plan(from) {
    const span = this.max - this.min, far = Math.min(54, span * 0.45)
    let x, n = 0
    do x = this.min + Math.random() * span; while (Math.abs(x - from) < far && n++ < 20)
    return { x, pause: Math.random() < 0.25 ? 0.9 + Math.random() * 0.9 : 0, glance: Math.random() < 0.6 ? 0.3 + Math.random() * 0.4 : 0, from }
  }
  fly(dt) {
    this.goal ||= this.plan(this.x)
    const { goal } = this, left = Math.abs(goal.x - this.x)
    let want = 0, way = this.face, pull = 0
    if (this.rest > 0) {
      if (this.kite.length > this.reel * 0.9) this.rest -= dt // not until it's up
      if ((this.tug -= dt) < 0) { const u = -this.tug / 1.1; pull = Math.sin(Math.PI * u) ** 2; if (u >= 1) this.tug = 2 + Math.random() * 3 }
    } else {
      if (this.tug < 0) this.tug = 2 + Math.random() * 3
      way = goal.x < this.x ? -1 : 1
      if (way === this.dir && way === this.face) want = way * PACE
      if (this.v * way > 0 && left <= this.v ** 2 / 68 + 1) { this.goal = this.plan(goal.x); this.rest = goal.pause } // nearly there: on to the next idea
      if (goal.glance && way < 0 && left < Math.abs(goal.x - goal.from) * goal.glance) { goal.glance = 0; this.glance = 0.9 } // checks on the kite over his shoulder
    }
    this.grip = [-1.5, 2.5].map((v, i) => this.grip[i] + (v * pull - this.grip[i]) * dt * 10) // now and then he gives the line a tug
    // His eyes go first, his body follows once he has slowed down
    const was = this.v; this.v += clamp(want - this.v, -34 * dt, 34 * dt); this.x += this.v * dt
    if (way !== this.face) { this.glance = 0; this.wait = (this.wait || 0) + dt; if (Math.abs(this.v) < 9 && this.wait > 0.12) { this.face = way; this.wait = 0 } }
    this.glance = Math.max(0, this.glance - dt); this.eyes = this.glance > 0 ? -way : way
    this.lean += ((3.5 * this.v + (this.v - was) / dt * 1.1) * this.dir / PACE - this.lean) * dt * 9
    this.stride(dt)
    this.kite.aim = 0.48 - (this.v / PACE) * (this.v < 0 ? 0.18 : 0.02) // walking adds to this: it hangs back
  }
  // Each foot stays put on the ground while he moves over it, then swings through to its next spot
  stride(dt) {
    const k = Math.min(1, Math.abs(this.v) / PACE), going = Math.abs(this.v) > 5 && this.v * this.dir > 0, c = this.side(), feet = [[this.near, -1], [this.far, 1]]
    const forward = (this.near.x - this.far.x) * this.dir > 0 && c > 0.9 // whichever foot is in front can stay there
    let lead = 0
    for (const [f, s] of feet) {
      f.home = mix(s * 4.2, forward ? (s < 0 ? 3.4 : -6.4) : s < 0 ? -7 : 4, c); f.mid = 0.8 + s * 1.8; f.rel = (f.x - this.x) * this.dir - f.mid
      if (f.t < 1) {
        const rest = (1 - f.t) * f.time, to = going ? this.x + this.v * rest + this.dir * (f.mid + 5.4 * Math.max(k, 0.4)) : this.x + this.v * rest * 0.5 + this.dir * f.home
        f.to += (to - f.to) * 0.4; f.t = Math.min(1, f.t + dt / f.time); f.x = mix(f.from, f.to, ease.io(f.t)); lead = Math.sin(Math.PI * f.t)
        if (f.t === 1) { f.x = Math.round(f.to); f.landed = 0; if (f.big > 0.6) this.step(f.x) }
      } else f.landed += dt
    }
    if (feet.every(([f]) => f.t === 1)) {
      const due = feet.map(([f]) => (going ? -f.rel - 4.3 * Math.max(k, 0.4) : Math.abs(f.x - this.x - this.dir * f.home) - 1.6)), i = due[0] > due[1] ? 0 : 1, f = feet[i][0]
      if (due[i] > 0) Object.assign(f, { t: 0, from: f.x, to: f.x, big: going ? k : 0, time: going ? mix(0.24, 0.37, k) : 0.18 })
    }
    this.bob += ((going ? 0.5 - 1.3 * lead : 0) * k - this.bob) * 0.5
  }
  // A foot as the puppet takes it: where, how high, and how it's tipped, heel up as it leaves and toe up as it lands
  foot(f, x) {
    const k = Math.min(1, Math.abs(this.v) / PACE), local = (f.x - x) * this.dir
    if (f.t < 1) { const u = ease.io(f.t); return [local, FLOOR - 2.2 * (1 - u) * f.big - (1.7 + 1.3 * f.big) * Math.sin(Math.PI * f.t), mix(24, -12, u) * f.big] }
    const off = clamp((-f.rel - 1.8) / 2.5, 0, 1) * k; return [local, FLOOR - off * off * 2.2, off * 24 - 12 * clamp(1 - f.landed / 0.07, 0, 1) * k]
  }
  act(dt) {
    const was = this.a; this.a += dt; const at = (t) => was < t && this.a >= t
    if (at(3.76) && this.dir < 0) { this.face = 1; this.flipped = true } // the breeze blows that way; his head is already at the backpack
    if (at(0.62)) this.thump()
    const back = this.a > GRAB + 0.04 && this.a < 5.54, seek = this.behind && this.a > 2.72 && this.a < 3.24
    this.eyes = seek ? 1 : this.flipped && this.a < 5.54 ? -1 : back ? -this.dir : this.face
    if (at(4.98)) this.kite = new Kite(this.x - 9, this.y - 20)
    if (this.kite?.held) {
      const p = keyed(this.a), k = this.kite, [nx, ny] = p.nearHand, front = ease.io(clamp((this.a - 5.66) / 0.2, 0, 1))
      // Rolled up it lies along his hand: tipped out as it leaves the pack, level as it crosses his chest, then upright in both hands
      const roll = this.a < 5.06 ? 0 : mix(-38, 82, ease.io(clamp((this.a - 5.5) / 0.14, 0, 1)))
      const tilt = mix(roll, -8 + p.lean, front), tip = turn([0, -6], tilt)
      k.tilt = tilt * this.dir; k.x = this.x + this.dir * mix(nx + tip[0], mix(nx, p.farHand[0], 0.5) + 6, front); k.y = this.y + mix(ny + tip[1], mix(ny, p.farHand[1], 0.5) - 6, front)
      const u = clamp((this.a - 5.8) / 0.28, 0, 1); k.open = u ? mix(0.24, 1, ease.out(u)) * (1 + 0.16 * Math.sin(Math.PI * u)) : 0; k.size = mix(1, SIZE, ease.out(u))
      if (at(5.2)) this.cheer = 1.6
      if (this.a >= THROW) { k.launch(this.reel, this.hand()); }
    }
    if (this.kite) this.kite.aim = 0.48
    if (this.a >= END) { this.mode = 'fly'; this.settle(); this.plant(); this.rest = 0.6 }
  }
  // Is he facing the kite?
  watching() { return !!this.kite && this.headYaw > 0.4 }
  pose() {
    const T = this.t, calm = Math.sin(T * 2.1) > 0.2 ? 0.6 : 0, F = Math.round(this.y)
    let p
    if (this.mode === 'act') {
      p = keyed(this.a); const a = this.a
      if (a < 0.1 && this.from) { const u = a / 0.1; p.lean = mix(this.from.lean, p.lean, u); p.head = mix(this.from.head, p.head, u); for (const k of ['hip', 'nearFoot', 'farFoot', 'nearHand', 'farHand']) p[k] = p[k].map((v, i) => mix(this.from[k][i], v, u)) }
      const kick = clamp((a - 0.9) / 0.2, 0, 1) * clamp((UP - 0.2 - a) / 0.3, 0, 1)
      if (kick) { const s = Math.sin(a * 11), q = Math.sin(a * 11 + 2.2); p.nearFoot = [p.nearFoot[0] + 1.6 * s * kick, p.nearFoot[1] - 1.8 * q * kick, p.nearFoot[2] + 12 * s * kick]; p.farFoot = [p.farFoot[0] - 1.6 * s * kick, p.farFoot[1] + 1.8 * q * kick, p.farFoot[2] - 12 * s * kick] }
      p.squash = 4.2 * clamp((a - 0.36) / 0.26, 0, 1) * clamp((2.4 - a) / 0.3, 0, 1)
      p.face = a < 0.5 ? 'wide' : a < 0.62 ? 'shut' : a < UP - 0.1 ? 'x' : a < 2.3 ? 'shut' : a < 2.42 ? 'open' : a < 2.72 ? 'shut' : 'open'
      if (a > 2.44 && a < 2.72) p.head += 7 * Math.sin((a - 2.44) * 45) // shakes it off
      if (a < 0.36 && !this.behind) p.gaze = [0.6, -1]
      if (a > 2.72 && a < 3.2) p.gaze = [0.7, -1] // watches it go
      if (a > GRAB && a < 5.1) p.gaze = [0, 1]
      if (a > 4.5 && a < 5.06) { const r = Math.sin(a * 24); p.shake = Math.round(r * 0.9); p.nearHand = [p.nearHand[0] + r * 1.2, p.nearHand[1] + Math.cos(a * 17)]; p.inPack = true } else p.inPack = a >= 4.42 && a < 5.12
      if (a > THROW) p.gaze = [0.6, -1]
      const c = this.side(); if (c < 1) for (const [h, f, s] of [['nearHand', 'nearFoot', -1], ['farHand', 'farFoot', 1]]) { p[h][0] = mix(s * 8.5, p[h][0], c); p[f][0] = mix(s * 4.2, p[f][0], c) }
    } else {
      const w = Math.min(1, Math.abs(this.v) / PACE), c = this.side(), x = Math.round(this.x), hip = [0.8 * c, -10.2 + (1 - w) * calm * 0.8 + this.bob + this.y - F], sink = hip[1] + 10.2
      p = { hip, lean: this.lean * c, spread: mix(3.7, mix(3.7, 1.8, w), c), nearFoot: this.foot(this.near, x), farFoot: this.foot(this.far, x) }
      const hold = this.hand(), local = [(hold[0] - x) * this.dir, hold[1] - F], swing = clamp((this.near.rel - this.far.rel) / 10, -1, 1) * w
      if (this.dir > 0) { p.farHand = local; p.nearHand = [mix(-8.5, mix(2, 0.5 - 4.6 * swing, w), c), mix(-13, mix(-14, -12.4 - Math.abs(swing), w), c) + sink] }
      else { p.nearHand = local; p.nearBend = 1; p.farHand = [mix(8.5, mix(7, 6.5 + 4.2 * swing, w), c), mix(-13, -12.6 - Math.abs(swing), w) + sink] }
      p.head = this.tilt; p.gaze = this.watching() ? [0.6, -1] : [0.4 * Math.abs(this.headYaw), 0]
      p.face = 'open'
    }
    // each foot meets the slope where it lands
    for (const k of ['nearFoot', 'farFoot']) p[k][1] += (Math.round(this.hill.at(this.x + p[k][0] * this.dir)) + SINK - F) * (1 - this.down)
    if (this.cheer > 0.2) p.face = 'happy'
    if (p.face === 'open' && this.blink < 0) p.face = 'shut'
    p.side = this.side(); p.headSide = Math.abs(this.headYaw); p.look = this.headYaw * this.dir < 0 ? -1 : 1; p.lag = this.lag * this.dir
    return { ...STAND, ...p }
  }
  draw(g) {
    const dot = (x, y, c) => { g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; g.fillRect(Math.round(x), Math.round(y), 1, 1) }
    const p = this.pose(), a = this.mode === 'act' ? this.a : 0, { down, hill } = this, X = Math.round(this.x), F = Math.round(this.y)
    // a soft shadow that stretches out with him
    const lift = clamp(-(Math.max(p.nearFoot[1], p.farFoot[1]) - FLOOR) / 6, 0, 1) * (1 - down), w = Math.round(mix(27 - lift * 8, 44, down)), sx = X + Math.round(mix(0, -14, down)) * this.dir
    hill.draw(g); g.fillStyle = 'rgba(40,46,24,0.2)'
    for (let i = 0; i < w; i++) { const x = sx - (w >> 1) + i; if (x >= hill.left && x <= hill.right) g.fillRect(x, Math.round(hill.at(x)), 1, i > 1 && i < w - 2 ? 2 : 1) }
    hill.drawPlants(dot, false)
    for (const s of this.gusts) s.draw(dot)
    for (const k of this.gone) { k.drawLine(g); k.draw(dot) }
    const k = this.kite, behind = k && !k.held
    if (behind) { k.drawLine(g); k.draw(dot) }
    // the new kite is in his hands: drawn between his body and his near arm
    if (k?.held) p.between = (pup) => k.draw((x, y, c) => pup.dot((Math.round(x) - X) * this.dir, y - F, c))
    this.puppet.draw(p)
    g.save(); g.translate(X, F); g.scale(this.dir, 1); g.drawImage(this.puppet.canvas, -CX - (this.dir < 0 ? 1 : 0), -CY - 1); g.restore()
    hill.drawPlants(dot, true)
    if (a > 0.7 && a < UP) for (let i = 0; i < 3; i++) { // seeing stars
      const u = a * 5.2 + (i * Math.PI * 2) / 3, front = Math.sin(u) > -0.35, x = X + this.dir * (-24 + Math.cos(u) * 13), y = F - 31 + Math.sin(u) * 3, c = ACCENT[front ? 0 : 2]
      if (front) { dot(x - 1, y, c); dot(x, y, c); dot(x + 1, y, c); dot(x, y - 1, c); dot(x, y + 1, c) } else dot(x, y, c)
    }
    for (const b of this.bits) {
      if (b.puff) { const n = b.life > 0.3 ? 2 : 1; g.fillStyle = `rgba(158,142,124,${clamp(b.life * 2.2, 0, 0.7)})`; g.fillRect(Math.round(b.x), Math.round(b.y), n, n) }
      else for (let i = 0; i < b.tall; i++) dot(b.x, b.y - i, b.c)
    }
  }
}
