'use client'

import { useEffect, useRef } from 'react'
import { Bot, TICK } from './bot'
import sheet from './parts.png'

const PIXEL = 2 // one of his pixels, in CSS pixels
const SKY = 340 // how far up a loose kite can get, in his pixels

// The little robot flying a kite in the bottom right. He's drawn on a canvas over that corner that
// never catches clicks; the button that follows him around does.
export default function KiteBot() {
  const canvasRef = useRef(null)
  const buttonRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current, button = buttonRef.current, g = canvas.getContext('2d'), page = canvas.parentElement
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    let bot, frame, last = 0, owed = 0, left = 0, top = 0, gone = false

    const draw = () => {
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.clearRect(0, 0, canvas.width, canvas.height)
      g.setTransform(PIXEL, 0, 0, PIXEL, -left * PIXEL, -top * PIXEL)
      g.imageSmoothingEnabled = false
      bot.draw(g)
      const lying = bot.isDown()
      button.style.width = `${(lying ? 54 : 34) * PIXEL}px`
      button.style.height = `${(lying ? 32 : 50) * PIXEL}px`
      button.style.transform = `translate(${(bot.x + (lying ? -13 * bot.dir : 0)) * PIXEL}px, ${Math.round(bot.y) * PIXEL}px) translate(-50%, -100%)`
    }
    const resize = () => {
      // On small screens he has his own spot under the words and scrolls with the page; see globals.css
      const under = getComputedStyle(canvas).position === 'absolute', words = page.firstElementChild.getBoundingClientRect()
      const w = Math.floor(document.documentElement.clientWidth / PIXEL), h = Math.floor((under ? page.offsetHeight : window.innerHeight) / PIXEL)
      // Elsewhere, the closer the words come down to him, the further right he keeps: clear of them at his level,
      // mostly clear at the kite's. It changes gradually so he doesn't jump as the window is resized.
      const low = under ? Infinity : h - words.bottom / PIXEL
      const clear = low < 66 ? 48 : low < 96 ? 48 - (low - 66) * 3.6 : low < 140 ? -60 : -60 - (low - 140) * 4
      bot.resize(w, h, h - 2, Math.max(0, words.right / PIXEL + clear))
      left = Math.max(0, Math.floor(bot.min) - 60)
      top = Math.max(0, h - SKY)
      canvas.width = (w - left) * PIXEL
      canvas.height = (h - top) * PIXEL
      canvas.style.transform = `translate(${left * PIXEL}px, ${top * PIXEL}px)`
      draw()
    }
    const loop = (now) => {
      frame = requestAnimationFrame(loop)
      owed = Math.min(owed + (now - last) / 1000, 0.1)
      last = now
      if (owed < TICK) return
      for (; owed >= TICK; owed -= TICK) bot.tick()
      draw()
    }
    const start = () => {
      cancelAnimationFrame(frame)
      button.hidden = calm.matches
      if (calm.matches) { bot = new Bot(image); return resize() } // standing still, kite up
      last = performance.now()
      frame = requestAnimationFrame(loop)
    }
    const poke = () => bot?.poke()

    const watcher = new ResizeObserver(resize)

    const image = new Image()
    image.src = sheet.src
    image.decode().then(() => {
      if (gone) return
      bot = new Bot(image)
      resize()
      start()
      window.addEventListener('resize', resize)
      watcher.observe(page)
      calm.addEventListener('change', start)
      button.addEventListener('click', poke)
    })

    return () => {
      gone = true
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      watcher.disconnect()
      calm.removeEventListener('change', start)
      button.removeEventListener('click', poke)
    }
  }, [])

  return (
    <>
      <canvas ref={canvasRef} className="bot" aria-hidden="true" />
      <button ref={buttonRef} className="bot-button" aria-label="Poke the robot" hidden />
    </>
  )
}
