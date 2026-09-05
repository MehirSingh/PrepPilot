import { Router } from 'express'
import { requireAuth } from '../middleware/requireAuth.js'
import { generateInterviewQuestions, isInterviewGenerationConfigured } from '../services/interviewService.js'

const router = Router()
router.use(requireAuth)

router.post('/generate-questions', async (request, response) => {
  if (request.auth.mode === 'local') {
    return response.status(503).json({
      error: {
        code: 'INTERVIEW_GENERATION_REQUIRES_SUPABASE',
        message: 'Interview generation requires persisted Supabase analysis data.',
      },
    })
  }

  if (!isInterviewGenerationConfigured) {
    return response.status(503).json({
      error: {
        code: 'AI_NOT_CONFIGURED',
        message: 'Azure OpenAI interview generation is not configured.',
      },
    })
  }

  const userId = request.auth.user.id
  const [resumeResult, jobResult] = await Promise.all([
    request.auth.client
      .from('candidate_documents')
      .select('content, analysis, analysis_status')
      .eq('user_id', userId)
      .eq('document_type', 'resume')
      .maybeSingle(),
    request.auth.client
      .from('job_descriptions')
      .select('content, analysis, analysis_status')
      .eq('user_id', userId)
      .maybeSingle(),
  ])

  if (resumeResult.error || jobResult.error) {
    console.error('Interview generation materials read failed:', resumeResult.error || jobResult.error)
    return response.status(502).json({
      error: { code: 'INTERVIEW_INPUT_READ_FAILED', message: 'Unable to read the saved interview materials.' },
    })
  }

  const resume = resumeResult.data
  const jobDescription = jobResult.data
  if (!resume?.content || !jobDescription?.content) {
    return response.status(422).json({
      error: { code: 'INTERVIEW_INPUT_INCOMPLETE', message: 'Save both a resume and job description before generating questions.' },
    })
  }

  if (!resume.analysis || !jobDescription.analysis || resume.analysis_status !== 'complete' || jobDescription.analysis_status !== 'complete') {
    return response.status(422).json({
      error: { code: 'INTERVIEW_ANALYSIS_INCOMPLETE', message: 'Complete interview material analysis before generating questions.' },
    })
  }

  try {
    const questions = await generateInterviewQuestions({
      resume: resume.content,
      jobDescription: jobDescription.content,
      analysis: { candidate: resume.analysis, job: jobDescription.analysis },
    })

    const { data: session, error: insertError } = await request.auth.client
      .from('interview_sessions')
      .insert({
        user_id: userId,
        questions,
        answers: [],
        status: 'in_progress',
      })
      .select('id')
      .single()

    if (insertError) {
      console.error('Interview session creation failed:', insertError)
      return response.status(502).json({
        error: { code: 'INTERVIEW_SESSION_CREATE_FAILED', message: 'Unable to create the interview session.' },
      })
    }

    return response.status(201).json({ sessionId: session.id, questions })
  } catch (error) {
    console.error('Interview question generation failed:', error)
    const knownCodes = new Set(['AI_NOT_CONFIGURED', 'AI_EMPTY_RESPONSE', 'AI_INVALID_JSON', 'AI_INVALID_QUESTIONS'])
    return response.status(error.code === 'AI_NOT_CONFIGURED' ? 503 : 502).json({
      error: {
        code: knownCodes.has(error.code) ? error.code : 'INTERVIEW_GENERATION_FAILED',
        message: knownCodes.has(error.code) ? error.message : 'Unable to generate interview questions right now.',
      },
    })
  }
})

export default router
