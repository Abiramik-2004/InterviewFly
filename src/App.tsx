
import { useState } from 'react'
import Chat from './components/chat'
import Setup from './components/setup'
import Session from './components/Session'
import Summary from './components/Summary'
import type { Config, Round } from './lib/interview'

type Tab = 'interview' | 'chat'
type Stage = 'setup' | 'session' | 'summary'

export default function App() {
  const [tab, setTab] = useState<Tab>('interview')
  const [stage, setStage] = useState<Stage>('setup')
  const [config, setConfig] = useState<Config | null>(null)
  const [rounds, setRounds] = useState<Round[]>([])

  const tabClass = (t: Tab) =>
    `px-4 h-full ${
      tab === t
        ? 'border-b-2 border-blue-500 text-white'
        : 'text-slate-400 hover:text-white'
    }`

  return (
    <div className="bg-slate-900 text-white min-h-screen">
      <nav className="h-12 border-b border-slate-700 flex px-4">
        <button
          className={tabClass('interview')}
          onClick={() => setTab('interview')}
        >
          Mock Interview
        </button>

        <button
          className={tabClass('chat')}
          onClick={() => setTab('chat')}
        >
          Chat
        </button>
      </nav>

      {tab === 'chat' && (
        <div className="h-[calc(100vh-3rem)]">
          <Chat />
        </div>
      )}

      {tab === 'interview' && (
        <>
          {stage === 'setup' && (
            <Setup
              onStart={(c) => {
                setConfig(c)
                setRounds([])
                setStage('session')
              }}
            />
          )}

          {stage === 'session' && config && (
            <Session
              config={config}
              onFinish={(r) => {
                setRounds(r)
                setStage('summary')
              }}
              onQuit={() => setStage('setup')}
            />
          )}

          {stage === 'summary' && (
            <Summary
              rounds={rounds}
              onRestart={() => setStage('setup')}
            />
          )}
        </>
      )}
    </div>
  )
}
