// The little hill he walks on, coming up out of the bottom of the page: grass over dirt, with tufts that
// lean in the same wind as his kite. Same pixels as the robot, y points down.
import { wind } from './kite'

const RISE = 13 // how much higher the middle is than the ends
export const GRASS = [[172, 208, 104], [126, 181, 82], [96, 150, 68], [66, 115, 54]]
const DIRT = [[178, 126, 88], [152, 104, 72], [120, 79, 56]], STONE = [[186, 178, 168], [146, 137, 128], [112, 104, 97]]
// Tiny flowers down in the grass: the petals, then the middle
const BLOOMS = { white: [[255, 252, 240], [246, 196, 70]], blue: [[150, 208, 255], [255, 246, 214]] }
// Where things grow, from -1 at the left end to 1 at the right. front ones stand nearer to us than he does.
const PLANTS = [
  { u: -0.84, tall: 4, tuft: 4 }, { u: -0.62, tall: 5, tuft: 4 }, { u: -0.42, tall: 5, tuft: 5 }, { u: -0.1, tall: 6, tuft: 5 }, { u: 0.08, tall: 4, tuft: 3 },
  { u: 0.36, tall: 5, tuft: 5 }, { u: 0.6, tall: 6, tuft: 4 }, { u: 0.8, tall: 4, tuft: 4 },
  { u: -0.28, tall: 3, tuft: 3, front: 3 }, { u: 0.22, tall: 3, tuft: 3, front: 4 },
  { u: -0.52, tall: 2, bloom: 'white', front: 5 }, { u: -0.18, tall: 2, bloom: 'blue', front: 5 }, { u: 0.15, tall: 2, bloom: 'white', front: 6 }, { u: 0.52, tall: 2, bloom: 'blue', front: 5 },
]
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
// The same scatter every time: 0 to 1 for any whole number
const speck = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }

export class Hill {
  // left and right are its ends, floor is how low they sit, was is the hill it replaces
  constructor(left, right, floor, was) {
    Object.assign(this, { left, right, floor, mid: (left + right) / 2, half: (right - left) / 2 })
    this.plants = PLANTS.map((p, i) => ({ ...p, i, x: Math.round(this.mid + p.u * this.half), lean: was?.plants[i].lean || 0, v: was?.plants[i].v || 0 }))
    this.picture = document.createElement('canvas'); this.picture.width = right - left + 13; this.picture.height = 48
    this.paint(this.picture.getContext('2d'))
  }
  // Where the ground is at x: one low hill with gentle ups and downs along it
  at(x) {
    const u = clamp((x - this.mid) / this.half, -1, 1), n = x - this.right
    return this.floor - RISE * (1 - Math.abs(u) ** 2.4) - (1 - u ** 4) * (1.7 * Math.sin(n * 0.068 + 0.6) + 0.6 * Math.sin(n * 0.15))
  }
  paint(g) {
    const dot = (x, y, c) => { g.fillStyle = `rgb(${c})`; g.fillRect(x - this.left + 6, y - this.floor + 30, 1, 1) }
    const rough = (n, wide) => speck(Math.floor(n / wide) + wide * 40) // ragged in steps a few pixels wide, not one
    for (let x = this.left; x <= this.right; x++) {
      const n = x - this.right, u = Math.abs((x - this.mid) / this.half), top = Math.round(this.at(x)), body = 1 - u ** 3
      const grass = Math.round(top + 1 + body * 6.5 + 1.8 * rough(n, 2) * body)
      for (let y = grass; y < this.floor + 6; y++) dot(x, y, y === grass ? DIRT[2] : speck(n * 7 + y * 13) > 0.95 ? DIRT[0] : DIRT[1])
      for (let y = top; y < grass; y++) dot(x, y, y === top ? GRASS[0] : y >= grass - 1 - (rough(n, 2) > 0.5) ? GRASS[2] : speck(n * 11 + y * 17) > 0.975 ? GRASS[0] : GRASS[1])
      if (speck(n * 3 + 5) > 0.8 && u < 0.94) { dot(x, top - 1, GRASS[1]); if (speck(n * 3 + 6) > 0.6) dot(x, top - 2, GRASS[1]) } // stray blades
    }
    for (const [u, down] of [[-0.36, -3], [0.3, -4]]) {
      const x = Math.round(this.mid + u * this.half), y = this.floor + down
      ;['.aa.', 'aabb', 'bbbc', '.cc.'].forEach((row, j) => [...row].forEach((c, i) => c !== '.' && dot(x + i, y + j, STONE['abc'.indexOf(c)])))
    }
  }
  // Everything leans with the wind, and away from him where he is. x and reach are the ground he takes up, gust is extra wind.
  step(dt, t, x, reach, gust) {
    for (const p of this.plants) {
      const d = p.x - x, push = Math.abs(d) < reach ? Math.sign(d || 1) * (1 - Math.abs(d) / reach) * 3 : 0
      const want = (wind(t - p.x * 0.012) - 0.75 + gust) * p.tall * 0.22 + push
      p.v += ((want - p.lean) * 70 - p.v * 9) * dt; p.lean += p.v * dt
    }
  }
  // He hits the ground at x and everything near it shakes
  shake(x) { for (const p of this.plants) { const d = p.x - x; p.v += Math.sign(d || 1) * 34 * Math.exp(-Math.abs(d) / 45) } }
  draw(g) { g.drawImage(this.picture, this.left - 6, this.floor - 30) }
  drawPlants(dot, front) {
    for (const p of this.plants) {
      if (!p.front === front) continue
      const y = Math.round(this.at(p.x)) + (p.front || 1), bend = (k) => Math.round(p.lean * k * k)
      if (p.bloom) {
        const x = p.x + Math.round(p.lean * 0.4), [petal, middle] = BLOOMS[p.bloom]
        dot(p.x, y, GRASS[3]); for (const [i, j] of [[-1, 2], [1, 2], [0, 1], [0, 3]]) dot(x + i, y - j, petal)
        dot(x, y - 2, middle)
      } else for (let b = 0; b < p.tuft; b++) {
        const out = b - (p.tuft - 1) / 2, tall = Math.max(2, p.tall - Math.abs(out) - (speck(p.i * 9 + b) > 0.6))
        for (let k = 0; k < tall; k++) dot(p.x + Math.round(out * (1 + k * 0.28)) + bend(k / p.tall), y - k, b % 2 ? GRASS[2] : GRASS[3])
      }
    }
  }
}
