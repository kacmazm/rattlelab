import { Activity, Clock3, HardDrive, MemoryStick, Rows3 } from 'lucide-react'
import { PageHeading } from '../components/ui/PageHeading'
import { Panel } from '../components/ui/Panel'
import { StatusBadge } from '../components/ui/StatusBadge'

const metrics = [
  { label: 'Algorithm execution', unit: 'ns / ms', icon: <Clock3 size={17} /> },
  { label: 'Compilation', unit: 'time', icon: <Activity size={17} /> },
  { label: 'Peak memory', unit: 'bytes', icon: <MemoryStick size={17} /> },
  { label: 'Binary size', unit: 'bytes', icon: <HardDrive size={17} /> },
  { label: 'Verification cost', unit: 'time', icon: <Rows3 size={17} /> },
  { label: 'Samples', unit: 'count', icon: <Activity size={17} /> },
]

export function BenchmarksPage() {
  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="RattleLab / Benchmarks"
        title="Benchmark protocol"
        description="Compilation, verification and execution costs will remain separate measurements. No cross-language benchmark is available."
      />
      <Panel className="benchmark-notice">
        <div>
          <p className="eyebrow">Evidence state</p>
          <h2>No benchmark run recorded</h2>
          <p>A single local Rust CLI sample exists in the Phase 02 report. It is not a benchmark sample set.</p>
        </div>
        <StatusBadge tone="not-evaluated">No samples</StatusBadge>
      </Panel>
      <div className="benchmark-grid">
        {metrics.map((metric) => (
          <Panel className="benchmark-card" key={metric.label}>
            <div className="benchmark-card__top">
              <span className="icon-chip">{metric.icon}</span>
              <span className="benchmark-empty-dot" />
            </div>
            <p>{metric.label}</p>
            <strong>— <small>{metric.unit}</small></strong>
            <span className="benchmark-card__note">No measured data</span>
          </Panel>
        ))}
      </div>
      <Panel className="method-panel">
        <div>
          <p className="eyebrow">Method before numbers</p>
          <h2>Comparable runs require a shared environment</h2>
          <p>
            Future comparisons will use identical fixture inputs, record host CPU and toolchains,
            separate process startup from algorithm timing, and report raw samples plus median and spread.
            macOS Rust timings will not be compared directly with Linux Rattle timings.
          </p>
        </div>
        <a href="#experiment-report" className="text-link">Experiment report <span aria-hidden="true">↗</span></a>
      </Panel>
    </div>
  )
}
