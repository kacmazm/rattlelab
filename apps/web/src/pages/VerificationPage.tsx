import { ArrowUpRight, Info, ShieldCheck } from 'lucide-react'
import { PageHeading } from '../components/ui/PageHeading'
import { Panel } from '../components/ui/Panel'
import { StatusBadge } from '../components/ui/StatusBadge'

const rows = [
  {
    name: 'Grid boundary safety',
    statement: 'Every coordinate used for an index stays within the grid bounds.',
    rust: 'Tested · Phase 02',
    rattle: 'Not implemented',
  },
  {
    name: 'Obstacle avoidance',
    statement: 'Every cell in a returned path is walkable.',
    rust: 'Tested · Phase 02',
    rattle: 'Not implemented',
  },
  {
    name: 'Valid adjacent movement',
    statement: 'Each consecutive pair differs by one orthogonal cell.',
    rust: 'Tested · Phase 02',
    rattle: 'Not implemented',
  },
  {
    name: 'Path continuity and endpoints',
    statement: 'A found path starts at the request start and ends at its destination.',
    rust: 'Tested · Phase 02',
    rattle: 'Not implemented',
  },
  {
    name: 'Unreachable destination',
    statement: 'Search exhaustion returns an unreachable result when no route exists.',
    rust: 'Tested · Phase 02',
    rattle: 'Not implemented',
  },
  {
    name: 'Algorithm termination',
    statement: 'The search loop terminates for every valid bounded request.',
    rust: 'Not proven',
    rattle: 'Not implemented',
  },
  {
    name: 'Shortest-path optimality',
    statement: 'A found path uses the fewest possible moves.',
    rust: 'Tested · Dijkstra cross-check',
    rattle: 'Not implemented',
  },
]

export function VerificationPage() {
  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="RattleLab / Contracts & proofs"
        title="Verification"
        description="Runtime checks, tests, specifications and mechanically checked proofs answer different questions."
      />

      <Panel className="evidence-callout">
        <div className="callout-icon"><Info size={18} /></div>
        <div>
          <h2>Nothing is marked Proven</h2>
          <p>
            Phase 02 recorded Rust tests and runtime validation. No Rattle proof has been checked,
            and test success is not a formal proof.
          </p>
        </div>
        <StatusBadge tone="not-evaluated">Proof status · unavailable</StatusBadge>
      </Panel>

      <Panel className="verification-matrix" labelledBy="matrix-title">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Property matrix</p>
            <h2 id="matrix-title">Current evidence by engine</h2>
          </div>
          <span className="table-meta">Historical Rust test evidence · no interactive run</span>
        </div>
        <div className="verification-table-wrap">
          <table className="verification-table">
            <thead>
              <tr><th>Property</th><th>Intended statement</th><th>Rust reference</th><th>Rattle</th></tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.name}>
                  <th scope="row">{row.name}</th>
                  <td>{row.statement}</td>
                  <td><EvidenceTag value={row.rust} /></td>
                  <td><StatusBadge tone="pending">{row.rattle}</StatusBadge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="concept-grid">
        <EvidenceCard
          icon={<ShieldCheck size={17} />}
          title="Runtime validation"
          status="Implemented in Rust"
          tone="historical"
          copy="Checks a produced path for bounds, obstacles, adjacency, endpoints and move-count consistency. It validates that output; it does not prove that BFS always returns a shortest path."
        />
        <EvidenceCard
          icon={<Info size={17} />}
          title="Tests"
          status="16 passed · Phase 02"
          tone="historical"
          copy="The Rust suite includes six fixtures and 128 generated small-grid comparisons against Dijkstra. These observations cover selected inputs, not every possible grid."
        />
        <EvidenceCard
          icon={<ShieldCheck size={17} />}
          title="Formal specification"
          status="Planned"
          tone="pending"
          copy="A proposition will precisely describe assumptions and behavior. Writing a proposition alone does not show that an implementation satisfies it."
        />
        <EvidenceCard
          icon={<ShieldCheck size={17} />}
          title="Mechanically checked proof"
          status="Not available"
          tone="pending"
          copy="Only a proof accepted by the pinned AnTT/Rattle verification workflow may receive Proven status. The theorem, source revision, assumptions and checker output must be retained."
        />
      </div>

      <Panel className="assumptions-panel">
        <div>
          <p className="eyebrow">Scope and assumptions</p>
          <h2>What a future proof would still depend on</h2>
        </div>
        <ul className="assumption-list">
          <li>The grid input satisfies the shared dimension and coordinate contract.</li>
          <li>The mathematical graph model matches the intended meaning of obstacles and legal moves.</li>
          <li>Claims are conditional on the documented Rattle/AnTT trusted base and compiler path.</li>
          <li>A verified algorithm does not establish that the product specification captures every user requirement.</li>
        </ul>
        <a className="text-link" href="#experiment-report">
          Read the property definitions <ArrowUpRight size={15} />
        </a>
      </Panel>
    </div>
  )
}

function EvidenceTag({ value }: { value: string }) {
  const tone = value.startsWith('Tested') ? 'historical' : 'not-evaluated'
  return <StatusBadge tone={tone}>{value}</StatusBadge>
}

function EvidenceCard({
  icon,
  title,
  status,
  tone,
  copy,
}: {
  icon: React.ReactNode
  title: string
  status: string
  tone: 'historical' | 'pending'
  copy: string
}) {
  return (
    <Panel className="evidence-card">
      <div className="evidence-card__header">
        <span className="icon-chip">{icon}</span>
        <StatusBadge tone={tone}>{status}</StatusBadge>
      </div>
      <h2>{title}</h2>
      <p>{copy}</p>
    </Panel>
  )
}
