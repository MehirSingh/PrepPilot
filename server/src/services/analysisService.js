import { AzureOpenAI } from 'openai'

const rawEndpoint = process.env.AZURE_OPENAI_ENDPOINT || process.env.ENDPOINT_URL || ''
const apiKey = process.env.AZURE_OPENAI_API_KEY || ''
const deployment = process.env.AZURE_OPENAI_DEPLOYMENT || process.env.DEPLOYMENT_NAME || ''
const apiVersion = process.env.AZURE_OPENAI_API_VERSION || '2025-01-01-preview'
const normalizedEndpoint = rawEndpoint
  .replace(/\/$/, '')
  .replace(/\/openai\/.*$/i, '')

export const isAnalysisConfigured = Boolean(normalizedEndpoint && apiKey && deployment)

const client = isAnalysisConfigured
  ? new AzureOpenAI({
      apiKey,
      endpoint: normalizedEndpoint,
      apiVersion,
      deployment,
    })
  : null

const analysisSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['candidate', 'job', 'match'],
  properties: {
    candidate: {
      type: 'object',
      additionalProperties: false,
      required: ['summary', 'skills', 'technologies', 'projects', 'experience', 'education', 'certifications', 'achievements'],
      properties: {
        summary: { type: 'string' },
        skills: { type: 'array', items: { type: 'string' } },
        technologies: { type: 'array', items: { type: 'string' } },
        projects: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['title', 'summary', 'technologies', 'impact'],
            properties: {
              title: { type: 'string' },
              summary: { type: 'string' },
              technologies: { type: 'array', items: { type: 'string' } },
              impact: { type: 'string' },
            },
          },
        },
        experience: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['company', 'role', 'highlights'],
            properties: {
              company: { type: 'string' },
              role: { type: 'string' },
              highlights: { type: 'array', items: { type: 'string' } },
            },
          },
        },
        education: { type: 'array', items: { type: 'string' } },
        certifications: { type: 'array', items: { type: 'string' } },
        achievements: { type: 'array', items: { type: 'string' } },
      },
    },
    job: {
      type: 'object',
      additionalProperties: false,
      required: ['title', 'requiredSkills', 'responsibilities', 'behavioralExpectations', 'interviewThemes'],
      properties: {
        title: { type: 'string' },
        requiredSkills: { type: 'array', items: { type: 'string' } },
        responsibilities: { type: 'array', items: { type: 'string' } },
        behavioralExpectations: { type: 'array', items: { type: 'string' } },
        interviewThemes: { type: 'array', items: { type: 'string' } },
      },
    },
    match: {
      type: 'object',
      additionalProperties: false,
      required: ['matchingSkills', 'skillGaps', 'priorityTopics'],
      properties: {
        matchingSkills: { type: 'array', items: { type: 'string' } },
        skillGaps: { type: 'array', items: { type: 'string' } },
        priorityTopics: { type: 'array', items: { type: 'string' } },
      },
    },
  },
}

export async function analyzeInterviewMaterials({ resume, jobDescription }) {
  if (!isAnalysisConfigured) {
    const error = new Error('Azure OpenAI analysis is not configured.')
    error.code = 'AI_NOT_CONFIGURED'
    throw error
  }

  const completion = await client.chat.completions.create({
    model: deployment,
    temperature: 0.1,
    messages: [
      {
        role: 'system',
        content: 'You are PrepPilot, a careful interview preparation analyst. Extract only facts supported by the supplied resume and job description. Never invent employers, skills, metrics, or experience. Return concise structured data for downstream interview generation.',
      },
      {
        role: 'user',
        content: `<resume>\n${resume}\n</resume>\n\n<job_description>\n${jobDescription}\n</job_description>`,
      },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: {
        name: 'preppilot_material_analysis',
        strict: true,
        schema: analysisSchema,
      },
    },
  })

  const content = completion.choices[0]?.message?.content
  if (!content) throw new Error('Azure OpenAI returned an empty analysis.')
  return JSON.parse(content)
}
