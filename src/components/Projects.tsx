import { projects } from '../data/content'
import { LineDetectorDemo } from './LineDetectorDemo'

export function Projects() {
  return (
    <section className="block" id="projetos">
      <div className="wrap">
        <div className="head fx">
          <span className="label">Projetos</span>
          <h2>IA aplicada ao acervo e outros trabalhos.</h2>
          <p>Os três primeiros formam um pipeline: encontrar as linhas, ler o manuscrito e responder perguntas sobre ele.</p>
        </div>
        <LineDetectorDemo />
        <div className="grid fx">
          {projects.map((p) => (
            <article key={p.title} className={p.half ? 'card half' : 'card'}>
              <div className="top"><span className="label">{p.kicker}</span>{p.metric && <span className="tech">{p.metric}</span>}</div>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
              <span className="tech">{p.tech}</span>
              {p.links && (
                <div className="links">
                  {p.links.map((l) => l.href.startsWith('#')
                    ? <a key={l.href} href={l.href}>{l.label} ↓</a>
                    : <a key={l.href} href={l.href} target="_blank" rel="noopener">{l.label} ↗</a>)}
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
