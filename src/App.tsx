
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
import QuestionBank from './components/QuestionBank'
type Tab = 'interview' | 'questions' | 'helper' | 'history' | 'resume' | 'chat' | 'settings'
type Stage = 'setup' | 'session' | 'summary'

const TABS: { id: Tab; label: string }[] = [
  { id: 'interview', label: 'Mock interview' },
  { id: 'questions', label: 'Question bank' },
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
            <span className="text-green-400 text-xl inline-flex items-center">
                <svg
                  viewBox="0 0 600 530"
                  fill="currentColor"
                  className="w-[1em] h-[1em]"
                  aria-hidden="true"
                >
                  <path d="M135.72 44.03C202.216 93.951 273.74 195.17 300 249.49c26.262-54.316 97.782-155.54 164.28-205.46C512.26 8.009 590-19.862 590 68.825c0 17.712-10.155 148.79-16.111 170.07-20.703 73.984-96.144 92.854-163.25 81.433 117.3 19.964 147.14 86.092 82.697 152.22-122.39 125.59-175.91-31.511-189.63-71.766-2.514-7.38-3.69-10.832-3.708-7.896-.017-2.936-1.194.517-3.708 7.896-13.714 40.255-67.233 197.36-189.63 71.766-64.444-66.128-34.605-132.26 82.697-152.22-67.108 11.421-142.55-7.449-163.25-81.433C20.155 217.615 10 86.537 10 68.825 10-19.862 87.742 8.009 135.72 44.03z" />
                </svg>
              </span>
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
      {tab === 'questions' && <QuestionBank />}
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