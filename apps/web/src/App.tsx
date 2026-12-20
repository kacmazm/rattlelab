import { useEffect, useRef, useState } from 'react'
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Bug,
  Code2,
  Diamond,
  FileText,
  ExternalLink,
  PackageCheck,
  ShieldCheck,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { fixtures } from './data/fixtures'
import { EngineApiError, executeRust } from './engine-api'
import { BenchmarksPage } from './pages/BenchmarksPage'
import { BuildProvenancePage } from './pages/BuildProvenancePage'
import { ExperimentReportPage } from './pages/ExperimentReportPage'
import { FaultInjectionPage } from './pages/FaultInjectionPage'
import { LaboratoryPage } from './pages/LaboratoryPage'
import { LearnPage } from './pages/LearnPage'
import { SourceCodePage } from './pages/SourceCodePage'
import { VerificationPage } from './pages/VerificationPage'
import { createDefaultMaze } from './maze-request'
import type { EngineExecution, PathfindingRequest, SectionId } from './types'

function getInitialFixture() {
  const fixture = fixtures[0]
  if (!fixture) throw new Error('At least one pathfinding fixture is required.')
  return fixture
}

interface NavigationItem {
  id: SectionId
  label: string
  icon: LucideIcon
}

const navigationGroups: Array<{ label: string; items: NavigationItem[] }> = [
  { label: 'Workspace', items: [
    { id: 'laboratory', label: 'Laboratory', icon: Activity },
    { id: 'source-code', label: 'Source code', icon: Code2 },
    { id: 'contracts-proofs', label: 'Verification', icon: ShieldCheck },
  ] },
  { label: 'Experiments', items: [
    { id: 'fault-injection', label: 'Fault injection', icon: Bug },
    { id: 'benchmarks', label: 'Benchmarks', icon: BarChart3 },
    { id: 'experiment-report', label: 'Reports', icon: FileText },
  ] },
  { label: 'Resources', items: [
    { id: 'build-provenance', label: 'Build provenance', icon: PackageCheck },
    { id: 'learn', label: 'Documentation', icon: BookOpen },
  ] },
]
const navigation = navigationGroups.flatMap((group) => group.items)

