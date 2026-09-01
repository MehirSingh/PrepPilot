import { Router } from 'express'
import { requireAuth } from '../middleware/requireAuth.js'
import { getLocalIntakeSnapshot } from '../lib/localStore.js'
import { analyzeInterviewMaterials, isAnalysisConfigured } from '../services/analysisService.js'

const router = Router()
router.use(requireAuth)

function getSafeAiFailureMessage() {
  return 'AI service is temporarily unavailable. Please check your AI configuration and try again.'
}

router.post('/run', async (request, response) => {
  const userId = request.auth.user.id
  const localMaterials = request.auth.mode === 'local' ? getLocalIntakeSnapshot(userId) : null

  if (!isAnalysisConfigured) {
    return response.status(503).json({
      error: {
        code: 'AI_NOT_CONFIGURED',
        message: getSafeAiFailureMessage(),
      },
    })
  }

  let materials
  let jobDescription

  if (request.auth.mode === 'local') {
    materials = localMaterials.resume
    jobDescription = localMaterials.jobDescription
  } else {
    const { data: resumeData, error: readError } = await request.auth.client
      .from('candidate_documents')
      .select('content')
      .eq('user_id', userId)
      .eq('document_type', 'resume')
      .maybeSingle()

    const { data: jobData, error: jobError } = await request.auth.client
      .from('job_descriptions')
      .select('content')
      .eq('user_id', userId)
      .maybeSingle()

    if (readError || jobError) {
      console.error('Analysis materials read failed:', readError || jobError)
      return response.status(502).json({
        error: { code: 'ANALYSIS_INPUT_READ_FAILED', message: 'Unable to read interview materials.' },
      })
    }

    materials = resumeData
    jobDescription = jobData
  }

  if (!materials?.content || !jobDescription?.content) {
    return response.status(422).json({
      error: { code: 'ANALYSIS_INPUT_INCOMPLETE', message: 'Save both a resume and job description before analyzing.' },
    })
  }

  if (request.auth.mode !== 'local') {
    await Promise.all([
      request.auth.client
        .from('candidate_documents')
        .update({ analysis_status: 'processing' })
        .eq('user_id', userId)
        .eq('document_type', 'resume'),
      request.auth.client
        .from('job_descriptions')
        .update({ analysis_status: 'processing' })
        .eq('user_id', userId),
    ])
  }

  try {
    const analysis = await analyzeInterviewMaterials({
      resume: materials.content,
      jobDescription: jobDescription.content,
    })

    if (request.auth.mode !== 'local') {
      const [resumeUpdate, jobUpdate] = await Promise.all([
        request.auth.client
          .from('candidate_documents')
          .update({ analysis: analysis.candidate, analysis_status: 'complete' })
          .eq('user_id', userId)
          .eq('document_type', 'resume'),
        request.auth.client
          .from('job_descriptions')
          .update({ analysis: { ...analysis.job, match: analysis.match }, analysis_status: 'complete' })
          .eq('user_id', userId),
      ])

      if (resumeUpdate.error || jobUpdate.error) throw resumeUpdate.error || jobUpdate.error
    }

    return response.json({ analysis })
  } catch (error) {
    console.error('Interview material analysis failed:', error)

    if (request.auth.mode !== 'local') {
      await Promise.all([
        request.auth.client
          .from('candidate_documents')
          .update({ analysis_status: 'failed' })
          .eq('user_id', userId)
          .eq('document_type', 'resume'),
        request.auth.client
          .from('job_descriptions')
          .update({ analysis_status: 'failed' })
          .eq('user_id', userId),
      ])
    }

    return response.status(error.code === 'AI_NOT_CONFIGURED' ? 503 : 502).json({
      error: {
        code: error.code === 'AI_NOT_CONFIGURED' ? error.code : 'ANALYSIS_FAILED',
        message: getSafeAiFailureMessage(),
      },
    })
  }
})

export default router
