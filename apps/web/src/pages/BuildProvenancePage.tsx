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
          <div><p className="eyebrow">RattleLab source · commit 34c53c2</p><h2 id="coordinate-validation-title">Coordinate foundation</h2></div>
          <StatusBadge tone="available">Theorem and runtime passed</StatusBadge>
        </div>
        <p>Run <a href="https://github.com/kacmazm/rattlelab/actions/runs/50815348646" target="_blank" rel="noreferrer">50815348646 <ArrowUpRight size={12} /></a> reused the preserved compiler on the pinned upstream source. The coordinate theorem action accepted all six flat-index proof fields, the runtime test target passed, and the evidence validator and GitHub job succeeded.</p>
        <ol className="stage-list">
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Compiler integrity</span><span className="stage-detail mono">{compilerHash} · unchanged before and after</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Runner and dependencies</span><span className="stage-detail">Ubuntu 24.04 · x86-64 · 4 vCPU · Bazel 9.3.1 · fetch 34.473s · peak memory 10.37 GB · minimum disk free 80.37 GB</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Theorem acceptance</span><span className="stage-detail">All 16 theorem actions succeeded; all six flat-index fields accepted · build 702.795s</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Coordinate runtime test</span><span className="stage-detail">1/1 Bazel test target passed · target run 0.035s · Bazel test command 12.537s</span></li>
        </ol>
        <p className="provenance-disclaimer">The accepted `grind` terms discharge the coordinate crate's generated obligations; this evidence does not cover BFS, shortest paths, termination, or other general pathfinding properties. See the <a href="/docs/phase-03/phase-03.1.9-report.md">Phase 03.1.9 report</a> for details.</p>
      </Panel>

      <Panel className="stage-panel" labelledBy="grid-validation-title">
        <div className="panel-heading">
          <div><p className="eyebrow">RattleLab source · commit ae91cee</p><h2 id="grid-validation-title">Grid foundation</h2></div>
          <StatusBadge tone="available">Theorem and runtime passed</StatusBadge>
        </div>
        <p><a href="https://github.com/kacmazm/rattlelab/actions/runs/51127588326" target="_blank" rel="noreferrer">Run 51127588326 <ArrowUpRight size={12} /></a> reused the verified compiler and passed the complete Grid theorem build and runtime suite. This follows run <a href="https://github.com/kacmazm/rattlelab/actions/runs/51067207567" target="_blank" rel="noreferrer">51067207567</a>, whose rectangular test expected a walkable value for the out-of-bounds coordinate (3,3). The approved test correction expects <code>None</code>; runtime code and proof contracts were unchanged.</p>
        <ol className="stage-list">
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Compiler integrity</span><span className="stage-detail mono">Archive matched · compiler unchanged before/after build and tests · {compilerHash}</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Runner and dependencies</span><span className="stage-detail">Ubuntu 24.04 · AMD EPYC 9V45 · x86-64 · 4 vCPU · AVX2 · Bazel 9.3.1 · fetch 32.434s</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Theorem acceptance</span><span className="stage-detail">Grid build passed · 16/16 theorem actions · 603.489s</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Runtime tests</span><span className="stage-detail">Grid test target passed · 8 registered cases · 5/5 theorem and 2/2 verdict actions · 11.935s</span></li>
        </ol>
        <p className="provenance-disclaimer">Runtime cases are finite examples, not universal proof of pathfinding properties. The runner sampled 9.70 GiB peak memory use, 4-vCPU-equivalent peak CPU busy and 74.85 GiB minimum available disk. See the <a href="/docs/phase-03/phase-03.2.1.12-report.md">Phase 03.2.1.17 report</a>.</p>
      </Panel>

      <Panel className="stage-panel" labelledBy="grid-contract-dev-title">
        <div className="panel-heading">
          <div><p className="eyebrow">RattleLab source · commit baf2c83</p><h2 id="grid-contract-dev-title">Dimension and coordinate proof trial</h2></div>
          <StatusBadge tone="not-evaluated">Trial failed</StatusBadge>
        </div>
        <p><a href="https://github.com/kacmazm/rattlelab/actions/runs/51022018736" target="_blank" rel="noreferrer">Run 51022018736 <ArrowUpRight size={12} /></a> targeted <code>coordinate-impl-GridDimensions-is_valid</code> and <code>coordinate-flat_index</code>. Vault retrieval and archive/compiler hashes passed. All four trial calls exited 1 with one diagnostic in <code>coordinate-flat_index</code>; the new counterexample has <code>is_valid.result=true</code>.</p>
        <ol className="stage-list">
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Compiler integrity</span><span className="stage-detail mono">Archive and compiler matched; compiler remained {compilerHash}</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Dependency preparation</span><span className="stage-detail">31.440s · pinned upstream · Bazel 9.3.1</span></li>
          <li><span className="stage-icon stage-icon--pending"><HardDrive size={16} /></span><span className="stage-name">is_valid cold / repeated</span><span className="stage-detail">85.255s / 0.739s · exit code 1 / 1 · no direct is_valid error; acceptance not established</span></li>
          <li><span className="stage-icon stage-icon--pending"><HardDrive size={16} /></span><span className="stage-name">flat_index cold / repeated</span><span className="stage-detail">1.487s / 0.665s · exit code 1 / 1 · one `None ≡ Some(row × width + col)` error at width=1, row=0, col=0, height=1, is_valid.result=true</span></li>
        </ol>
        <p className="provenance-disclaimer">At this run's source revision, the failing field was consistent with `is_in_bounds` returning false for the valid coordinate: its contract provided only `result=true → InBounds`. The compiler did not print that result or the full `known` context, so this was a supported root-cause inference, not direct context output. No runtime tests or full Grid validation ran. See the <a href="/docs/phase-03/phase-03.2.1.10-report.md">Phase 03.2.1.10 report</a>.</p>
      </Panel>

      <Panel className="stage-panel" labelledBy="coordinate-contract-dev-title">
        <div className="panel-heading">
          <div><p className="eyebrow">RattleLab source · commit 2d54b8b</p><h2 id="coordinate-contract-dev-title">Coordinate contract follow-up</h2></div>
          <StatusBadge tone="available">Selected .dev passed</StatusBadge>
        </div>
        <p><a href="https://github.com/kacmazm/rattlelab/actions/runs/51026088057" target="_blank" rel="noreferrer">Run 51026088057 <ArrowUpRight size={12} /></a> checked <code>GridDimensions::is_valid</code>, <code>Coordinate::is_in_bounds</code>, and <code>flat_index</code> with cold and repeated selectors. All six calls exited 0, and compiler stdout confirmed each requested prefix.</p>
        <ol className="stage-list">
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Compiler integrity</span><span className="stage-detail mono">Private vault retrieval passed · archive verified · compiler {compilerHash} unchanged</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Dependency preparation</span><span className="stage-detail">Pinned upstream · Bazel 9.3.1 · 32.008s</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">is_valid</span><span className="stage-detail">91.652s cold / 0.863s repeated · both exit 0</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">is_in_bounds iff</span><span className="stage-detail">1.505s cold / 0.703s repeated · both exit 0</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">flat_index</span><span className="stage-detail">1.528s cold / 0.705s repeated · both exit 0 · prior open field emitted no diagnostic</span></li>
        </ol>
        <p className="provenance-disclaimer">These are selected incremental <code>.dev</code> trial results. The output explicitly says only a full build checks the rest and gives a verdict. No Grid runtime tests or full Grid validation ran. See the <a href="/docs/phase-03/phase-03.2.1.11-report.md">Phase 03.2.1.11 report</a>.</p>
      </Panel>

      <Panel className="stage-panel" labelledBy="grid-constructor-dev-title">
        <div className="panel-heading">
          <div><p className="eyebrow">RattleLab source · commit 3a78e5e</p><h2 id="grid-constructor-dev-title">Grid constructor proof trial</h2></div>
          <StatusBadge tone="historical">Selected .dev passed</StatusBadge>
        </div>
        <p><a href="https://github.com/kacmazm/rattlelab/actions/runs/51034609839" target="_blank" rel="noreferrer">Run 51034609839 <ArrowUpRight size={12} /></a> targeted <code>grid-impl-Grid-new</code> only. The cold and repeated selected <code>.dev</code> trials both exited 0 and reported that the Grid constructor passed its trial. The three prior holes were replaced by explicit terms for invariant/return semantics, a generic Target address-space bound and the maximum cell count.</p>
        <ol className="stage-list">
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Compiler and source integrity</span><span className="stage-detail mono">Vault archive matched · compiler {compilerHash} unchanged before and after</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Dependency preparation</span><span className="stage-detail">Pinned upstream · Bazel 9.3.1 · 35.281s</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Constructor .dev trial</span><span className="stage-detail">94.756s cold / 0.782s repeated · exit code 0 / 0</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Address-space proof support</span><span className="stage-detail">Generic Target lower bound from the pinned upstream word_range pattern; no architecture assumption</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Grid bound</span><span className="stage-detail mono">width × height ≤ 65,536 from both dimensions being at most 256</span></li>
        </ol>
        <p className="provenance-disclaimer">This is a selected incremental <code>.dev</code> trial. Its output says only a full build checks the rest and gives a verdict. Do not mark the constructor theorem or Grid invariant fully verified yet. Runtime tests and the full Grid validation did not run. Runner peak used memory was 4.64 GiB and minimum free disk was 83.68 GiB. See the <a href="/docs/phase-03/phase-03.2.1.12-report.md">Phase 03.2.1.12 report</a>.</p>
      </Panel>

      <Panel className="stage-panel" labelledBy="grid-obstacle-read-dev-title">
        <div className="panel-heading">
          <div><p className="eyebrow">RattleLab source · commit a3291c2</p><h2 id="grid-obstacle-read-dev-title">Grid obstacle lookup proof trial</h2></div>
          <StatusBadge tone="historical">Selected .dev passed</StatusBadge>
        </div>
        <p><a href="https://github.com/kacmazm/rattlelab/actions/runs/51053931884" target="_blank" rel="noreferrer">Run 51053931884 <ArrowUpRight size={12} /></a> targeted <code>grid-impl-Grid-is_obstacle</code>. After adding the missing pinned <code>std.Path.refl</code> import, both cold and repeated selected trials exited 0. The selected .dev proof record passed; this is not a full Grid theorem verdict.</p>
        <ol className="stage-list">
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Compiler and source integrity</span><span className="stage-detail mono">Vault archive matched · compiler {compilerHash} unchanged before and after</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Dependency preparation</span><span className="stage-detail">Pinned upstream · Bazel 9.3.1 · 28.037s</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Lookup `.dev` trial</span><span className="stage-detail">101.903s cold / 0.874s repeated · exit code 0 / 0</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Lookup proof record</span><span className="stage-detail">Selected `grid-impl-Grid-is_obstacle` trial passed with all eleven fields present.</span></li>
          <li><span className="stage-icon stage-icon--pending"><HardDrive size={16} /></span><span className="stage-name">Full Grid theorem and runtime</span><span className="stage-detail">Not run; requires the full validation workflow for a complete verdict.</span></li>
        </ol>
        <p className="provenance-disclaimer">This is a selected incremental `.dev` acceptance only. Upstream's output says only a full build checks the rest and gives a verdict. No runtime tests ran. Runner peak used memory was 4.51 GiB and minimum free disk was 85.98 GiB. The prior failed import trial is <a href="https://github.com/kacmazm/rattlelab/actions/runs/51050208047" target="_blank" rel="noreferrer">run 51050208047</a>; details are in the <a href="/docs/phase-03/phase-03.2.1.12-report.md">Grid phase report</a>.</p>
      </Panel>

      <Panel className="stage-panel" labelledBy="grid-obstacle-mutation-dev-title">
        <div className="panel-heading">
          <div><p className="eyebrow">RattleLab source · commit df1fb91</p><h2 id="grid-obstacle-mutation-dev-title">Grid obstacle mutation proof trial</h2></div>
          <StatusBadge tone="historical">Selected .dev passed</StatusBadge>
        </div>
        <p><a href="https://github.com/kacmazm/rattlelab/actions/runs/51064354419" target="_blank" rel="noreferrer">Run 51064354419 <ArrowUpRight size={12} /></a> selected <code>grid-impl-Grid-set_obstacle</code>. The compiler accepted all eighteen supplied needs fields in both the cold and repeated incremental trials.</p>
        <ol className="stage-list">
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Compiler and vault integrity</span><span className="stage-detail mono">Archive and compiler SHA-256 matched; compiler unchanged before and after</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Dependency preparation</span><span className="stage-detail">Pinned upstream · Bazel 9.3.1 · 38.960s</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Mutation `.dev` trial</span><span className="stage-detail">99.156s cold / 0.825s repeated · exit code 0 / 0</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Generated needs record</span><span className="stage-detail">All 18 selected fields accepted, including mutation and invariant goals.</span></li>
        </ol>
        <p className="provenance-disclaimer">This is selected incremental `.dev` acceptance only. Upstream's output says only a full build checks the rest and gives a verdict. Runtime tests and full Grid validation were not run. Runner peak used memory was 4.36 GiB and minimum free disk was 80.08 GiB. The diagnostic-hole run is <a href="https://github.com/kacmazm/rattlelab/actions/runs/51057882959" target="_blank" rel="noreferrer">run 51057882959</a>; exact goals and evidence are in the <a href="/docs/phase-03/phase-03.2.1.12-report.md">Grid phase report</a>.</p>
      </Panel>

      <Panel className="stage-panel" labelledBy="full-grid-validation-title">
        <div className="panel-heading">
          <div><p className="eyebrow">RattleLab source · full Grid target</p><h2 id="full-grid-validation-title">Grid theorem and runtime validation</h2></div>
          <StatusBadge tone="not-evaluated">Runtime suite · 7/8</StatusBadge>
        </div>
        <p><a href="https://github.com/kacmazm/rattlelab/actions/runs/51067207567" target="_blank" rel="noreferrer">Run 51067207567 <ArrowUpRight size={12} /></a> completed the full <code>//tests/rattlelab/grid:grid</code> theorem build successfully. The separate <code>//tests/rattlelab/grid:grid_test</code> target ran eight cases: seven passed and one rectangular mutation case failed.</p>
        <ol className="stage-list">
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Compiler and source integrity</span><span className="stage-detail mono">Vault archive and compiler matched; compiler unchanged before/after</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Full Grid theorem build</span><span className="stage-detail">746.697s · exit 0 · 16/16 RattleTheorem actions passed</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Test-target proof and verdict actions</span><span className="stage-detail">5/5 RattleTheorem and 2/2 RattleVerdict actions passed</span></li>
          <li><span className="stage-icon stage-icon--pending"><HardDrive size={16} /></span><span className="stage-name">Grid runtime tests</span><span className="stage-detail">14.374s · exit 3 · 7 passed / 1 failed</span></li>
          <li><span className="stage-icon stage-icon--pending"><HardDrive size={16} /></span><span className="stage-name">Unresolved case</span><span className="stage-detail mono">creates_rectangular_grid_and_uses_row_major_obstacles · “timeout: the monitored command dumped core”</span></li>
        </ol>
        <p className="provenance-disclaimer">The full Grid theorem target passed. Runtime acceptance is incomplete; the available failure output does not identify the assertion or operation that failed. The 1×1 case, boundary/invalid-input cases, invalid-mutation preservation case, and maximum-grid/final-cell insertion-removal case passed. See the <a href="/docs/phase-03/phase-03.2.1.12-report.md">Grid phase report</a> for exact results and resource data.</p>
      </Panel>

      <Panel className="stage-panel" labelledBy="neighbor-validation-title">
        <div className="panel-heading">
          <div><p className="eyebrow">RattleLab source · commit 84fce56</p><h2 id="neighbor-validation-title">Safe neighbor development trial</h2></div>
          <StatusBadge tone="not-evaluated">Source check failed</StatusBadge>
        </div>
        <p><a href="https://github.com/kacmazm/rattlelab/actions/runs/51136816184" target="_blank" rel="noreferrer">Run 51136816184 <ArrowUpRight size={12} /></a> staged the neighbor implementation against the pinned compiler and ran the configured selector <code>grid-impl-Grid-walkable_neighbors</code>. The selector was not confirmed to match because Rattle stopped before AnTT proof selection.</p>
        <ol className="stage-list">
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Compiler integrity</span><span className="stage-detail mono">Archive matched · compiler unchanged before and after · {compilerHash}</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Pinned dependencies</span><span className="stage-detail">Upstream {upstreamCommit} · Bazel 9.3.1 · dependency preparation 46.749s</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Source correction</span><span className="stage-detail">Five private field accesses changed to public dimensions() accessor in commit 24c88d4.</span></li>
          <li><span className="stage-icon stage-icon--historical"><CheckCircle2 size={16} /></span><span className="stage-name">Selector correction</span><span className="stage-detail mono">Pinned module naming supports neighbor-impl-Grid-walkable_neighbors; local consistency regression added.</span></li>
          <li><span className="stage-icon stage-icon--pending"><HardDrive size={16} /></span><span className="stage-name">Focused invocation</span><span className="stage-detail mono">Run 51140794803 · stale grid-prefixed selector matched no function; corrected selector awaits validation.</span></li>
          <li><span className="stage-icon stage-icon--pending"><HardDrive size={16} /></span><span className="stage-name">Proof and runtime evidence</span><span className="stage-detail">Private field errors gone · selector corrected locally · AnTT obligations and runtime tests not yet evaluated</span></li>
        </ol>
        <p className="provenance-disclaimer">The five private-field errors were removed by calling the public <code>dimensions()</code> accessor. Run 51140794803 then reported that no function name starts with <code>grid-impl-Grid-walkable_neighbors</code>. Pinned upstream module naming supports the corrected <code>neighbor-impl-Grid-walkable_neighbors</code> selector, now aligned with its proof record and a local consistency check. The selector correction awaits compiler validation; no neighbor proof acceptance is claimed.</p>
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