function parseSection(hash: string): SectionId {
  const section = hash.replace(/^#/, '')
  return navigation.some((item) => item.id === section) ? (section as SectionId) : 'laboratory'
}

export function App() {
  const [activeSection, setActiveSection] = useState<SectionId>(() => parseSection(window.location.hash))
  const initialFixture = getInitialFixture()
  const [fixtureId, setFixtureId] = useState(initialFixture.id)
  const [mazeMode, setMazeMode] = useState<'preset' | 'custom'>('preset')
  const [customMaze, setCustomMaze] = useState<PathfindingRequest>(() => createDefaultMaze())
  const [presentationMode, setPresentationMode] = useState(false)
  const [execution, setExecution] = useState<EngineExecution | null>(null)
  const [runState, setRunState] = useState<'idle' | 'running' | 'complete' | 'error'>('idle')
  const [executionError, setExecutionError] = useState<string | null>(null)
  const executionSequence = useRef(0)
  const executionAbort = useRef<AbortController | null>(null)
  const fixture = fixtures.find((item) => item.id === fixtureId) ?? initialFixture

  useEffect(() => {
    const onHashChange = () => setActiveSection(parseSection(window.location.hash))
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => () => executionAbort.current?.abort(), [])

  useEffect(() => {
    const sectionLabel = navigation.find((item) => item.id === activeSection)?.label ?? 'Laboratory'
    document.title = `RattleLab — ${sectionLabel}`
  }, [activeSection])

  async function runExperiment(request: PathfindingRequest) {
    executionAbort.current?.abort()
    const controller = new AbortController()
    executionAbort.current = controller
    const sequence = ++executionSequence.current
    setRunState('running')
    setExecution(null)
    setExecutionError(null)
    try {
      const result = await executeRust(request, controller.signal)
      if (sequence !== executionSequence.current) return
      setExecution(result)
      setRunState('complete')
    } catch (error) {
      if (sequence !== executionSequence.current) return
      setExecutionError(error instanceof EngineApiError ? `${error.code}: ${error.message}` : error instanceof Error ? error.message : 'Rust execution failed.')
      setRunState('error')
    }
  }

  function resetExperiment() {
    executionAbort.current?.abort()
    executionAbort.current = null
    executionSequence.current += 1
    setFixtureId(initialFixture.id)
    setMazeMode('preset')
    setExecution(null)
    setExecutionError(null)
    setRunState('idle')
  }

  function changeFixture(nextFixture: string) {
    executionAbort.current?.abort()
    executionAbort.current = null
    executionSequence.current += 1
    setFixtureId(nextFixture)
    setMazeMode('preset')
    setExecution(null)
    setExecutionError(null)
    setRunState('idle')
  }

  function changeMazeMode(nextMode: 'preset' | 'custom') {
    if (nextMode === mazeMode) return
    executionAbort.current?.abort()
    executionAbort.current = null
    executionSequence.current += 1
    setMazeMode(nextMode)
    setExecution(null)
    setExecutionError(null)
    setRunState('idle')
  }

  function changeCustomMaze(next: PathfindingRequest) {
    executionAbort.current?.abort()
    executionAbort.current = null
    executionSequence.current += 1
    setCustomMaze(next)
    setExecution(null)
    setExecutionError(null)
    setRunState('idle')
  }

  function renderPage() {
    switch (activeSection) {
      case 'laboratory':
        return (
          <LaboratoryPage
            fixture={fixture}
            mazeMode={mazeMode}
            customMaze={customMaze}
            onMazeModeChange={changeMazeMode}
            onCustomMazeChange={changeCustomMaze}
            onFixtureChange={changeFixture}
            onReset={resetExperiment}
            onRun={runExperiment}
            runState={runState}
            execution={execution}
            executionError={executionError}
            presentationMode={presentationMode}
            onTogglePresentation={() => setPresentationMode((enabled) => !enabled)}
          />
        )
      case 'source-code':
        return <SourceCodePage />
      case 'contracts-proofs':
        return <VerificationPage />
      case 'fault-injection':
        return <FaultInjectionPage />
      case 'benchmarks':
        return <BenchmarksPage />
      case 'build-provenance':
        return <BuildProvenancePage />
      case 'learn':
        return <LearnPage />
      case 'experiment-report':
        return <ExperimentReportPage fixture={fixture} />
    }
  }

  return (
    <div className={`app-shell ${presentationMode ? 'app-shell--presentation' : ''}`}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="topbar">
        <a className="brand" href="#laboratory" onClick={() => setActiveSection('laboratory')} aria-label="RattleLab home">
          <span className="brand-mark"><Diamond size={22} strokeWidth={1.8} /></span>
          <span>RattleLab</span>
        </a>
        <span className="workspace-context">Pathfinding workspace</span>
        <div className="topbar-meta">
          <span className="environment-label"><i aria-hidden="true" />Local environment</span>
          <a className="upstream-link" href="https://github.com/anthropics/rattle" target="_blank" rel="noreferrer">
            <ExternalLink size={16} />
            <span>Repository</span>
            <ArrowUpRight size={13} />
          </a>
        </div>
      </header>

      {presentationMode && (
        <div className="presentation-banner">
          <Activity size={15} />
          Presentation layout · fixture previews only
          <button type="button" onClick={() => setPresentationMode(false)}>Exit</button>
        </div>
      )}

      <div className="workspace-body">
        <aside className="workspace-sidebar">
          {navigationGroups.map((group) => (
            <div className="navigation-group" key={group.label}>
              <h2>{group.label}</h2>
              <nav aria-label={group.label}>
                {group.items.map((item) => {
                  const Icon = item.icon
                  const isActive = item.id === activeSection
                  return (
                    <a
                      aria-current={isActive ? 'page' : undefined}
                      className={`navigation-link ${isActive ? 'navigation-link--active' : ''}`}
                      href={`#${item.id}`}
                      key={item.id}
                      onClick={() => setActiveSection(item.id)}
                    >
                      <Icon size={15} aria-hidden="true" />
                      <span>{item.label}</span>
                    </a>
                  )
                })}
              </nav>
            </div>
          ))}
          <div className="sidebar-state"><i aria-hidden="true" />Rust adapter · 127.0.0.1:4174</div>
        </aside>
        <main className="main-content" id="main-content" key={activeSection}>
          {renderPage()}
        </main>
      </div>
    </div>
  )
}
