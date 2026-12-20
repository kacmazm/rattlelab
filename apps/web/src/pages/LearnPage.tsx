import { useState } from 'react'
import { BookOpen, ChevronDown, ShieldCheck } from 'lucide-react'
import { PageHeading } from '../components/ui/PageHeading'
import { Panel } from '../components/ui/Panel'

const concepts = [
  {
    title: 'Breadth-first search',
    overview: 'BFS explores all cells one move away, then two moves away, and so on. On an unweighted grid, its first route to a destination uses the fewest moves.',
    technical: 'With a FIFO queue and mark-on-enqueue visitation, every vertex is discovered once. Each edge is considered a bounded number of times, giving O(V + E) work and O(V) auxiliary space.',
  },
  {
    title: 'Unit and property-based tests',
    overview: 'Tests run selected examples. Property-based tests generate many inputs and compare behavior against stated checks or a separate reference method.',
    technical: 'A finite sample can find counterexamples, such as a longer route on a generated grid. It does not establish a universal proposition over all valid inputs.',
  },
  {
    title: 'Runtime validation',
    overview: 'A validator checks the result that was produced: for example, that a route stays in bounds, avoids obstacles and connects adjacent cells.',
    technical: 'The RattleLab Rust validator checks one concrete result against the request. It does not prove the BFS always terminates, always finds a route, or always returns a shortest route.',
  },
  {
    title: 'Formal specifications and contracts',
    overview: 'A specification describes what must be true before and after an operation. It makes assumptions and intended behavior explicit.',
    technical: 'Preconditions restrict callers; postconditions describe returned states. An invariant captures a fact preserved across loop iterations. These statements need a checked proof relating them to code before they support a formal claim.',
  },
  {
    title: 'Mechanically checked proofs',
    overview: 'A proof checker verifies a mathematical derivation against a precisely stated claim and its assumptions.',
    technical: 'A checked proof establishes the encoded proposition relative to the proof checker and trusted components. It does not prove the specification matches user intent or that physical hardware meets every model assumption.',
  },
  {
    title: 'Memory safety and correctness',
    overview: 'Memory safety concerns invalid memory access. Functional correctness concerns whether the program does the right job.',
    technical: 'Safe Rust prevents many classes of memory errors, and Rust also has external formal-verification tools. This project compares its specific Rust reference and Rattle workflow; it does not claim that Rust lacks verification options.',
  },
  {
    title: 'Reproducible builds and trusted components',
    overview: 'A reproducible build helps show that the same source and toolchain create the same output again.',
    technical: 'Byte-for-byte stage convergence and a recorded SHA-256 can provide build evidence. They do not by themselves prove the compiler correct; claims still depend on the compiler, proof checker, libraries, caches and model assumptions in the trusted base.',
  },
]

export function LearnPage() {
  const [level, setLevel] = useState<'overview' | 'technical'>('overview')

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="RattleLab / Learn"
        title="Documentation"
        description="A practical guide to tests, runtime checks, formal specifications and their limits."
      />
      <div className="learn-level-toggle" role="group" aria-label="Explanation level">
        <button className={level === 'overview' ? 'segmented-button segmented-button--active' : 'segmented-button'} onClick={() => setLevel('overview')} type="button">Overview</button>
        <button className={level === 'technical' ? 'segmented-button segmented-button--active' : 'segmented-button'} onClick={() => setLevel('technical')} type="button">Technical details</button>
      </div>
      <div className="learn-intro">
        <span className="icon-chip"><BookOpen size={18} /></span>
        <p>
          {level === 'overview'
            ? 'Different methods provide different kinds of evidence. Keep the claim, the check and its assumptions connected.'
            : 'RattleLab records evidence by method and scope. No single status is used as a general correctness score.'}
        </p>
      </div>
      <div className="learn-grid">
        {concepts.map((concept, index) => (
          <Panel className="learn-card" key={concept.title}>
            <div className="learn-card__top">
              <span className="learn-index">{String(index + 1).padStart(2, '0')}</span>
              <ChevronDown size={15} />
            </div>
            <h2>{concept.title}</h2>
            <p>{level === 'overview' ? concept.overview : concept.technical}</p>
          </Panel>
        ))}
      </div>
      <Panel className="learn-caution">
        <ShieldCheck size={18} />
        <p>Formal verification proves a specified proposition under stated assumptions. It is not a promise of bug-free software or absolute correctness.</p>
      </Panel>
    </div>
  )
}
