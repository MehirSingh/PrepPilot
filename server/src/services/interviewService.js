import { AzureOpenAI } from 'openai'

const rawEndpoint = process.env.AZURE_OPENAI_ENDPOINT || process.env.ENDPOINT_URL || ''
const apiKey = process.env.AZURE_OPENAI_API_KEY || ''
const deployment = process.env.AZURE_OPENAI_DEPLOYMENT || process.env.DEPLOYMENT_NAME || ''
const apiVersion = process.env.AZURE_OPENAI_API_VERSION || '2025-01-01-preview'
const normalizedEndpoint = rawEndpoint
  .replace(/\/$/, '')
  .replace(/\/openai\/.*$/i, '')

export const isInterviewGenerationConfigured = Boolean(normalizedEndpoint && apiKey && deployment)

const client = isInterviewGenerationConfigured
  ? new AzureOpenAI({
      apiKey,
      endpoint: normalizedEndpoint,
      apiVersion,
      deployment,
    })
  : null

const questionSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['questions'],
  properties: {
    questions: {
      type: 'array',
      minItems: 5,
      maxItems: 5,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'text', 'category'],
        properties: {
          id: { type: 'string' },
          text: { type: 'string' },
          category: { type: 'string', enum: ['behavioral', 'technical'] },
        },
      },
    },
  },
}

function createServiceError(code, message) {
  const error = new Error(message)
  error.code = code
  return error
}

export function validateInterviewQuestions(value) {
  if (!Array.isArray(value) || value.length !== 5) return false

  const hasBehavioralQuestion = value.some((question) => question?.category === 'behavioral')
  const hasTechnicalQuestion = value.some((question) => question?.category === 'technical')

  return hasBehavioralQuestion && hasTechnicalQuestion && value.every((question) => (
    question
    && typeof question === 'object'
    && !Array.isArray(question)
    && typeof question.id === 'string'
    && question.id.trim().length > 0
    && typeof question.text === 'string'
    && question.text.trim().length > 0
    && (question.category === 'behavioral' || question.category === 'technical')
    && Object.keys(question).length === 3
  ))
}

export async function generateInterviewQuestions({ resume, jobDescription, analysis }) {
  if (!isInterviewGenerationConfigured) {
    throw createServiceError('AI_NOT_CONFIGURED', 'Azure OpenAI interview generation is not configured.')
  }

  const completion = await client.chat.completions.create({
    model: deployment,
    temperature: 0.2,
    messages: [
      {
        role: 'system',
        content: 'You are PrepPilot, an interview coach. Generate exactly five concise interview questions grounded in the supplied resume, job description, and analysis. Mix behavioral and technical questions. Do not invent candidate experience or role requirements. Return only the requested structured JSON array.',
      },
      {
        role: 'user',
        content: `<resume>\n${resume}\n</resume>\n\n<job_description>\n${jobDescription}\n</job_description>\n\n<analysis>\n${JSON.stringify(analysis)}\n</analysis>`,
      },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: {
        name: 'preppilot_interview_questions',
        strict: true,
        schema: questionSchema,
      },
    },
  })

  const content = completion.choices[0]?.message?.content
  if (!content) throw createServiceError('AI_EMPTY_RESPONSE', 'Azure OpenAI returned no interview questions.')

  let questions
  try {
    questions = JSON.parse(content)
  } catch {
    throw createServiceError('AI_INVALID_JSON', 'Azure OpenAI returned malformed interview question JSON.')
  }

  if (!validateInterviewQuestions(questions?.questions)) {
    throw createServiceError('AI_INVALID_QUESTIONS', 'Azure OpenAI returned an invalid interview question structure.')
  }

  return questions.questions
}
