import 'dotenv/config'
import dotenv from 'dotenv'
import express from 'express'
import analysisRouter from './routes/analysis.js'
import interviewRouter from './routes/interview.js'
import intakeRouter from './routes/intake.js'
import profileRouter from './routes/profile.js'

dotenv.config({ path: new URL('../.env', import.meta.url), override: false })
dotenv.config({ path: new URL('./.env', import.meta.url), override: false })

const app = express()
const port = Number(process.env.PORT || 3001)

app.disable('x-powered-by')
app.use(express.json({ limit: '1mb' }))

app.get('/api/health', (_request, response) => {
  response.json({
    status: 'ok',
    service: 'preppilot-api',
    timestamp: new Date().toISOString(),
  })
})

app.use('/api/profile', profileRouter)
app.use('/api/intake', intakeRouter)
app.use('/api/analysis', analysisRouter)
app.use('/api/interview', interviewRouter)

app.use((_request, response) => {
  response.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'The requested resource was not found.',
    },
  })
})

app.listen(port, () => {
  console.log(`PrepPilot API listening on http://localhost:${port}`)
})