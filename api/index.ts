
import type {
  IncomingMessage,
  ServerResponse,
} from 'node:http'

import { createApp } from '../server/app.js'
import { initializeDatabase } from '../server/db.js'

const app = createApp()

let initialization: Promise<void> | undefined

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  try {
    if (!initialization) {
      initialization = initializeDatabase().catch(
        (error: unknown) => {
          initialization = undefined
          throw error
        }
      )
    }

    await initialization

    app(req, res)
  } catch (error) {
    console.error('API initialization failed:', error)

    res.statusCode = 500

    res.setHeader(
      'Content-Type',
      'application/json'
    )

    res.end(
      JSON.stringify({
        error: 'Unable to initialize the server.',
      })
    )
  }
}
