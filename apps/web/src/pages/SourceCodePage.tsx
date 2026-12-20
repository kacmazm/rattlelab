import { useState } from 'react'
import { ArrowUpRight, FileCode2, Search } from 'lucide-react'
import { CodeViewer } from '../components/CodeViewer'
import { PageHeading } from '../components/ui/PageHeading'
import { Panel } from '../components/ui/Panel'
import { StatusBadge } from '../components/ui/StatusBadge'
import { rustFiles } from '../data/source'

function getFirstSource() {
  const source = rustFiles[0]
  if (!source) throw new Error('At least one Rust source file is required.')
  return source
}

export function SourceCodePage() {
  const firstSource = getFirstSource()
  const [selectedId, setSelectedId] = useState(firstSource.id)
  const source = rustFiles.find((file) => file.id === selectedId) ?? firstSource

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="RattleLab / Source code"
        title="Source code"
        description="The Rust pane reads the local Phase 02 source. Rattle remains unavailable; no Rattle syntax is invented here."
      />
      <div className="source-comparison-grid">
        <Panel className="source-panel" labelledBy="source-rust-title">
          <div className="panel-heading">
            <div className="engine-name">
              <span className="engine-mark engine-mark--rust" aria-hidden="true" />
              <div>
                <p className="eyebrow">Local Phase 02 source</p>
                <h2 id="source-rust-title">Rust reference</h2>
              </div>
            </div>
            <StatusBadge tone="historical">Available</StatusBadge>
          </div>
          <div className="source-file-tabs" role="tablist" aria-label="Rust source files">
            {rustFiles.map((file) => (
              <button
                aria-selected={source.id === file.id}
                className={source.id === file.id ? 'source-file-tab source-file-tab--active' : 'source-file-tab'}
                key={file.id}
                onClick={() => setSelectedId(file.id)}
                role="tab"
                type="button"
              >
                <FileCode2 size={14} />
                {file.label}
              </button>
            ))}
          </div>
          <CodeViewer source={source} />
        </Panel>

        <Panel className="source-panel source-panel--unavailable" labelledBy="source-rattle-title">
          <div className="panel-heading">
            <div className="engine-name">
              <span className="engine-mark engine-mark--rattle" aria-hidden="true" />
              <div>
                <p className="eyebrow">Source not available</p>
                <h2 id="source-rattle-title">Rattle implementation</h2>
              </div>
            </div>
            <StatusBadge tone="pending">Pending</StatusBadge>
          </div>
          <div className="unavailable-document">
            <div className="unavailable-document__icon"><FileCode2 size={22} /></div>
            <h3>No Rattle engine source yet</h3>
            <p>
              The engine is intentionally deferred until the compiler bootstrap and a minimal proof
              feasibility experiment are confirmed.
            </p>
            <a className="text-link" href="#experiment-report">
              Read the current project report <ArrowUpRight size={15} />
            </a>
          </div>
          <div className="source-unavailable-note">
            <Search size={15} />
            No placeholder source, contracts, or proof declarations are shown.
          </div>
        </Panel>
      </div>
      <div className="source-footnote">
        <span className="source-footnote__dot" />
        Source files are imported from the working tree; the viewer is not connected to a compiler or execution trace.
      </div>
    </div>
  )
}
