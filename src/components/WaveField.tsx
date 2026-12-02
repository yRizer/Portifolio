import { useEffect, useRef } from 'react'

/**
 * Fundo interativo: uma camada fixa de fumaça, levada por um vento suave de ruído, e o cursor
 * (ou o dedo) como uma luz grande que acende a fumaça em volta. O movimento do mouse mexe só um
 * pouco a fumaça.
 *
 * A fumaça é ruído (fBm) com distorção de domínio, calculado numa grade pequena (uma célula a
 * cada 10 a 12px) e esticado com desfoque pelo navegador. Roda a no máximo 30 quadros por segundo,
 * para com a aba escondida e fica parada (um quadro só) com "reduzir movimento".
 */

const SCALE = 1 / 240 // tamanho das nuvens: 1 unidade de ruído ≈ 240px
const LIGHT_R = 175 // raio da área iluminada pelo cursor (350px de diâmetro)
const LIGHT_TAIL = 50 // a luz fraca vai mais longe que a área principal (px)
const FRAME_MS = 1000 / 30
const STIR_FADE = 1.6 // s para a mexida do mouse sumir (~37%)

// ruído de valor 2D com tabela fixa (sem Math.random, igual a cada visita)
const PERM = new Uint8Array(512)
const VALS = new Float32Array(256)
{
  let s = 1337
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const p = Array.from({ length: 256 }, (_, i) => i)
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]] }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]
  for (let i = 0; i < 256; i++) VALS[i] = rnd()
}

function noise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y)
  const xf = x - xi, yf = y - yi
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf)
  const X = xi & 255, Y = yi & 255
  const a = VALS[PERM[PERM[X] + Y]], b = VALS[PERM[PERM[X + 1] + Y]]
  const c = VALS[PERM[PERM[X] + Y + 1]], d = VALS[PERM[PERM[X + 1] + Y + 1]]
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

/** Duas oitavas (0..1), para a distorção, que não precisa de detalhe fino. */
function fbm2(x: number, y: number) {
  return (noise(x, y) * 0.5 + noise(x * 2.03 + 5.2, y * 2.03 + 1.3) * 0.25) / 0.75
}

/** Três oitavas de ruído (0..1). */
function fbm(x: number, y: number) {
  return (noise(x, y) * 0.5 + noise(x * 2.03 + 5.2, y * 2.03 + 1.3) * 0.25 + noise(x * 4.01 + 1.7, y * 4.01 + 9.2) * 0.125) / 0.875
}

