import { useEffect, useRef, useState, type SyntheticEvent } from 'react'
import { mobileApps } from '../data/content'
import { APP_WIDTH, StatusBar, appCss, injectAppCss, isDesktop } from '../lib/appFrame'

const layers = Array.from({ length: 11 }, (_, i) => i + 1)

/** O app real só roda dentro do celular em telas grandes com mouse; no celular de verdade ficam as imagens. */
const canRunApp = () =>
  isDesktop() &&
  !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData

export function PhoneShowcase() {
  const [appIndex, setAppIndex] = useState(0)
  const current = mobileApps[appIndex]
  const { screens } = current
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  // seção perto da tela e versão web do app existe: o iframe pode ser montado
  const [near, setNear] = useState(false)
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

  // só monta o app quando a seção chega perto da tela
  useEffect(() => {
    const stage = stageRef.current
    if (!stage || !canRunApp()) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        io.disconnect()
        setNear(true)
      },
      { rootMargin: '600px 0px' },
    )
    io.observe(stage)
    return () => io.disconnect()
  }, [])

  // ao chegar perto ou trocar de app: confere se a versão web existe e carrega atrás das imagens
  useEffect(() => {
    if (!near) return
    let cancelled = false
    setApp('off')
    fetch(current.app, { method: 'HEAD' })
      .then((r) => { if (r.ok && !cancelled) setApp('loading') })
      .catch(() => {})
    return () => { cancelled = true }
  }, [near, current.app])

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
    injectAppCss(e.currentTarget, appCss())
    // dá um tempo para o React Native Web hidratar e as fontes de ícones chegarem
    setTimeout(() => setApp('on'), 700)
  }

  const pickApp = (i: number) => {
    if (i === appIndex) return
    setAppIndex(i)
    setIndex(0)
    setShowScreens(false)
  }

  return (
    <section className="block" id="mobile">
      <div className="wrap">
        <div className="mobile">
          <div className="copy fx">
            <div className="app-switch" role="tablist" aria-label="App no celular">
              {mobileApps.map((a, i) => (
                <button key={a.id} type="button" role="tab" aria-selected={i === appIndex}
                  aria-controls="mobile-app" onClick={() => pickApp(i)}>
                  {a.name}
                </button>
              ))}
            </div>
            <div id="mobile-app" role="tabpanel" className="app-copy" key={current.id}>
              <span className="label">{current.kicker}</span>
              <h3>{current.name}</h3>
              <p className="desc">{current.desc}</p>
              <span className="label" style={{ textTransform: 'none', letterSpacing: 0 }}>{current.tech}</span>
              {current.hint && <p className="app-hint-inline">{current.hint}</p>}
              <div className="links">
                <a className="btn" href={current.page} target="_blank" rel="noopener">Abrir o app ↗</a>
                {current.links.map((l) => (
                  <a key={l.href} href={l.href} target="_blank" rel="noopener">{l.label} ↗</a>
                ))}
              </div>
            </div>
          </div>
          <div className="phone-stage fx" data-tilt ref={stageRef}
            onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
            <div className="phone" role="group" aria-roledescription={live ? undefined : 'carrossel'}
              aria-label={live ? `App ${current.name} rodando no navegador` : `Telas do app ${current.name}`}>
              {layers.map((i) => <span key={i} className="layer" style={{ ['--i' as string]: i }} />)}
              <div className="screen" ref={screenRef}>
                {screens.map((s, i) => (
                  <img key={s.src} src={s.src} alt={s.caption} className={!live && i === index ? 'on' : undefined}
                    aria-hidden={live || i !== index} loading="lazy" />
                ))}
                {app !== 'off' && (
                  <iframe key={current.id} className={live ? 'app on' : 'app'} src={current.app}
                    title={`App ${current.name} (versão web)`}
                    allow="camera" onLoad={onAppLoad} tabIndex={live ? 0 : -1} aria-hidden={!live} />
                )}
                {live && <StatusBar />}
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
