import { useState } from 'react'
import { ahp } from '../data/content'

export function Featured() {
  const [cur, setCur] = useState(0)
  const screen = ahp.screens[cur]
  return (
    <section className="block" id="destaque">
      <div className="wrap">
        <div className="case">
          <div className="copy fx">
            <div>
              <span className="label">Projeto principal · desde 2022</span>
              <h3 style={{ marginTop: '.8rem' }}>Arquivo Histórico Pinhalense</h3>
              <p className="desc">
                Plataforma dos cursos de História e Engenharia de Computação da Unipinhal que digitaliza e publica o
                acervo histórico de Espírito Santo do Pinhal e região. Novos documentos entram toda semana.
              </p>
              <div className="figs">
                {ahp.figures.map((f) => (
                  <div key={f.value}><b>{f.value}</b><span>{f.label}</span></div>
                ))}
              </div>
              <div className="links" style={{ marginTop: '1.4rem' }}>
                <a href={ahp.url} target="_blank" rel="noopener">Ver o site ↗</a>
              </div>
            </div>
            <dl className="specs">
              {ahp.specs.map((s) => (
                <div key={s.k} style={{ display: 'contents' }}><dt>{s.k}</dt><dd>{s.v}</dd></div>
              ))}
            </dl>
          </div>
          <div className="stage3d fx" data-tilt>
            <div className="browser">
              <div className="bar"><i /><i /><i /><span className="url">{ahp.host}{screen.path}</span></div>
              <img key={screen.src} className="shot swap" src={screen.src} width={1400} height={755}
                loading={cur === 0 ? 'lazy' : 'eager'} alt={screen.alt} />
            </div>
          </div>
          <div className="screens fx">
            <div className="tabs" role="tablist" aria-label="Telas do Arquivo Histórico Pinhalense">
              {ahp.screens.map((s, i) => (
                <button key={s.tab} type="button" role="tab" aria-selected={i === cur} onClick={() => setCur(i)}>
                  {s.tab}
                </button>
              ))}
            </div>
            <p className="note" aria-live="polite">{screen.caption}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