/** Curva 0→1 sem quina no começo nem no fim (smootherstep), para a luz não ter borda. */
const smoother = (x: number) => {
  if (x >= 1) return 1
  return x * x * x * (x * (x * 6 - 15) + 10)
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function WaveField() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    let gw = 0, gh = 0, CELL = 10 // px de tela por célula (12 em telas grandes)
    let sx = new Float32Array(0), sy = new Float32Array(0) // mexida do mouse (deslocamento no ruído)
    let img: ImageData | null = null
    let px = new Uint32Array(0)
    let rgb = [0, 0, 0], base = 0.1, lit = 0.5
    let raf = 0, lastFrame = 0
    const t0 = performance.now()
    // luz: posição alvo (cursor) e posição suavizada; "on" acende e apaga devagar
    const target = { x: innerWidth / 2, y: innerHeight * 0.4, on: 0 }
    const light = { ...target }
    let last: { x: number; y: number } | null = null

    const readTheme = () => {
      const g = getComputedStyle(document.documentElement).getPropertyValue('--glow').trim() || '0,0,0'
      rgb = g.split(',').map((n) => parseInt(n) || 0)
      const dark = rgb[0] > 128
      // longe da luz a fumaça some (abaixo de ~1% o canvas só mostraria degraus de cor); perto dela acende
      base = 0
      lit = dark ? 0.3 : 0.45
    }

    const resize = () => {
      CELL = innerWidth > 1280 ? 12 : 10
      gw = Math.ceil(innerWidth / CELL) + 1
      gh = Math.ceil(innerHeight / CELL) + 1
      sx = new Float32Array(gw * gh); sy = new Float32Array(gw * gh)
      canvas.width = gw
      canvas.height = gh
      img = ctx.createImageData(gw, gh)
      px = new Uint32Array(img.data.buffer)
      draw(performance.now())
    }

    function draw(now: number) {
      if (!img) return
      const dt = Math.min(0.1, (now - lastFrame) / 1000 || 0)
      lastFrame = now
      const t = reduce.matches ? 0 : (now - t0) / 1000
      // a luz segue o cursor com um pequeno atraso
      const k = 1 - Math.exp(-dt * 3) // segue o cursor devagar, sem trancos
      light.x += (target.x - light.x) * k
      light.y += (target.y - light.y) * k
      light.on += (target.on - light.on) * (1 - Math.exp(-dt * 1.5))
      const stirFade = Math.exp(-dt / STIR_FADE)

      const [r, g, b] = rgb
      const color = (b << 16) | (g << 8) | r // ImageData em little-endian: ABGR
      const lx = light.x / CELL, ly = light.y / CELL
      const inner = LIGHT_R / CELL, outer = (LIGHT_R + LIGHT_TAIL) / CELL
      const on = light.on
      const s = CELL * SCALE
      // vento: as camadas do ruído andam em direções e velocidades diferentes
      const ax = t * 0.035, ay = t * -0.02, bx = t * -0.025, by = t * 0.03, cx = t * 0.018, cy = t * 0.012

      for (let j = 0; j < gh; j++) {
        for (let i = 0; i < gw; i++) {
          const idx = j * gw + i
          const dx = i - lx, dy = j - ly
          // queda bem suave: a área principal some até 175px e uma luz fraca vai até 225px
          const dist = Math.sqrt(dx * dx + dy * dy)
          const glow = dist >= outer ? 0
            : (0.82 * (1 - smoother(dist / inner)) + 0.18 * (1 - smoother(dist / outer))) * on
          sx[idx] *= stirFade
          sy[idx] *= stirFade
          // longe da luz não há o que desenhar: pula o ruído (a maior parte da tela)
          if (base === 0 && glow < 0.002) { px[idx] = 0; continue }

          const x = i * s + sx[idx], y = j * s + sy[idx]
          // distorção de domínio: o ruído desloca o próprio ruído, o que dá o aspecto de fumaça
          const qx = fbm2(x + ax, y + ay)
          const qy = fbm2(x + 5.2 + bx, y + 1.3 + by)
          const f = fbm(x + 4 * qx + cx, y + 4 * qy + cy)
          const dens = smooth(0.42, 0.85, f)
          // só a fumaça acende; o cursor não brilha sozinho
          const a = dens * (base + lit * glow)
          px[idx] = a < 0.004 ? 0 : (((Math.min(1, a) * 255) | 0) << 24) | color
        }
      }
      ctx!.putImageData(img, 0, 0)
    }

    const busy = () => {
      // sem cursor e sem fumaça de fundo a tela fica vazia: o laço dorme até o mouse voltar
      if (base === 0 && target.on === 0 && light.on < 0.002) return false
      return !reduce.matches || Math.abs(target.on - light.on) > 0.01 || Math.hypot(target.x - light.x, target.y - light.y) > 1
    }

    const loop = (now: number) => {
      raf = 0
      if (document.hidden) return
      if (now - lastFrame >= FRAME_MS - 2) draw(now)
      if (busy()) raf = requestAnimationFrame(loop)
    }
    const wake = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(loop) }

    /** Move a luz e mexe um pouquinho a fumaça na direção do movimento. */
    const move = (x: number, y: number) => {
      target.x = x; target.y = y; target.on = 1
      if (last && !reduce.matches) {
        const mx = (x - last.x) * SCALE, my = (y - last.y) * SCALE
        const len = Math.hypot(mx, my)
        if (len > 0 && len < 0.5) {
          const ci = x / CELL, cj = y / CELL, R = 9, r2 = R * R * 0.5
          for (let j = Math.max(0, (cj - R) | 0); j < Math.min(gh, cj + R); j++) {
            for (let i = Math.max(0, (ci - R) | 0); i < Math.min(gw, ci + R); i++) {
              const w = Math.exp(-((i - ci) ** 2 + (j - cj) ** 2) / r2)
              const idx = j * gw + i
              // pouca turbulência: empurra o ruído no sentido contrário (a fumaça vai junto com o mouse)
              sx[idx] = Math.max(-0.12, Math.min(0.12, sx[idx] - mx * w * 0.35))
              sy[idx] = Math.max(-0.12, Math.min(0.12, sy[idx] - my * w * 0.35))
            }
          }
        }
      }
      last = { x, y }
      wake()
    }
    const leave = () => { target.on = 0; last = null; wake() }

    const onPointerMove = (e: PointerEvent) => { if (e.pointerType === 'mouse') move(e.clientX, e.clientY) }
    const onPointerDown = (e: PointerEvent) => { if (e.pointerType !== 'mouse') { last = null; move(e.clientX, e.clientY) } }
    const onTouchMove = (e: TouchEvent) => { const t = e.touches[0]; if (t) move(t.clientX, t.clientY) }
    const onVisible = () => { if (!document.hidden) wake() }
    const onTheme = () => { readTheme(); draw(performance.now()) }
    const onMotion = () => { draw(performance.now()); wake() }

    readTheme()
    resize()
    wake()
    const themeObs = new MutationObserver(onTheme)
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    const scheme = matchMedia('(prefers-color-scheme: dark)')

    addEventListener('resize', resize)
    addEventListener('pointermove', onPointerMove, { passive: true })
    addEventListener('pointerdown', onPointerDown, { passive: true })
    addEventListener('touchmove', onTouchMove, { passive: true })
    addEventListener('touchend', leave, { passive: true })
    document.documentElement.addEventListener('mouseleave', leave)
    document.addEventListener('visibilitychange', onVisible)
    scheme.addEventListener('change', onTheme)
    reduce.addEventListener('change', onMotion)

    return () => {
      cancelAnimationFrame(raf)
      themeObs.disconnect()
      removeEventListener('resize', resize)
      removeEventListener('pointermove', onPointerMove)
      removeEventListener('pointerdown', onPointerDown)
      removeEventListener('touchmove', onTouchMove)
      removeEventListener('touchend', leave)
      document.documentElement.removeEventListener('mouseleave', leave)
      document.removeEventListener('visibilitychange', onVisible)
      scheme.removeEventListener('change', onTheme)
      reduce.removeEventListener('change', onMotion)
    }
  }, [])

  return <canvas ref={ref} className="wave-field" aria-hidden="true" />
}
