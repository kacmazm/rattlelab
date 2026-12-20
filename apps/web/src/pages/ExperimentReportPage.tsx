import { useState } from 'react'
import { Check, Clipboard, Download, FileText, Info } from 'lucide-react'
import { PageHeading } from '../components/ui/PageHeading'
import { Panel } from '../components/ui/Panel'
import { StatusBadge } from '../components/ui/StatusBadge'
import type { MazeFixture } from '../types'

interface ExperimentReportPageProps {
  fixture: MazeFixture
}

export function ExperimentReportPage({ fixture }: ExperimentReportPageProps) {
  const [copied, setCopied] = useState(false)
  const { request, expected } = fixture

  async function copyInput() {
    try {
      await navigator.clipboard.writeText(`${JSON.stringify(request, null, 2)}\n`)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  function downloadPreview() {
    const preview = {
      report_type: 'fixture_preview_not_run',
      fixture: { id: fixture.id, name: fixture.name },
      configuration: request,
      fixture_expected_result: {
        classification: 'expected_fixture_output_not_engine_output',
        result: expected,
      },
      execution: null,
      proof_evidence: null,
      benchmark_data: null,
    }
    const blob = new Blob([`${JSON.stringify(preview, null, 2)}\n`], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${fixture.id}-fixture-preview-not-run.json`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="RattleLab / Experiment report"
        title="Experiment report"
        description="This page records the selected fixture configuration. No engine execution is attached."
      />
      <Panel className="report-status-banner">
        <div className="callout-icon"><Info size={18} /></div>
        <div>
          <p className="eyebrow">Report classification</p>
          <h2>Fixture preview · not an experiment run</h2>
          <p>The expected result below comes from a checked-in fixture file, not from the Rust or Rattle engine.</p>
        </div>
        <StatusBadge tone="not-evaluated">No execution</StatusBadge>
      </Panel>

      <div className="report-grid">
        <Panel className="report-card" labelledBy="report-configuration-title">
          <div className="panel-heading">
            <div><p className="eyebrow">Input fixture</p><h2 id="report-configuration-title">{fixture.name}</h2></div>
            <FileText size={17} />
          </div>
          <p className="report-description">{fixture.description}</p>
          <dl className="report-details">
            <div><dt>Fixture id</dt><dd className="mono">{fixture.id}</dd></div>
            <div><dt>Grid</dt><dd>{request.width} × {request.height}</dd></div>
            <div><dt>Start</dt><dd className="mono">({request.start.row}, {request.start.col})</dd></div>
            <div><dt>Destination</dt><dd className="mono">({request.destination.row}, {request.destination.col})</dd></div>
            <div><dt>Obstacle cells</dt><dd>{request.obstacles.length}</dd></div>
            <div><dt>Random seed</dt><dd>Not applicable · fixed fixture</dd></div>
          </dl>
        </Panel>

        <Panel className="report-card" labelledBy="report-expected-title">
          <div className="panel-heading">
            <div><p className="eyebrow">Fixture file · expected output</p><h2 id="report-expected-title">Not engine output</h2></div>
            <StatusBadge tone="historical">Reference fixture</StatusBadge>
          </div>
          <pre className="report-json">{JSON.stringify(expected, null, 2)}</pre>
          <p className="panel-footnote">Loaded from `tests/fixtures/{fixture.id}.expected.json`.</p>
        </Panel>

        <Panel className="report-card report-evidence-card" labelledBy="report-evidence-title">
          <div className="panel-heading">
            <div><p className="eyebrow">Results and evidence</p><h2 id="report-evidence-title">Not recorded</h2></div>
            <StatusBadge tone="not-evaluated">Not evaluated</StatusBadge>
          </div>
          <div className="evidence-empty-list">
            <div><span>Rust execution</span><strong>No engine integration</strong></div>
            <div><span>Rattle execution</span><strong>Compiler validation pending</strong></div>
            <div><span>Runtime checks</span><strong>No interactive run</strong></div>
            <div><span>Formal proof</span><strong>Not available</strong></div>
            <div><span>Benchmark</span><strong>No sample set</strong></div>
          </div>
        </Panel>

        <Panel className="report-card report-export-card" labelledBy="report-export-title">
          <div className="panel-heading">
            <div><p className="eyebrow">Available exports</p><h2 id="report-export-title">Fixture configuration</h2></div>
            <Download size={17} />
          </div>
          <p className="report-description">Export includes an explicit `fixture_preview_not_run` classification and keeps expected output separate from actual execution data.</p>
          <div className="button-row">
            <button className="primary-button" type="button" onClick={downloadPreview}><Download size={15} />Download preview JSON</button>
            <button className="quiet-button" type="button" onClick={copyInput}>{copied ? <Check size={15} /> : <Clipboard size={15} />}{copied ? 'Copied' : 'Copy input'}</button>
          </div>
          <button className="disabled-export" type="button" disabled>Export actual experiment report · unavailable</button>
        </Panel>
      </div>
    </div>
  )
}
