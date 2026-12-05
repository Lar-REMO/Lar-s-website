import markdown from '../../../content/credits.md?raw'
import { parseCredits } from './creditsMarkdown'
import { renderMarkdownBlock } from '../research/ArticleContent'
import './HomeCredits.css'

const credits = parseCredits(markdown)

export default function HomeCredits() {
  return <section className="home-credits" id="home-credits" aria-labelledby="home-credits-title">
    <details className="hc-sheet">
      <summary className="hc-heading"><span aria-hidden="true">✧</span><div className="hc-heading-copy"><div className="hc-title"><h2 id="home-credits-title">{credits.title}</h2><p className="hc-subtitle" lang="en">CREDITS &amp; REFERENCES</p></div><p className="hc-thanks">真的超級感謝以下的創作者～！！簡直是天才！！！</p></div><span className="hc-toggle" aria-hidden="true"/></summary>
      <div className="hc-content">
      {renderMarkdownBlock(credits.introduction, 'credits-intro')}
      <div className="hc-categories">{credits.sections.map((section, index) => <details className="hc-category" key={section.title}>
        <summary><span className="hc-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><h3>{section.title}</h3><span className="hc-toggle" aria-hidden="true"/></summary>
        <div className="hc-body">
          {renderMarkdownBlock(section.introduction, `credits-${index}`)}
          <div className="hc-entries">{section.entries.map((entry, entryIndex) => <article className="hc-entry" key={entry.title}>
            <h4>{entry.title}</h4>
            {renderMarkdownBlock(entry.body, `credits-${index}-${entryIndex}`)}
          </article>)}</div>
        </div>
      </details>)}</div>
      </div>
    </details>
  </section>
}
