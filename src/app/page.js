import KiteBot from './bot/KiteBot'

const experience = [
  { org: 'Neo Scholar', role: '2026 Cohort' },
  { org: 'xAI', role: 'Member of Technical Staff, Grok Imagine' },
  { org: 'AWS', role: 'MCP & AI Agents' },
  { org: 'Stanford', role: 'Computer Science (AI)' },
]

export default function Home() {
  return (
    <main className="home">
      <div className="home-inner">
        <h1 className="home-name">Sreenadh Yandapalli</h1>
        <div className="home-meta">San Francisco &amp; San Diego</div>

        <p>
          I previously worked on Grok at <a className="home-link" href="https://x.ai">xAI</a>, and studied
          Computer Science at <a className="home-link" href="https://www.stanford.edu">Stanford</a>. I enjoy
          working on applied AI, infrastructure, and product.
        </p>

        <p>
          Feel free to <a className="home-link" href="mailto:syandapalli@stanford.edu">reach out</a>!
        </p>

        <div className="home-section">
          <div className="home-label">Experience</div>
          {experience.map((item) => (
            <div key={item.org}>
              {item.org} <span className="home-dim">— {item.role}</span>
            </div>
          ))}
        </div>
      </div>
      <KiteBot />
    </main>
  )
}
