import { createApp } from './app.js'
import { config } from './config.js'
import { initializeDatabase } from './db.js'

async function startServer(): Promise<void> {
  try {
    await initializeDatabase()

    const app = createApp()

    app.listen(config.port, () => {
      console.log(
        `InterviewFly API running on http://localhost:${config.port}`
      )
    })
  } catch (error) {
    console.error('Failed to start InterviewFly API:', error)
    process.exit(1)
  }
}

void startServer()