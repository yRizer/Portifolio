import { useEffect, useRef, useState, type SyntheticEvent } from 'react'
import { pinhalTour } from '../data/content'

const layers = Array.from({ length: 11 }, (_, i) => i + 1)

/** Largura (em px CSS) em que o app é renderizado antes de ser reduzido para caber na tela do celular. */
const APP_WIDTH = 390

/**
 * Zonas seguras emuladas (em px do app), como num Android edge-to-edge com a barra de navegação
 * escondida, que é como o app foi feito: o build web do app lê --safe-area-* além do
 * env(safe-area-inset-*), que no computador é sempre 0.
 * Os controles do Mapbox sobem para cima da tab bar, como o app nativo faz com bússola e escala.
 */
const APP_CSS = `
:root { --safe-area-top: 36px; }
.mapboxgl-ctrl-bottom-left, .mapboxgl-ctrl-bottom-right { bottom: 120px !important; }
.mapboxgl-map { z-index: 0; } /* logo do Mapbox fica por baixo da ficha do lugar */
`

function injectSafeAreas(frame: HTMLIFrameElement) {
  try {
    const doc = frame.contentDocument
    if (!doc || doc.getElementById('portfolio-safe-areas')) return
    const style = doc.createElement('style')
    style.id = 'portfolio-safe-areas'
    style.textContent = APP_CSS
    doc.head.appendChild(style)
  } catch {
    // outra origem: segue sem as zonas seguras
  }
}

/** O app real só roda dentro do celular em telas grandes com mouse; no celular de verdade ficam as imagens. */
const canRunApp = () =>
  matchMedia('(min-width: 821px) and (pointer: fine)').matches &&
  !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData

export function PhoneShowcase() {
  const { screens } = pinhalTour
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  // off: só imagens · loading: iframe montado, ainda atrás das imagens · on: app visível
  const [app, setApp] = useState<'off' | 'loading' | 'on'>('off')
  const [showScreens, setShowScreens] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const screenRef = useRef<HTMLDivElement>(null)

  const live = app === 'on' && !showScreens

  // carrossel de imagens (fallback e enquanto o app carrega)
  useEffect(() => {
    if (paused || live || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % screens.length)
    }, 3500)
    return () => clearInterval(id)
  }, [paused, live, screens.length])

  // monta o app só quando a seção chega perto da tela e se a versão web existir
  useEffect(() => {
    const stage = stageRef.current
    if (!stage || !canRunApp()) return
    let cancelled = false
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        io.disconnect()
        fetch(pinhalTour.app, { method: 'HEAD' })
          .then((r) => { if (r.ok && !cancelled) setApp('loading') })
          .catch(() => {})
      },
      { rootMargin: '600px 0px' },
    )
    io.observe(stage)
    return () => { cancelled = true; io.disconnect() }
  }, [])

  // escala o app (renderizado com largura de celular) para o tamanho da tela do mockup
  useEffect(() => {
    const screen = screenRef.current
    if (!screen || app === 'off') return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      const scale = width / APP_WIDTH
      screen.style.setProperty('--app-scale', String(scale))
      screen.style.setProperty('--app-h', `${height / scale}px`)
    })
    ro.observe(screen)
    return () => ro.disconnect()
  }, [app])

  const onAppLoad = (e: SyntheticEvent<HTMLIFrameElement>) => {
    injectSafeAreas(e.currentTarget)
    // dá um tempo para o React Native Web hidratar e as fontes de ícones chegarem
    setTimeout(() => setApp('on'), 700)
  }

  return (
    <section className="block" id="mobile">
      <div className="wrap">
        <div className="mobile">
          <div className="copy fx">
            <span className="label">Também no celular · 2025</span>
            <h3>PinhalTour</h3>
            <p className="desc">
              Plataforma de turismo inteligente de Espírito Santo do Pinhal, feita em trio. O app traça rotas como a do
              Café e do Vinho com Mapbox, mostra eventos e pontos turísticos e lê QR codes dos totens.
            </p>
            <span className="label" style={{ textTransform: 'none', letterSpacing: 0 }}>
              React Native · Expo · Mapbox · TypeScript
            </span>
            <div className="links">
              <a href={pinhalTour.app} target="_blank" rel="noopener">Abrir o app ↗</a>
              <a href={pinhalTour.repo} target="_blank" rel="noopener">Código ↗</a>
            </div>
          </div>
          <div className="phone-stage fx" data-tilt ref={stageRef}
            onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
            <div className="phone" role="group" aria-roledescription={live ? undefined : 'carrossel'}
              aria-label={live ? 'App PinhalTour rodando no navegador' : 'Telas do app PinhalTour'}>
              {layers.map((i) => <span key={i} className="layer" style={{ ['--i' as string]: i }} />)}
              <div className="screen" ref={screenRef}>
                {screens.map((s, i) => (
                  <img key={s.src} src={s.src} alt={s.caption} className={!live && i === index ? 'on' : undefined}
                    aria-hidden={live || i !== index} loading="lazy" />
                ))}
                {app !== 'off' && (
                  <iframe className={live ? 'app on' : 'app'} src={pinhalTour.app} title="App PinhalTour (versão web)"
                    onLoad={onAppLoad} tabIndex={live ? 0 : -1} aria-hidden={!live} />
                )}
                {live && (
                  <div className="statusbar" aria-hidden="true">
                    <span>9:41</span>
                    <i className="camera" />
                    <svg viewBox="0 0 44 12" width="44" height="12">
                      <rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="6" width="3" height="6" rx="1" />
                      <rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" />
                      <rect x="23" y="1" width="18" height="10" rx="3" fill="none" stroke="currentColor" strokeWidth="1.2" />
                      <rect x="25" y="3" width="12" height="6" rx="1.5" /><rect x="42" y="4" width="1.5" height="4" rx=".75" />
                    </svg>
                  </div>
                )}
              </div>
            </div>
            {live ? (
              <>
                <div className="dots" />
                <p className="screen-caption" aria-live="polite">
                  App real rodando no seu navegador: clique e navegue ·{' '}
                  <button type="button" className="link-btn" onClick={() => setShowScreens(true)}>ver telas</button>
                </p>
              </>
            ) : (
              <>
                <div className="dots">
                  {screens.map((s, i) => (
                    <button key={s.src} type="button" aria-label={`Mostrar: ${s.caption}`} aria-current={i === index}
                      onClick={() => { setIndex(i); setPaused(true) }} />
                  ))}
                </div>
                <p className="screen-caption" aria-live="polite">
                  {screens[index].caption}
                  {app === 'on' && (
                    <>
                      {' · '}
                      <button type="button" className="link-btn" onClick={() => setShowScreens(false)}>usar o app</button>
                    </>
                  )}
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
