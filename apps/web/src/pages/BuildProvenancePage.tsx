import { ArrowUpRight, CheckCircle2, GitCommitHorizontal, HardDrive, PackageCheck, Server } from 'lucide-react'
import { PageHeading } from '../components/ui/PageHeading'
import { Panel } from '../components/ui/Panel'
import { StatusBadge } from '../components/ui/StatusBadge'

const bootstrapRun = 'https://github.com/kacmazm/rattle-bootstrap/actions/runs/50604173564'
const bootstrapArtifact = `${bootstrapRun}/artifacts/17368101314`
const reuseRun = 'https://github.com/kacmazm/rattle-bootstrap/actions/runs/50635088997'
const upstreamCommit = '3237c1496bb7566637d2bacf51c67d8c984d4e56'
const compilerHash = 'f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0'
const artifactHash = '40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc'

const buildStages = [
  ['Runner preflight', 'Ubuntu 24.04 · x86-64 · AVX2 · 4 vCPU · 15.6 GiB RAM', 'historical'],
  ['Swap setup', '24 GiB temporary swap added; resource samples recorded no material use', 'historical'],
  ['Pinned source fetch', `Checked out ${upstreamCommit}`, 'historical'],
  ['Compiler bootstrap', 'Passed · 4h 18m 27s', 'historical'],
  ['Stage convergence', 'Stages 4 and 5 matched byte for byte', 'historical'],
  ['Compiler SHA-256', 'Matched the workflow-pinned expected digest', 'historical'],
  ['AnTT proof checks', 'Core/std theorem checks and cat verdict completed successfully', 'historical'],
  ['Execution smoke test', 'cat target exited 0 and printed “hello”', 'historical'],
] as const

