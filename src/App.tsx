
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
    <div className="bg-slate-900 text-white min-h-screen">
      <nav className="h-12 border-b border-slate-700 flex px-4 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 h-full whitespace-nowrap ${
              tab === t.id
                ? 'border-b-2 border-blue-500 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {!online && (
        <p className="bg-yellow-900 text-yellow-200 text-sm text-center py-2">
          You're offline. The AI and voice features need an internet connection.
        </p>
      )}

      {tab === 'chat' && (
        <div className="h-[calc(100vh-3rem)]">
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