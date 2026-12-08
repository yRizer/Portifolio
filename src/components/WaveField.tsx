import { useEffect, useRef } from 'react'

/**
 * Fundo interativo: uma camada fixa de fumaça, levada por um vento suave de ruído. O cursor (ou o
 * dedo) e a luz que cresce na apresentação inicial acendem a fumaça; a luz em si não aparece. O
 * movimento do mouse mexe só um pouco a fumaça. A luz é uma bola de gelatina (soft body): o centro
 * segue o cursor numa mola e a borda é um anel de 24 pontos com molas próprias, que amassa e fica
 * em forma de gota quando arranca ou freia e balança ao parar, sem se alinhar à direção do
 * movimento. Cada clique solta uma onda de luz, como uma gota pingando na água, e dá um tranco na
 * bola. Os valores ficam em `window.fumaca` para testes.
 *
 * A fumaça é ruído (fBm) com distorção de domínio, calculado numa grade pequena (uma célula a
 * cada 10 a 12px) e esticado com desfoque pelo navegador. Roda a no máximo 30 quadros por segundo,
 * para com a aba escondida e fica parada (um quadro só) com "reduzir movimento".
 */

const FRAME_MS = 1000 / 30
const STIR_FADE = 1.6 // s para a mexida do mouse sumir (~37%)

