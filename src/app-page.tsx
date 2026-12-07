import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { mobileApps, type MobileApp } from './data/content'
import { APP_WIDTH, StatusBar, appCss, injectAppCss, isDesktop } from './lib/appFrame'
import './styles/global.css'

/** Qual app mostrar: app/ é o PinhalTour, app/?app=vinicola o da Vinícola. */
const current: MobileApp =
  mobileApps.find((a) => a.id === new URLSearchParams(location.search).get('app')) ?? mobileApps[0]
/** Esta página fica em app/, ao lado da pasta do app (o BASE_URL relativo não serve aqui). */
const APP_SRC = current.pageSrc

/** Altura em que o app é desenhado no computador (um celular de 390 × 844). */
const APP_HEIGHT = 844
const layers = Array.from({ length: 11 }, (_, i) => i + 1)

/** Zonas seguras reais do aparelho (notch, barra de status), lidas na página que hospeda o app. */
function readDeviceInsets() {
  const probe = document.createElement('div')
  probe.style.cssText =
    'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)'
  document.body.appendChild(probe)
  const { paddingTop, paddingBottom } = getComputedStyle(probe)
  probe.remove()
  return { top: parseInt(paddingTop) || 0, bottom: parseInt(paddingBottom) || 0 }
}

/** Computador: o app dentro do celular, no tamanho real (ou reduzido para caber na altura da janela). */
function DesktopApp() {
  const [scale, setScale] = useState(1)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const fit = () => setScale(Math.min(1, (innerHeight - 200) / APP_HEIGHT))
    fit()
    addEventListener('resize', fit)
    return () => removeEventListener('resize', fit)
  }, [])

  return (
    <main className="app-page">
      <header className="app-top">
        <a href="../">← Portfólio</a>
        <strong>{current.name}</strong>
        <a href={current.links[0].href} target="_blank" rel="noopener">Código ↗</a>
      </header>
      <div className="phone app-phone"
        style={{ width: APP_WIDTH * scale + 22, height: APP_HEIGHT * scale + 22 }}>
        {layers.map((i) => <span key={i} className="layer" style={{ ['--i' as string]: i }} />)}
        <div className="screen" style={{ ['--app-scale' as string]: scale, ['--app-h' as string]: `${APP_HEIGHT}px` }}>
          <iframe className={ready ? 'app on' : 'app'} src={APP_SRC} title={`App ${current.name} (versão web)`}
            allow="camera; fullscreen"
            onLoad={(e) => { injectAppCss(e.currentTarget, appCss()); setTimeout(() => setReady(true), 500) }} />
          {ready && <StatusBar />}
        </div>
      </div>
      <p className="app-hint">
        App real (React Native + Expo) rodando no seu navegador: clique e navegue. No celular, ele abre em tela cheia.
        {current.hint && <><br />{current.hint}</>}
      </p>
    </main>
  )
}

/** Celular: o app ocupa a tela toda e, no primeiro toque, pede tela cheia para esconder as barras do navegador. */
function MobileApp() {
  const frame = useRef<HTMLIFrameElement>(null)

  useEffect(() => {
    const sync = () => {
      if (frame.current) injectAppCss(frame.current, appCss(readDeviceInsets()))
    }
    addEventListener('resize', sync)
    document.addEventListener('fullscreenchange', sync)
    return () => {
      removeEventListener('resize', sync)
      document.removeEventListener('fullscreenchange', sync)
    }
  }, [])

  const onLoad = () => {
    const el = frame.current
    if (!el) return
    injectAppCss(el, appCss(readDeviceInsets()))
    // Tela cheia só pode ser pedida a partir de um toque; o toque dentro do app (mesma origem) vale.
    // No iPhone o Safari não permite tela cheia em páginas: lá vale "Adicionar à Tela de Início".
    if (!document.fullscreenEnabled) return
    el.contentDocument?.addEventListener('pointerup', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {})
      }
    }, { once: true })
  }

  return (
    <iframe ref={frame} className="app-full" src={APP_SRC} title={`App ${current.name} (versão web)`}
      allow="camera; fullscreen" onLoad={onLoad} />
  )
}

function AppPage() {
  const [desktop] = useState(isDesktop)
  useEffect(() => {
    if (current === mobileApps[0]) return
    document.title = `${current.name} · App do TCC (versão web)`
    document.querySelector('meta[name="theme-color"][media]')?.setAttribute('content', '#7B1E3A')
  }, [])
  useEffect(() => {
    document.body.classList.toggle('app-body-full', !desktop)
  }, [desktop])
  return desktop ? <DesktopApp /> : <MobileApp />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppPage />
  </StrictMode>,
)