export function BuildProvenancePage() {
  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="RattleLab / Build provenance"
        title="Build provenance"
        description="Pinned-source bootstrap and fresh-runner compiler reuse evidence from GitHub Actions."
        action={<StatusBadge tone="available">Bootstrap succeeded</StatusBadge>}
      />

      <Panel className="provenance-banner">
        <div className="provenance-banner__icon"><Server size={20} /></div>
        <div>
          <p className="eyebrow">GitHub Actions · public standard runner</p>
          <h2>Compiler built from pinned source</h2>
          <p>Bootstrap run 50604173564 succeeded. Reuse run 50635088997 executed the cat target with the preserved compiler artifact and printed hello.</p>
        </div>
        <a className="quiet-button" href={bootstrapRun} target="_blank" rel="noreferrer">
          View workflow <ArrowUpRight size={15} />
        </a>
      </Panel>
      <Panel className="stage-panel" labelledBy="reuse-title">
        <div className="panel-heading">
          <div><p className="eyebrow">Fresh Linux runner · run 50635088997</p><h2 id="reuse-title">Compiler reuse validation</h2></div>
          <StatusBadge tone="available">Smoke passed</StatusBadge>
        </div>
        <ol className="stage-list">
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Artifact and compiler integrity</span><span className="stage-detail">Both pinned SHA-256 values matched on runner</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Toolchain and source</span><span className="stage-detail">Bazel 9.3.1 · pinned upstream commit · existing build/rattle invoked</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Compiler hash</span><span className="stage-detail mono">{compilerHash} · unchanged before and after</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Official cat target</span><span className="stage-detail">Exit 0 · printed “hello” · 59 Bazel actions completed</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Proof-related actions</span><span className="stage-detail">Logic, contract, theorem and typing checks completed successfully</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Runtime</span><span className="stage-detail">11m28s smoke step · 11m54s full job</span></li>
        </ol>
        <p className="provenance-disclaimer">GitHub marked this job failed only because a final log check expected the exact “Checking the verdict…” progress string, which Bazel did not emit in the captured log. The smoke command itself and all recorded Bazel actions returned successfully. This does not prove the compiler executable correct or verify RattleLab’s BFS properties.</p>
        <a className="quiet-button" href={reuseRun} target="_blank" rel="noreferrer">View reuse run <ArrowUpRight size={15} /></a>
      </Panel>

      <Panel className="stage-panel" labelledBy="coordinate-validation-title">
        <div className="panel-heading">
          <div><p className="eyebrow">RattleLab source · commit f781214</p><h2 id="coordinate-validation-title">Coordinate proof validation</h2></div>
          <StatusBadge tone="neutral">Name resolution failed</StatusBadge>
        </div>
        <p>Run <a href="https://github.com/kacmazm/rattlelab/actions/runs/50798158139" target="_blank" rel="noreferrer">50798158139 <ArrowUpRight size={12} /></a> used the preserved compiler on the pinned upstream source. The corrected module structure was accepted, but the same three generated <code>needs</code> names remained unnameable. Coordinate proof bodies were not checked; runtime tests were skipped.</p>
        <ol className="stage-list">
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Compiler integrity</span><span className="stage-detail mono">{compilerHash} · unchanged before and after</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Runner and dependencies</span><span className="stage-detail">Ubuntu 24.04 · x86-64 · AVX2 · 4 vCPU · Bazel 9.3.1 · dependency fetch 29.874s · peak memory 9.72 GiB · minimum disk free 75.1 GiB</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Proof-bearing build</span><span className="stage-detail">Failed after 525.006s · 14 dependency theorem actions succeeded · 2 coordinate theorem actions failed</span></li>
          <li><span className="stage-icon stage-icon--pending"><HardDrive size={16} /></span><span className="stage-name">Coordinate runtime tests</span><span className="stage-detail">Skipped because the proof-bearing build failed</span></li>
        </ol>
        <p className="provenance-disclaimer">This is failed name-resolution evidence, not a failed arithmetic proof. No coordinate property has been verified. The prior bootstrap and cat smoke-test results above remain separate historical evidence.</p>
        <p className="provenance-disclaimer">A follow-up source review found that nested-module proof names include the module path (for example, upstream uses <code>source-impl-Iterator-for-Ones-nth</code>). RattleLab now has a local, evidence-based <code>coordinate-</code> naming correction; it has not yet been checked by the compiler.</p>
      </Panel>

      <div className="provenance-grid">
        <Panel className="provenance-card" labelledBy="source-provenance-title">
          <div className="panel-heading">
            <div><p className="eyebrow">Pinned source</p><h2 id="source-provenance-title">Upstream revision</h2></div>
            <GitCommitHorizontal size={18} />
          </div>
          <div className="provenance-value mono">{upstreamCommit}</div>
          <span className="provenance-foot">Official repository: anthropics/rattle</span>
        </Panel>
        <Panel className="provenance-card" labelledBy="rust-provenance-title">
          <div className="panel-heading">
            <div><p className="eyebrow">Reference implementation</p><h2 id="rust-provenance-title">Rust local build</h2></div>
            <CheckCircle2 size={18} className="icon-muted" />
          </div>
          <div className="provenance-value">Rust stable 1.100.1</div>
          <span className="provenance-foot">x86_64-apple-darwin · Phase 02 release build passed</span>
        </Panel>
        <Panel className="provenance-card" labelledBy="hash-title">
          <div className="panel-heading">
            <div><p className="eyebrow">Built compiler</p><h2 id="hash-title">Compiler SHA-256</h2></div>
            <HardDrive size={18} />
          </div>
          <div className="provenance-value provenance-value--small mono">{compilerHash}</div>
          <span className="provenance-foot">Built `rattle` binary; matches the workflow’s pinned expected digest.</span>
        </Panel>
      </div>

      <Panel className="stage-panel" labelledBy="stage-title">
        <div className="panel-heading">
          <div><p className="eyebrow">Run 50604173564</p><h2 id="stage-title">Bootstrap evidence</h2></div>
          <StatusBadge tone="historical">Run completed</StatusBadge>
        </div>
        <ol className="stage-list">
          {buildStages.map(([name, detail, tone]) => (
            <li key={name}>
              <span className={`stage-icon stage-icon--${tone}`}>
                <CheckCircle2 size={16} />
              </span>
              <span className="stage-name">{name}</span>
              <span className="stage-detail">{detail}</span>
            </li>
          ))}
        </ol>
      </Panel>
      <Panel className="provenance-card" labelledBy="artifact-evidence-title">
        <div className="panel-heading">
          <div><p className="eyebrow">Build artifact</p><h2 id="artifact-evidence-title">Retained compiler output</h2></div>
          <PackageCheck size={18} />
        </div>
        <div className="provenance-value">44.5 MiB · 46,679,687 bytes</div>
        <span className="provenance-foot mono">Artifact SHA-256 · {artifactHash}</span>
        <span className="provenance-foot">Expires 2026-12-27 · local archive digest independently matched · <a href={bootstrapArtifact} target="_blank" rel="noreferrer">View artifact <ArrowUpRight size={12} /></a></span>
      </Panel>
      <p className="provenance-disclaimer">The bootstrap's self-checks do not prove the compiler executable correct; upstream documents it as unverified. Fresh-runner reuse is confirmed for this cat experiment only. The Rattle BFS engine and its mathematical properties remain unavailable in the Laboratory.</p>
    </div>
  )
}