// ruído de valor 2D com seed sorteada a cada carregamento da página (fumaça diferente a cada visita)
const PERM = new Uint8Array(512)
const VALS = new Float32Array(256)
/** Seed do ruído deste carregamento (1..2147483646). */
const SEED = 1 + Math.floor(Math.random() * 2147483646)
{
  let s = SEED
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

export type FumacaTema = { fundo: number; luz: number }
export type FumacaGelatina = {
  rigidez: number
  amortecimento: number
  amassar: number
  elasticidade: number
  balanco: number
  inercia: number
  coesao: number
  tranco: number
}
export type FumacaOnda = {
  forca: number
  velocidade: number
  largura: number
  duracao: number
  aneis: number
  espacamento: number
  distorcao: number
}
export type FumacaConfig = {
  escuro: FumacaTema
  claro: FumacaTema
  raio: number
  cauda: number
  apresentacao: number
  seguir: number
  densidadeMin: number
  densidadeMax: number
  escala: number
  vento: number
  mexida: number
  desfoque: number
  gelatina: FumacaGelatina
  onda: FumacaOnda
  /** Solta uma onda no ponto (px da janela); sem argumentos, no centro da tela. */
  pingar: (x?: number, y?: number) => void
  reset: () => void
}

/**
 * Valores ajustáveis. Ficam em `window.fumaca` para testar pelo console do navegador
 * (ex.: `fumaca.claro.luz = 0.9`); valem a partir do próximo quadro. `fumaca.reset()` volta ao padrão.
 */
const DEFAULTS = {
  escuro: { fundo: 0.02, luz: 0.3 }, // opacidade da fumaça longe da luz e o quanto a luz a acende
  claro: { fundo: 0.1, luz: 0.7 },
  raio: 175, // raio da área iluminada pelo cursor (px): 350px de diâmetro
  cauda: 50, // até onde a luz fraca vai além do raio (px)
  apresentacao: 0.85, // força da luz que cresce na apresentação inicial (0 desliga)
  seguir: 3, // velocidade com que a luz acende e apaga (maior = mais rápido)
  densidadeMin: 0.42, // abaixo disso o ruído vira ar limpo
  densidadeMax: 0.85, // acima disso a fumaça é densa; aproximar os dois dá mais contraste/detalhe
  escala: 240, // tamanho das nuvens (px por unidade de ruído)
  vento: 1.5, // velocidade do vento
  mexida: 0.35, // quanto o movimento do mouse empurra a fumaça
  desfoque: 4, // desfoque do canvas (px)
  // luz que segue o cursor como gelatina
  gelatina: {
    rigidez: 10, // força da mola que puxa a luz até o cursor (maior = alcança mais rápido)
    amortecimento: 0.55, // 1 = chega sem balançar; menor = balança mais antes de parar
    amassar: 6, // quanto a bola estica ao arrancar e amassa ao frear (tranco, no eixo do movimento)
    elasticidade: 2.4, // oscilações por segundo da borda (maior = gelatina mais firme)
    balanco: 0.18, // amortecimento da borda: 1 = volta sem balançar; menor = treme mais ao parar
    inercia: 3, // quanto arrancar e frear deixam a bola em forma de gota
    coesao: 30, // quanto cada ponto da borda puxa os vizinhos (borda mais lisa)
    tranco: 2.5, // força com que o clique sacode a bola (0 desliga)
  },
  // onda de luz ao clicar, como uma gota pingando
  onda: {
    forca: 0.9, // brilho do anel (0 desliga o efeito)
    velocidade: 420, // px por segundo que o anel abre
    largura: 26, // espessura do anel (px)
    duracao: 1.6, // segundos até a onda sumir
    aneis: 3, // quantos anéis seguem o primeiro
    espacamento: 0.22, // segundos entre um anel e o próximo
    distorcao: 0.06, // quanto o anel empurra a fumaça (efeito de água)
  },
}

function makeConfig(): FumacaConfig {
  const c = structuredClone(DEFAULTS) as Omit<FumacaConfig, 'reset' | 'pingar'>
  return Object.assign(c, {
    pingar() {},
    reset() { Object.assign(this, structuredClone(DEFAULTS)) },
  })
}

export function WaveField() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const cfg = makeConfig()
    const w = window as Window & { fumaca?: FumacaConfig }
    w.fumaca = cfg
    console.info('%cFumaça do fundo: ajuste pelo console em window.fumaca (ex.: fumaca.claro.luz = 0.9; fumaca.gelatina.amortecimento = 0.3; fumaca.onda.forca = 1; fumaca.pingar(); fumaca.reset())', 'color:#888')

    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    const stage = document.getElementById('stage')
    let gw = 0, gh = 0, CELL = 10 // px de tela por célula (12 em telas grandes)
    let sx = new Float32Array(0), sy = new Float32Array(0) // mexida do mouse (deslocamento no ruído)
    let img: ImageData | null = null
    let px = new Uint32Array(0)
    let rgb = [0, 0, 0], dark = true
    let raf = 0, lastFrame = 0, blur = -1
    const t0 = performance.now()
    // luz do cursor: posição alvo e posição suavizada; "on" acende e apaga devagar
    const target = { x: innerWidth / 2, y: innerHeight * 0.4, on: 0 }
    const light = { ...target, vx: 0, vy: 0 }
    // borda da bola: raio de cada ponto do anel (1 = raio normal) e a velocidade com que ele muda
    const N = 24
    const ringR = new Float32Array(N + 1).fill(1) // N+1: o último repete o primeiro na leitura
    const ringV = new Float32Array(N)
    const ringCos = Float32Array.from({ length: N }, (_, i) => Math.cos((i / N) * Math.PI * 2))
    const ringSin = Float32Array.from({ length: N }, (_, i) => Math.sin((i / N) * Math.PI * 2))
    let ringMoving = false
    // arrancada e freada: a bola só leva "trancos" nesses dois momentos (direção fixa no instante
    // do tranco); no meio do caminho nada a deforma, então ela nunca acompanha a direção
    const run = { on: false, peak: 0, ux: 1, uy: 0 }
    /** Tranco na borda: gota (frente/traseira) e estica (+) ou amassa (-) no eixo (ux, uy). */
    const kick = (ux: number, uy: number, drop: number, stretch: number) => {
      for (let i = 0; i < N; i++) {
        const c = ringCos[i] * ux + ringSin[i] * uy
        ringV[i] += drop * c + stretch * (2 * c * c - 1)
      }
    }
    let last: { x: number; y: number } | null = null
    // ondas de clique ainda visíveis (posição em px e instante em s)
    let ripples: { x: number; y: number; t: number }[] = []
    const ripplesLife = () => cfg.onda.duracao + Math.max(0, cfg.onda.aneis - 1) * cfg.onda.espacamento

    const readTheme = () => {
      const g = getComputedStyle(document.documentElement).getPropertyValue('--glow').trim() || '0,0,0'
      rgb = g.split(',').map((n) => parseInt(n) || 0)
      dark = rgb[0] > 128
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

    /**
     * Luz da apresentação: o mesmo brilho que antes era um degradê (.beam), agora acendendo a fumaça.
     * Nasce embaixo da tela e cresce com o scroll (--p); some na saída (--x).
     */
    const stageLight = () => {
      if (!stage || cfg.apresentacao <= 0) return null
      const p = parseFloat(stage.style.getPropertyValue('--p')) || 0
      const xOut = parseFloat(stage.style.getPropertyValue('--x')) || 0
      const r = stage.getBoundingClientRect()
      if (r.bottom <= 0 || xOut >= 1) return null
      const vmax = Math.max(innerWidth, innerHeight)
      const scale = 0.35 + p * 0.9
      return {
        x: r.left + r.width / 2,
        y: r.top - r.height * 0.2 + vmax * 0.7,
        rad: vmax * 0.7 * scale * 0.72, // o degradê antigo ficava transparente a ~70% do raio
        power: cfg.apresentacao * (1 - xOut),
      }
    }

    function draw(now: number) {
      if (!img) return
      const dt = Math.min(0.1, (now - lastFrame) / 1000 || 0)
      lastFrame = now
      const t = reduce.matches ? 0 : ((now - t0) / 1000) * cfg.vento
      // o centro da bola segue o cursor numa mola amortecida: chega devagar e balança um pouco
      const gel = cfg.gelatina
      const kSpring = Math.max(0.1, gel.rigidez)
      const damp = 2 * Math.max(0, gel.amortecimento) * Math.sqrt(kSpring)
      const still = reduce.matches
      const wR = Math.PI * 2 * Math.max(0.2, gel.elasticidade), kR = wR * wR
      const cR = 2 * Math.max(0, gel.balanco) * wR
      const kN = Math.max(0, gel.coesao)
      const drop = Math.max(0, gel.inercia), squash = Math.max(0, gel.amassar)
      let maxV = 0
      for (let n = 0, steps = Math.max(1, Math.ceil(dt / 0.008)), h = dt / steps; n < steps; n++) {
        const ax = (target.x - light.x) * kSpring - light.vx * damp
        const ay = (target.y - light.y) * kSpring - light.vy * damp
        light.vx += ax * h
        light.vy += ay * h
        light.x += light.vx * h
        light.y += light.vy * h
        if (still) continue
        // borda: cada ponto quer voltar ao círculo e só se deforma com os trancos de arrancar e frear
        const vm = Math.hypot(light.vx, light.vy)
        if (!run.on && vm > 220) {
          // arrancou: a traseira fica para trás (gota) e ela estica no sentido do movimento
          run.on = true; run.peak = vm; run.ux = light.vx / vm; run.uy = light.vy / vm
          const f = Math.min(1, Math.hypot(target.x - light.x, target.y - light.y) / 250)
          kick(run.ux, run.uy, -drop * f, squash * f)
        } else if (run.on) {
          if (vm > run.peak) { run.peak = vm; run.ux = light.vx / vm; run.uy = light.vy / vm }
          if (vm < run.peak * 0.3) {
            // freou: a frente continua indo (gota para frente) e ela amassa
            run.on = false
            const f = Math.min(1, run.peak / 1500)
            kick(run.ux, run.uy, drop * f, -squash * f)
          }
        }
        maxV = 0
        for (let i = 0; i < N; i++) {
          const r = ringR[i]
          const nb = ringR[i ? i - 1 : N - 1] + ringR[(i + 1) % N] - 2 * r
          const acc = kR * (1 - r) - cR * ringV[i] + kN * nb
          ringV[i] += acc * h
          maxV = Math.max(maxV, Math.abs(ringV[i]))
        }
        for (let i = 0; i < N; i++) ringR[i] = Math.min(1.8, Math.max(0.45, ringR[i] + ringV[i] * h))
      }
      if (still) { ringR.fill(1); ringV.fill(0) }
      ringR[N] = ringR[0]
      ringMoving = maxV > 0.01 || Math.hypot(light.vx, light.vy) > 2
      let ringMax = 0
      for (let i = 0; i < N; i++) ringMax = Math.max(ringMax, ringR[i])
      light.on += (target.on - light.on) * (1 - Math.exp(-dt * Math.max(0.1, cfg.seguir) * 0.5))
      const toIdx = N / (Math.PI * 2)
      // ondas de clique
      const nowS = now / 1000
      const life = ripplesLife()
      if (ripples.length) ripples = ripples.filter((rp) => nowS - rp.t < life)
      const onda = cfg.onda
      const rings: { x: number; y: number; r: number; a: number }[] = []
      if (onda.forca > 0 && !reduce.matches) {
        for (const rp of ripples) {
          for (let n = 0; n < Math.max(1, Math.round(onda.aneis)); n++) {
            const age = nowS - rp.t - n * onda.espacamento
            if (age <= 0 || age > onda.duracao) continue
            const fade = (1 - smoother(age / onda.duracao)) * Math.min(1, age * 12) // nasce rápido, some devagar
            rings.push({ x: rp.x / CELL, y: rp.y / CELL, r: (age * onda.velocidade) / CELL, a: fade * onda.forca * Math.pow(0.6, n) })
          }
        }
      }
      const ringW = Math.max(1, onda.largura / CELL)
      const stirFade = Math.exp(-dt / STIR_FADE)
      if (cfg.desfoque !== blur) { blur = cfg.desfoque; canvas!.style.filter = `blur(${blur}px)` }

      const tema = dark ? cfg.escuro : cfg.claro
      const base = tema.fundo, lit = tema.luz
      const [r, g, b] = rgb
      const color = (b << 16) | (g << 8) | r // ImageData em little-endian: ABGR
      const lx = light.x / CELL, ly = light.y / CELL
      const inner = cfg.raio / CELL, outer = (cfg.raio + cfg.cauda) / CELL
      const on = light.on
      const sl = stageLight()
      const slx = sl ? sl.x / CELL : 0, sly = sl ? sl.y / CELL : 0
      const slr = sl ? Math.max(1, sl.rad / CELL) : 1, slp = sl ? sl.power : 0
      const s = CELL / cfg.escala
      const dMin = cfg.densidadeMin, dMax = Math.max(dMin + 0.01, cfg.densidadeMax)
      // vento: as camadas do ruído andam em direções e velocidades diferentes
      const ax = t * 0.035, ay = t * -0.02, bx = t * -0.025, by = t * 0.03, cx = t * 0.018, cy = t * 0.012

      for (let j = 0; j < gh; j++) {
        for (let i = 0; i < gw; i++) {
          const idx = j * gw + i
          sx[idx] *= stirFade
          sy[idx] *= stirFade

          // luz do cursor: área principal até o raio e uma luz fraca até raio + cauda, sem borda
          let glow = 0
          if (on > 0.002) {
            const ddx = i - lx, ddy = j - ly
            let dist = Math.sqrt(ddx * ddx + ddy * ddy)
            if (dist < outer * ringMax) {
              if (dist > 0.5) {
                // forma da bola: o raio naquele ângulo, interpolado entre os dois pontos do anel
                let f = Math.atan2(ddy, ddx) * toIdx
                if (f < 0) f += N
                const k = f | 0, fr = f - k
                dist /= ringR[k] + (ringR[k + 1] - ringR[k]) * fr
              }
              if (dist < outer) glow = (0.82 * (1 - smoother(dist / inner)) + 0.18 * (1 - smoother(dist / outer))) * on
            }
          }
          // ondas de clique: anéis de luz que abrem a partir do ponto e empurram a fumaça
          let ox = 0, oy = 0
          for (let n = 0; n < rings.length; n++) {
            const rg = rings[n]
            const dx = i - rg.x, dy = j - rg.y
            const dist = Math.sqrt(dx * dx + dy * dy)
            const d = (dist - rg.r) / ringW
            if (d < -3 || d > 3) continue
            const band = Math.exp(-d * d)
            glow = 1 - (1 - glow) * (1 - band * rg.a)
            if (dist > 0.01) {
              const push = onda.distorcao * band * rg.a * d * -1
              ox += (dx / dist) * push
              oy += (dy / dist) * push
            }
          }
          // luz da apresentação, somada como duas luzes (sem passar de 1)
          if (slp > 0) {
            const dx = i - slx, dy = j - sly
            const dist = Math.sqrt(dx * dx + dy * dy)
            if (dist < slr) glow = 1 - (1 - glow) * (1 - (1 - smoother(dist / slr)) * slp)
          }
          // longe de qualquer luz e sem fumaça de fundo não há o que desenhar: pula o ruído
          if (base <= 0 && glow < 0.002) { px[idx] = 0; continue }

          const x = i * s + sx[idx] + ox, y = j * s + sy[idx] + oy
          // distorção de domínio: o ruído desloca o próprio ruído, o que dá o aspecto de fumaça
          const qx = fbm2(x + ax, y + ay)
          const qy = fbm2(x + 5.2 + bx, y + 1.3 + by)
          const f = fbm(x + 4 * qx + cx, y + 4 * qy + cy)
          const dens = smooth(dMin, dMax, f)
          // só a fumaça acende; a luz em si não aparece
          const a = dens * (base + lit * glow)
          px[idx] = a < 0.004 ? 0 : (((Math.min(1, a) * 255) | 0) << 24) | color
        }
      }
      ctx!.putImageData(img, 0, 0)
    }

    const busy = () => {
      const tema = dark ? cfg.escuro : cfg.claro
      const moving = Math.abs(target.on - light.on) > 0.01 || Math.hypot(target.x - light.x, target.y - light.y) > 1
        || ringMoving || ripples.length > 0
      if (reduce.matches) return moving
      // fumaça de fundo ou luz da apresentação na tela: a fumaça anda sempre
      if (tema.fundo > 0 || stageLight()) return true
      // sem nada aceso, ou com a bola parada, o laço dorme até o mouse voltar
      return moving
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
        const mx = (x - last.x) / cfg.escala, my = (y - last.y) / cfg.escala
        const len = Math.hypot(mx, my)
        if (len > 0 && len < 0.5) {
          const ci = x / CELL, cj = y / CELL, R = 9, r2 = R * R * 0.5
          for (let j = Math.max(0, (cj - R) | 0); j < Math.min(gh, cj + R); j++) {
            for (let i = Math.max(0, (ci - R) | 0); i < Math.min(gw, ci + R); i++) {
              const wgt = Math.exp(-((i - ci) ** 2 + (j - cj) ** 2) / r2)
              const idx = j * gw + i
              // pouca turbulência: empurra o ruído no sentido contrário (a fumaça vai junto com o mouse)
              sx[idx] = Math.max(-0.12, Math.min(0.12, sx[idx] - mx * wgt * cfg.mexida))
              sy[idx] = Math.max(-0.12, Math.min(0.12, sy[idx] - my * wgt * cfg.mexida))
            }
          }
        }
      }
      last = { x, y }
      wake()
    }
    const leave = () => { target.on = 0; last = null; wake() }

    /** Onda de luz no ponto do clique. */
    const ping = (x: number, y: number) => {
      if (reduce.matches || cfg.onda.forca <= 0) return
      ripples.push({ x, y, t: performance.now() / 1000 })
      // tranco na bola: amassa e alonga a borda (modo de 2 lobos), que volta tremendo
      const tr = cfg.gelatina.tranco
      if (tr > 0 && Math.hypot(x - light.x, y - light.y) < (cfg.raio + cfg.cauda) * 1.5) {
        for (let i = 0; i < N; i++) ringV[i] += tr * (ringCos[i] * ringCos[i] - ringSin[i] * ringSin[i]) - tr * 0.4
      }
      if (ripples.length > 8) ripples.shift()
      wake()
    }
    cfg.pingar = (x = innerWidth / 2, y = innerHeight / 2) => ping(x, y)

    const onPointerMove = (e: PointerEvent) => { if (e.pointerType === 'mouse') move(e.clientX, e.clientY) }
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') { last = null; move(e.clientX, e.clientY) }
      if (e.button === 0) ping(e.clientX, e.clientY)
    }
    const onTouchMove = (e: TouchEvent) => { const t = e.touches[0]; if (t) move(t.clientX, t.clientY) }
    const onVisible = () => { if (!document.hidden) wake() }
    const onTheme = () => { readTheme(); draw(performance.now()); wake() }
    const onMotion = () => { draw(performance.now()); wake() }
    const onScroll = () => wake()

    readTheme()
    resize()
    wake()
    const themeObs = new MutationObserver(onTheme)
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    const scheme = matchMedia('(prefers-color-scheme: dark)')
    // mudanças feitas pelo console também acordam o laço
    const poke = setInterval(wake, 500)

    addEventListener('resize', resize)
    addEventListener('scroll', onScroll, { passive: true })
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
      clearInterval(poke)
      themeObs.disconnect()
      if (w.fumaca === cfg) delete w.fumaca
      removeEventListener('resize', resize)
      removeEventListener('scroll', onScroll)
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
