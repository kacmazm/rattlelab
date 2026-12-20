import { AlertTriangle, ArrowRight, Bug, CircleHelp } from 'lucide-react'
import { PageHeading } from '../components/ui/PageHeading'
import { Panel } from '../components/ui/Panel'
import { StatusBadge } from '../components/ui/StatusBadge'

const experiments = [
  {
    title: 'Missing boundary guard',
    mutation: 'Build a neighbor coordinate without checking the row or column edge.',
    property: 'Grid boundary safety',
    tests: 'An edge fixture may reveal an out-of-range access. Passing a finite set of fixtures would not establish safety for every grid.',
    proof: 'A suitable specification could require every indexed coordinate to be in bounds, subject to the validated input assumptions.',
  },
  {
    title: 'Ignore obstacles',
    mutation: 'Accept every in-bounds neighbor, including blocked cells.',
    property: 'Obstacle avoidance',
    tests: 'An obstacle-detour fixture can expose a route through a wall if the chosen map requires it.',
    proof: 'A proof must connect the path model to the actual obstacle representation and neighbor acceptance condition.',
  },
  {
    title: 'Change the parent link',
    mutation: 'Record a predecessor that is not the cell currently being expanded.',
    property: 'Path continuity and endpoints',
    tests: 'The independent path validator can reject a reconstructed path with invalid adjacent steps or endpoints.',
    proof: 'A predecessor invariant could state that each parent edge is legal and reduces the distance rank toward the start.',
  },
  {
    title: 'Replace FIFO with a stack',
    mutation: 'Use depth-first order in place of the BFS queue.',
    property: 'Shortest-path optimality',
    tests: 'The depth-first counterexample fixture and Dijkstra cross-check are designed to detect longer routes.',
    proof: 'A BFS distance invariant must be tied to the FIFO worklist; a test failure alone is not a proof result.',
  },
  {
    title: 'Stop on the wrong condition',
    mutation: 'Return unreachable before the reachable frontier has been exhausted.',
    property: 'Destination reachability',
    tests: 'A straight-line fixture can reveal an early unreachable result.',
    proof: 'A theorem could relate queue exhaustion to absence of any unvisited reachable vertex.',
  },
  {
    title: 'Corrupt reconstruction',
    mutation: 'Reverse the predecessor chain incorrectly or omit an endpoint.',
    property: 'Path continuity',
    tests: 'The runtime path validator checks continuity, endpoints, obstacles and reported move count.',
    proof: 'The implementation theorem must show reconstruction preserves the predecessor-chain properties.',
  },
  {
    title: 'Mis-handle destination input',
    mutation: 'Skip destination bounds or blocked-cell validation.',
    property: 'Correct destination handling',
    tests: 'Invalid-coordinate and blocked-endpoint tests exercise selected invalid inputs.',
    proof: 'Preconditions and validation behavior need a precise relationship to the search theorem.',
  },
  {
    title: 'Remove visited tracking',
    mutation: 'Allow already-seen cells to be enqueued repeatedly.',
    property: 'Termination and resource behavior',
    tests: 'Timeouts and resource measurements can detect some cases; they do not prove termination.',
    proof: 'A finite discovery measure must decrease or bound every loop iteration.',
  },
]

export function FaultInjectionPage() {
  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="RattleLab / Fault injection"
        title="Fault injection"
        description="These cards describe controlled mutations and the evidence needed to evaluate them. No mutation has been run."
      />
      <Panel className="evidence-callout evidence-callout--warning">
        <div className="callout-icon"><AlertTriangle size={18} /></div>
        <div>
          <h2>Reference source is unchanged</h2>
          <p>Phase 06.1 is educational UI only. Compilation, tests and proof checks are not connected here.</p>
        </div>
        <StatusBadge tone="pending">Not executed</StatusBadge>
      </Panel>

      <div className="fault-grid">
        {experiments.map((experiment, index) => (
          <Panel className="fault-card" key={experiment.title}>
            <div className="fault-card__top">
              <span className="fault-index">{String(index + 1).padStart(2, '0')}</span>
              <StatusBadge tone="not-evaluated">Planned · not run</StatusBadge>
            </div>
            <div className="fault-title-row">
              <span className="fault-icon"><Bug size={17} /></span>
              <h2>{experiment.title}</h2>
            </div>
            <p className="fault-mutation">{experiment.mutation}</p>
            <div className="fault-property">
              <span>Affected property</span>
              <strong>{experiment.property}</strong>
            </div>
            <div className="fault-evidence-grid">
              <div><span>What tests may show</span><p>{experiment.tests}</p></div>
              <div><span>What a proof would need</span><p>{experiment.proof}</p></div>
            </div>
            <div className="fault-result-empty">
              <CircleHelp size={15} />
              <span>No compile, test, runtime or proof result recorded.</span>
            </div>
          </Panel>
        ))}
      </div>
      <div className="method-note"><ArrowRight size={15} /> A rejected mutant is evidence about that mutant and that check; it does not prove the whole implementation correct.</div>
    </div>
  )
}
