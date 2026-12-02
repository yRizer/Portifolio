/** Peças compartilhadas para rodar a versão web do PinhalTour dentro de um iframe. */

/** Largura (em px CSS) em que o app é desenhado, como a de um celular comum. */
export const APP_WIDTH = 390

/**
 * Ajustes injetados no app (mesma origem). O build web do app lê --safe-area-* além do
 * env(safe-area-inset-*): assim emulamos as zonas seguras de um Android edge-to-edge com a
 * barra de navegação escondida, que é como o app foi feito. Os controles do Mapbox sobem para
 * cima da tab bar, como o app nativo faz com bússola e escala.
 */
export function appCss({ top = 36, bottom = 0 }: { top?: number; bottom?: number } = {}) {
  return `
:root { --safe-area-top: ${top}px; --safe-area-bottom: ${bottom}px; }
.mapboxgl-ctrl-bottom-left, .mapboxgl-ctrl-bottom-right { bottom: ${120 + bottom}px !important; }
.mapboxgl-map { z-index: 0; } /* logo do Mapbox fica por baixo da ficha do lugar */
`
}

export function injectAppCss(frame: HTMLIFrameElement, css: string) {
  try {
    const doc = frame.contentDocument
    if (!doc) return
    let style = doc.getElementById('portfolio-app-css')
    if (!style) {
      style = doc.createElement('style')
      style.id = 'portfolio-app-css'
      doc.head.appendChild(style)
    }
    style.textContent = css
  } catch {
    // outra origem: segue sem os ajustes
  }
}

/** Barra de status e câmera desenhadas por cima do app, no espaço que a zona segura deixa livre. */
export function StatusBar() {
  return (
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
  )
}

/** Telas grandes com mouse: o app roda dentro do desenho do celular. */
export const isDesktop = () => matchMedia('(min-width: 821px) and (pointer: fine)').matches
