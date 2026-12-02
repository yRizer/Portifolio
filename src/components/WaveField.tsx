import { useEffect, useRef } from 'react'

/**
 * Fundo interativo: o mouse (ou o dedo) deixa um rastro de fumaça de luz que se espalha em ondas
 * suaves e some devagar. É uma simulação pequena numa grade de baixa resolução (uma célula a cada
 * 8px): a densidade da fumaça é carregada por um campo de vento sem divergência (curl noise) mais o
 * empurrão do cursor. O canvas tem o tamanho da grade e o navegador o estica com suavização, então
 * o custo é baixo. O laço para quando a fumaça some e não roda com a aba escondida nem com
 * "reduzir movimento".
 */

const CELL = 8 // px de tela por célula
const FADE = 2.2 // s para a fumaça cair a ~37%
const PUSH_FADE = 0.7 // s para o empurrão do cursor cair a ~37%
const SPLAT = 3.2 // raio (em células) da fumaça solta pelo cursor

export function WaveField() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    let gw = 0, gh = 0
    let dens = new Float32Array(0), next = new Float32Array(0)
    let ux = new Float32Array(0), uy = new Float32Array(0) // empurrão do cursor (células/s)
    let img: ImageData | null = null
    let px = new Uint32Array(0)
    let rgb = [0, 0, 0], maxA = 0.2
    let raf = 0, prev = 0, active = false
    let last: { x: number; y: number } | null = null

    const readTheme = () => {
      const g = getComputedStyle(document.documentElement).getPropertyValue('--glow').trim() || '0,0,0'
      rgb = g.split(',').map((n) => parseInt(n) || 0)
      // escuro: luz branca sobre o preto; claro: névoa cinza bem leve sobre o branco
      maxA = rgb[0] > 128 ? 0.6 : 0.24
    }

    const resize = () => {
      gw = Math.ceil(innerWidth / CELL) + 1
      gh = Math.ceil(innerHeight / CELL) + 1
      const n = gw * gh
      dens = new Float32Array(n); next = new Float32Array(n)
      ux = new Float32Array(n); uy = new Float32Array(n)
      canvas.width = gw
      canvas.height = gh
      img = ctx.createImageData(gw, gh)
      px = new Uint32Array(img.data.buffer)
      ctx.clearRect(0, 0, gw, gh)
    }

    /** Amostra bilinear da densidade em coordenadas de célula. */
    const sample = (x: number, y: number) => {
      if (x < 0) x = 0; else if (x > gw - 1.001) x = gw - 1.001
      if (y < 0) y = 0; else if (y > gh - 1.001) y = gh - 1.001
      const i = x | 0, j = y | 0, fx = x - i, fy = y - j, k = j * gw + i
      const a = dens[k] + (dens[k + 1] - dens[k]) * fx
      const b = dens[k + gw] + (dens[k + gw + 1] - dens[k + gw]) * fx
      return a + (b - a) * fy
    }

    const step = (dt: number, t: number) => {
      const fade = Math.exp(-dt / FADE)
      const pfade = Math.exp(-dt / PUSH_FADE)
      let alive = 0
      for (let j = 0; j < gh; j++) {
        for (let i = 0; i < gw; i++) {
          const k = j * gw + i
          // vento sem divergência: derivadas de um potencial feito de senos que muda devagar
          const X = i * 0.08, Y = j * 0.08
          const vx = Math.cos(Y * 1.3 + t * 0.21) * 1.3 + Math.cos(X * 0.7 + Y * 0.9 - t * 0.17) * 0.9
          const vy = -Math.cos(X * 1.1 - t * 0.19) * 1.1 - Math.cos(X * 0.7 + Y * 0.9 - t * 0.17) * 0.7 - 0.9
          // a fumaça é levada pelo vento + empurrão do cursor (semi-lagrangiano: olha de onde veio)
          const sx = i - (vx * 3.4 + ux[k]) * dt
          const sy = j - (vy * 3.4 + uy[k]) * dt
          const d = sample(sx, sy) * fade
          next[k] = d
          if (d > alive) alive = d
          ux[k] *= pfade
          uy[k] *= pfade
        }
      }
      const tmp = dens; dens = next; next = tmp
      return alive
    }

    const render = () => {
      if (!img) return
      const [r, g, b] = rgb
      const base = (b << 16) | (g << 8) | r // little-endian: ABGR
      for (let k = 0; k < px.length; k++) {
        const d = dens[k]
        if (d < 0.003) { px[k] = 0; continue }
        // curva suave: o miolo fica claro e as bordas se desfazem
        const a = (1 - Math.exp(-d * 2.2)) * maxA
        px[k] = (((a * 255) | 0) << 24) | base
      }
      ctx.putImageData(img, 0, 0)
    }

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000 || 0.016)
      prev = now
      const alive = step(dt, now / 1000)
      render()
      active = alive > 0.004 && !document.hidden
      raf = active ? requestAnimationFrame(loop) : 0
      if (!active) { dens.fill(0); render() }
    }
    const wake = () => {
      if (raf || document.hidden) return
      prev = performance.now()
      raf = requestAnimationFrame(loop)
    }

    /** Solta fumaça e empurrão ao longo do caminho do cursor, para o rastro sair contínuo. */
    const emit = (x: number, y: number, power = 1) => {
      if (reduce.matches || !gw) return
      const cx = x / CELL, cy = y / CELL
      const from = last ?? { x: cx, y: cy }
      const dx = cx - from.x, dy = cy - from.y
      const dist = Math.hypot(dx, dy)
      last = { x: cx, y: cy }
      if (dist > 60) return // pulo (cursor entrou de outro lugar): só reposiciona
      const steps = Math.max(1, Math.ceil(dist / 1.5))
      const amount = Math.min(0.7, 0.1 + dist * 0.045) * power / steps
      // empurrão na direção do movimento, limitado para não virar rajada
      const sp = Math.min(dist, 12) * 6
      const vx = dist ? (dx / dist) * sp : 0, vy = dist ? (dy / dist) * sp : 0
      const R = Math.ceil(SPLAT * 2), r2 = SPLAT * SPLAT
      for (let s = 1; s <= steps; s++) {
        const px0 = from.x + (dx * s) / steps, py0 = from.y + (dy * s) / steps
        const i0 = Math.round(px0), j0 = Math.round(py0)
        for (let j = Math.max(0, j0 - R); j <= Math.min(gh - 1, j0 + R); j++) {
          for (let i = Math.max(0, i0 - R); i <= Math.min(gw - 1, i0 + R); i++) {
            const ddx = i - px0, ddy = j - py0
            const w = Math.exp(-(ddx * ddx + ddy * ddy) / r2)
            if (w < 0.02) continue
            const k = j * gw + i
            dens[k] = Math.min(1.6, dens[k] + amount * w)
            ux[k] += (vx - ux[k]) * w * 0.5
            uy[k] += (vy - uy[k]) * w * 0.5
          }
        }
      }
      wake()
    }

    const onPointerMove = (e: PointerEvent) => { if (e.pointerType === 'mouse') emit(e.clientX, e.clientY) }
    const onPointerDown = (e: PointerEvent) => { last = null; emit(e.clientX, e.clientY, 2) }
    const onTouchMove = (e: TouchEvent) => { const t = e.touches[0]; if (t) emit(t.clientX, t.clientY, 1.4) }
    const onLeave = () => { last = null }
    const onVisible = () => { if (!document.hidden && dens.some((d) => d > 0.004)) wake() }
    const onTheme = () => { readTheme(); if (!raf) render() }

    readTheme()
    resize()
    const themeObs = new MutationObserver(onTheme)
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    const scheme = matchMedia('(prefers-color-scheme: dark)')

    addEventListener('resize', resize)
    addEventListener('pointermove', onPointerMove, { passive: true })
    addEventListener('pointerdown', onPointerDown, { passive: true })
    addEventListener('touchmove', onTouchMove, { passive: true })
    addEventListener('touchend', onLeave, { passive: true })
    document.documentElement.addEventListener('mouseleave', onLeave)
    document.addEventListener('visibilitychange', onVisible)
    scheme.addEventListener('change', onTheme)

    return () => {
      cancelAnimationFrame(raf)
      themeObs.disconnect()
      removeEventListener('resize', resize)
      removeEventListener('pointermove', onPointerMove)
      removeEventListener('pointerdown', onPointerDown)
      removeEventListener('touchmove', onTouchMove)
      removeEventListener('touchend', onLeave)
      document.documentElement.removeEventListener('mouseleave', onLeave)
      document.removeEventListener('visibilitychange', onVisible)
      scheme.removeEventListener('change', onTheme)
    }
  }, [])

  return <canvas ref={ref} className="wave-field" aria-hidden="true" />
}
