import { Router } from 'express'
import { requireAuth } from '../middleware/requireAuth.js'
import { analyzeInterviewMaterials, isAnalysisConfigured } from '../services/analysisService.js'

const router = Router()
router.use(requireAuth)

router.post('/run', async (request, response) => {
  if (!isAnalysisConfigured) {
    return response.status(503).json({
      error: {
        code: 'AI_NOT_CONFIGURED',
        message: 'Azure OpenAI analysis is not configured yet.',
      },
    })
  }

  const userId = request.auth.user.id
  const { data: materials, error: readError } = await request.auth.client
    .from('candidate_documents')
    .select('content')
    .eq('user_id', userId)
    .eq('document_type', 'resume')
    .maybeSingle()

  const { data: jobDescription, error: jobError } = await request.auth.client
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

  if (!materials?.content || !jobDescription?.content) {
    return response.status(422).json({
      error: { code: 'ANALYSIS_INPUT_INCOMPLETE', message: 'Save both a resume and job description before analyzing.' },
    })
  }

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

  try {
    const analysis = await analyzeInterviewMaterials({
      resume: materials.content,
      jobDescription: jobDescription.content,
    })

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
    return response.json({ analysis })
  } catch (error) {
    console.error('Interview material analysis failed:', error)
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

    return response.status(error.code === 'AI_NOT_CONFIGURED' ? 503 : 502).json({
      error: {
        code: error.code === 'AI_NOT_CONFIGURED' ? error.code : 'ANALYSIS_FAILED',
        message: error.code === 'AI_NOT_CONFIGURED' ? error.message : 'The interview materials could not be analyzed.',
      },
    })
  }
})

export default router
