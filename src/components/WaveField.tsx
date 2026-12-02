import { useEffect, useRef } from 'react'

/**
 * Fundo interativo: um campo de traços pequenos espalhados pela tela. O mouse (ou o dedo) solta
 * ondas leves que empurram os traços e os acendem por onde passam, e perto do cursor os traços
 * se viram para ele. Um canvas só, desenhado em poucos lotes por quadro; o laço para sozinho
 * quando nada se mexe e não roda com a aba escondida ou com "reduzir movimento".
 */

type Ripple = { x: number; y: number; t0: number; s: number }

const SPEED = 0.32 // px por ms da frente da onda
const LIFE = 2400 // ms de vida de cada onda
const WIDTH = 70 // largura da faixa da onda (px)
const HALO = 190 // raio da área em volta do cursor (px)
const BUCKETS = 16 // níveis de opacidade (um traço por nível a cada quadro)
const MAX_A = 0.64 // opacidade máxima de um traço

/** Pseudoaleatório fixo por célula da grade, para os traços não ficarem em fila. */
function hash(i: number, j: number) {
  const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453
  return n - Math.floor(n)
}

export function WaveField() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    let w = 0, h = 0, dpr = 1, gap = 30
    let color = '0,0,0', base = 0.1
    let raf = 0
    const ripples: Ripple[] = []
    // cursor real e cursor suavizado; "on" é a presença do cursor (some devagar quando ele sai)
    const target = { x: -1e4, y: -1e4, on: 0 }
    const cur = { x: -1e4, y: -1e4, on: 0 }
    let last = { x: -1e4, y: -1e4 }
    const buckets: number[][] = Array.from({ length: BUCKETS }, () => [])

    const readTheme = () => {
      const s = getComputedStyle(document.documentElement)
      color = s.getPropertyValue('--glow').trim() || '0,0,0'
      // no claro os traços pretos pesam mais que os brancos no escuro
      base = color.startsWith('255') ? 0.11 : 0.075
    }

    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2)
      w = innerWidth
      h = innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      gap = w < 700 ? 26 : 30
      draw(performance.now())
    }

    function draw(now: number) {
      // presença e posição do cursor com atraso suave
      cur.x += (target.x - cur.x) * 0.18
      cur.y += (target.y - cur.y) * 0.18
      cur.on += (target.on - cur.on) * 0.08
      while (ripples.length && now - ripples[0].t0 > LIFE) ripples.shift()

      for (const b of buckets) b.length = 0
      // parallax leve: o campo anda a 15% da rolagem
      const off = scrollY * 0.15
      const j0 = Math.floor(off / gap) - 1
      const rows = Math.ceil(h / gap) + 3
      const cols = Math.ceil(w / gap) + 2
      const halo2 = HALO * HALO

      for (let jj = 0; jj < rows; jj++) {
        const j = j0 + jj
        for (let i = -1; i < cols; i++) {
          const r1 = hash(i, j), r2 = hash(j, i)
          let x = (i + 0.5 + (r1 - 0.5) * 0.8) * gap
          let y = (j + 0.5 + (r2 - 0.5) * 0.8) * gap - off
          // direção de repouso: um campo de fluxo suave, igual para a mesma posição
          const wy = y + off
          let ang = Math.sin(x * 0.0042 + wy * 0.0017) * 1.1 + Math.cos(wy * 0.0051 - x * 0.0013) * 0.7
          let glow = 0
          let len = 4.5

          // ondas: cada uma empurra o traço na direção em que corre e o acende na crista
          for (const rp of ripples) {
            const age = now - rp.t0
            const dx = x - rp.x, dy = y - rp.y
            const d = Math.hypot(dx, dy) || 1
            const u = d - age * SPEED
            if (u > WIDTH * 2 || u < -WIDTH * 2) continue
            const env = Math.exp(-(u * u) / (WIDTH * WIDTH))
            const fade = (1 - age / LIFE) ** 2 * rp.s / (1 + d / 520)
            const push = Math.sin(u * 0.07) * env * fade * 9
            x += (dx / d) * push
            y += (dy / d) * push
            glow += env * fade
          }

          // perto do cursor os traços apontam para ele e acendem
          if (cur.on > 0.01) {
            const dx = x - cur.x, dy = y - cur.y
            const d2 = dx * dx + dy * dy
            if (d2 < halo2 * 4) {
              const k = Math.exp(-d2 / halo2) * cur.on
              const radial = Math.atan2(dy, dx)
              // mistura os ângulos como vetores para não dar salto em ±π
              const vx = Math.cos(ang) * (1 - k) + Math.cos(radial) * k
              const vy = Math.sin(ang) * (1 - k) + Math.sin(radial) * k
              ang = Math.atan2(vy, vx)
              glow += k * 0.55
            }
          }

          glow = Math.min(glow, 1)
          len += glow * 5
          const a = base + glow * 0.45
          const b = Math.min(BUCKETS - 1, Math.floor((a / MAX_A) * BUCKETS))
          const cx = Math.cos(ang) * len * 0.5, cy = Math.sin(ang) * len * 0.5
          buckets[b].push(x - cx, y - cy, x + cx, y + cy)
        }
      }

      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx!.clearRect(0, 0, w, h)
      ctx!.lineWidth = 1.4
      ctx!.lineCap = 'round'
      for (let b = 0; b < BUCKETS; b++) {
        const pts = buckets[b]
        if (!pts.length) continue
        ctx!.strokeStyle = `rgba(${color},${(((b + 0.5) / BUCKETS) * MAX_A).toFixed(3)})`
        ctx!.beginPath()
        for (let p = 0; p < pts.length; p += 4) {
          ctx!.moveTo(pts[p], pts[p + 1])
          ctx!.lineTo(pts[p + 2], pts[p + 3])
        }
        ctx!.stroke()
      }
    }

    const busy = () =>
      ripples.length > 0 ||
      Math.abs(target.on - cur.on) > 0.01 ||
      (cur.on > 0.01 && Math.hypot(target.x - cur.x, target.y - cur.y) > 0.5)

    const loop = (now: number) => {
      draw(now)
      raf = busy() && !document.hidden ? requestAnimationFrame(loop) : 0
    }
    const wake = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(loop) }

    const move = (x: number, y: number, strength = 1) => {
      if (reduce.matches) return
      target.x = x; target.y = y; target.on = 1
      if (cur.on < 0.01) { cur.x = x; cur.y = y } // entrou agora: o halo nasce no lugar
      const dist = Math.hypot(x - last.x, y - last.y)
      // uma onda nova a cada ~70px percorridos; mais rápido, onda mais forte
      if (dist > 70) {
        ripples.push({ x, y, t0: performance.now(), s: Math.min(1.2, 0.45 + dist / 400) * strength })
        if (ripples.length > 9) ripples.shift()
        last = { x, y }
      }
      wake()
    }
    const tap = (x: number, y: number) => {
      if (reduce.matches) return
      ripples.push({ x, y, t0: performance.now(), s: 1.1 })
      last = { x, y }
      move(x, y)
    }
    const leave = () => { target.on = 0; wake() }

    const onPointerMove = (e: PointerEvent) => { if (e.pointerType === 'mouse') move(e.clientX, e.clientY) }
    const onPointerDown = (e: PointerEvent) => tap(e.clientX, e.clientY)
    const onTouchMove = (e: TouchEvent) => { const t = e.touches[0]; if (t) move(t.clientX, t.clientY, 0.8) }
    const onScroll = () => { if (!raf) draw(performance.now()) }
    const onVisible = () => { if (!document.hidden) wake() }

    readTheme()
    resize()
    const themeObs = new MutationObserver(() => { readTheme(); draw(performance.now()) })
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    const scheme = matchMedia('(prefers-color-scheme: dark)')
    const onScheme = () => { readTheme(); draw(performance.now()) }

    addEventListener('resize', resize)
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('pointermove', onPointerMove, { passive: true })
    addEventListener('pointerdown', onPointerDown, { passive: true })
    addEventListener('touchmove', onTouchMove, { passive: true })
    addEventListener('touchend', leave, { passive: true })
    document.documentElement.addEventListener('mouseleave', leave)
    document.addEventListener('visibilitychange', onVisible)
    scheme.addEventListener('change', onScheme)

    return () => {
      cancelAnimationFrame(raf)
      themeObs.disconnect()
      removeEventListener('resize', resize)
      removeEventListener('scroll', onScroll)
      removeEventListener('pointermove', onPointerMove)
      removeEventListener('pointerdown', onPointerDown)
      removeEventListener('touchmove', onTouchMove)
      removeEventListener('touchend', leave)
      document.documentElement.removeEventListener('mouseleave', leave)
      document.removeEventListener('visibilitychange', onVisible)
      scheme.removeEventListener('change', onScheme)
    }
  }, [])

  return <canvas ref={ref} className="wave-field" aria-hidden="true" />
}
