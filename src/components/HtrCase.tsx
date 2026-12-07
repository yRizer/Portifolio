import { useState } from 'react'
import { htr, htrScreens, type ReviewPart } from '../data/content'

/** Trechos da linha: no rascunho, os erros do modelo aparecem marcados; na revisão, a correção da pessoa. */
function Line({ parts, reviewed }: { parts: ReviewPart[]; reviewed: boolean }) {
  return (
    <>
      {parts.map((p, i) =>
        typeof p === 'string' ? (
          <span key={i}>{p}</span>
        ) : reviewed ? (
          <ins key={i} title={`o modelo leu "${p.ia}"`}>{p.fix}</ins>
        ) : (
          <del key={i} title="trecho que a revisão corrigiu">{p.ia}</del>
        ),
      )}
    </>
  )
}

export function HtrCase() {
  const [idx, setIdx] = useState(0)
  const [reviewed, setReviewed] = useState(false)
  const line = htr.lines[idx]
  const go = (d: number) => {
    setIdx((i) => (i + d + htr.lines.length) % htr.lines.length)
    setReviewed(false)
  }

  return (
    <section className="block" id="transcricao">
      <div className="wrap">
        <div className="head fx">
          <span className="label">Case · Web + IA · 2026</span>
          <h2>A IA escreve o rascunho. Uma pessoa revisa. O modelo aprende.</h2>
          <p>
            Ler manuscritos do século XIX à mão leva horas por página. Montei uma plataforma em que o modelo faz a primeira
            leitura e a equipe do arquivo só corrige o que ele errou. Cada correção vira dado de treino, então o modelo erra menos a
            cada rodada.
          </p>
        </div>

        <div className="htr">
          <div className="review fx">
            <div className="browser">
              <div className="bar"><i /><i /><i /><span className="url">HTR Transcriber · revisão</span></div>
              <div className="review-body">
                <div className="review-top">
                  <span className="label">{line.doc} · linha {idx + 1} de {htr.lines.length}</span>
                  <div className="pager">
                    <button type="button" onClick={() => go(-1)} aria-label="Linha anterior">←</button>
                    <button type="button" onClick={() => go(1)} aria-label="Próxima linha">→</button>
                  </div>
                </div>
                <img className="line-img" src={line.src} width={line.w} height={line.h} loading="lazy"
                  alt="Linha manuscrita recortada automaticamente de um inquérito de 1884" />
                <div className="field">
                  <span className="label">{reviewed ? 'Revisão salva' : 'Rascunho do modelo'}</span>
                  <p className={reviewed ? 'text ok' : 'text'} aria-live="polite">
                    <Line parts={line.parts} reviewed={reviewed} />
                  </p>
                </div>
                <div className="review-actions">
                  <button type="button" className="btn" onClick={() => setReviewed((r) => !r)} aria-pressed={reviewed}>
                    {reviewed ? 'Ver o rascunho' : 'Revisar linha'}
                  </button>
                  <span className="hint">{reviewed ? 'vai para o dataset de treino' : 'Enter salva e avança'}</span>
                </div>
              </div>
            </div>
            <p className="note">Linhas reais do acervo, recortadas pelo detector, com o texto que o modelo leu e a correção feita na plataforma.</p>
          </div>

          <div className="copy fx">
            <ol className="cycle" aria-label="Ciclo de melhoria do modelo">
              {htr.cycle.map((c, i) => (
                <li key={c.step}>
                  <span className="n">{String(i + 1).padStart(2, '0')}</span>
                  <div><b>{c.step}</b> <span className="tool">{c.tool}</span><p>{c.text}</p></div>
                </li>
              ))}
              <li className="loop" aria-hidden="true">↺ e o ciclo recomeça com um modelo melhor</li>
            </ol>
            <div className="figs">
              {htr.figures.map((f) => (
                <div key={f.label}><b>{f.value}</b><span>{f.label}</span></div>
              ))}
            </div>
          </div>
        </div>

        <div className="htr-shots">
          <div className="head fx">
            <span className="label">A plataforma de verdade</span>
          </div>
          {htrScreens.map((s) => (
            <figure key={s.src} className="fx">
              <a href={s.src} target="_blank" rel="noopener" aria-label={`Abrir em tamanho real: ${s.url}`}>
                <div className="browser">
                  <div className="bar"><i /><i /><i /><span className="url">{s.url}</span></div>
                  <img className="shot" src={s.src} width={s.w} height={s.h} loading="lazy" alt={s.alt} />
                </div>
              </a>
              <figcaption>{s.caption}</figcaption>
            </figure>
          ))}
        </div>

        <div className="htr-foot fx">
          <dl className="specs">
            {htr.specs.map((s) => (
              <div key={s.k} style={{ display: 'contents' }}><dt>{s.k}</dt><dd>{s.v}</dd></div>
            ))}
          </dl>
          <div className="links">
            <a href={htr.repos.site} target="_blank" rel="noopener">Código da plataforma ↗</a>
            <a href={htr.repos.pipeline} target="_blank" rel="noopener">Código do pipeline de IA ↗</a>
          </div>
        </div>
      </div>
    </section>
  )
}
