
import { useState } from 'react'
import Chat from './components/chat'
import Setup from './components/setup'
import Session from './components/Session'
import Summary from './components/Summary'
import History from './components/History'
import ResumePanel from './components/ResumePanel'
import ProblemHelper from './components/ProblemHelper'
import Settings from './components/Settings'
import { saveSession } from './lib/storage'
import { useOnline } from './hooks/useOnline'
import type { Config, Round } from './lib/interview'

type Tab = 'interview' | 'helper' | 'history' | 'resume' | 'chat' | 'settings'
type Stage = 'setup' | 'session' | 'summary'

const TABS: { id: Tab; label: string }[] = [
  { id: 'interview', label: 'Mock interview' },
  { id: 'helper', label: 'Problem helper' },
  { id: 'history', label: 'History' },
  { id: 'resume', label: 'Resume' },
  { id: 'chat', label: 'Chat' },
  { id: 'settings', label: 'Settings' },
]

export default function App() {
  const [tab, setTab] = useState<Tab>('interview')
  const [stage, setStage] = useState<Stage>('setup')
  const [config, setConfig] = useState<Config | null>(null)
  const [rounds, setRounds] = useState<Round[]>([])
  const [saved, setSaved] = useState(true)

  const online = useOnline()

  return (
    <div className="app-bg text-white">
      <div className="grid-overlay" />
      <div className="sticky top-0 z-20 px-4 pt-3">
        <nav className="glass-strong !rounded-full h-14 flex items-center gap-1 px-3 overflow-x-auto max-w-5xl mx-auto">
          <span className="flex items-center gap-2 pl-2 pr-4 font-bold text-lg tracking-tight">
            <span className="text-green-400 text-xl">✈</span>
            <span className="text-gradient">InterviewFly</span>
          </span>
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-1.5 rounded-full text-sm whitespace-nowrap transition ${
              tab === t.id
                ? 'pill-active'
                : 'text-slate-300/80 hover:text-white hover:bg-white/10'
            }`}
          >
            {t.label}
          </button>
        ))}
        </nav>
      </div>

      {!online && (
        <p className="bg-yellow-500/15 border-y border-yellow-400/30 text-yellow-200 text-sm text-center py-2 backdrop-blur">
          You're offline. The AI and voice features need an internet connection.
        </p>
      )}

      {tab === 'chat' && (
        <div className="h-[calc(100vh-5rem)] max-w-4xl mx-auto">
          <Chat />
        </div>
      )}

      {tab === 'helper' && <ProblemHelper />}
      {tab === 'history' && <History />}
      {tab === 'resume' && <ResumePanel />}
      {tab === 'settings' && <Settings />}

      {tab === 'interview' && (
        <>
          {stage === 'setup' && (
            <Setup
              onStart={(c) => {
                setConfig(c)
                setStage('session')
              }}
            />
          )}

          {stage === 'session' && config && (
            <Session
              config={config}
              onFinish={(r) => {
                setSaved(saveSession(config, r))
                setRounds(r)
                setStage('summary')
              }}
              onQuit={() => setStage('setup')}
            />
          )}

          {stage === 'summary' && (
            <>
              {!saved && (
                <p className="max-w-3xl mx-auto px-6 pt-4 text-yellow-400 text-sm">
                  Couldn't save this interview (browser storage is full or blocked).
                </p>
              )}
              <Summary
                rounds={rounds}
                onRestart={() => setStage('setup')}
              />
            </>
          )}
        </>
      )}
    </div>
  )
}