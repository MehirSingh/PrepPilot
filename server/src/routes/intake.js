import { Router } from 'express'
import mammoth from 'mammoth'
import multer from 'multer'
import { PDFParse } from 'pdf-parse'
import { requireAuth } from '../middleware/requireAuth.js'
import { getLocalIntakeSnapshot, upsertLocalJobDescription, upsertLocalResume } from '../lib/localStore.js'

const router = Router()
const maxResumeLength = 100000
const maxJobDescriptionLength = 50000
const maxUploadSize = 10 * 1024 * 1024

const resumeUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxUploadSize },
  fileFilter: (_request, file, callback) => {
    const extension = file.originalname.toLowerCase().split('.').pop()
    if (extension === 'pdf' || extension === 'docx') return callback(null, true)

    const error = new Error('Resume file must be a PDF or DOCX document.')
    error.code = 'UNSUPPORTED_FILE_TYPE'
    return callback(error)
  },
})

router.use(requireAuth)

router.post('/upload', (request, response, next) => {
  resumeUpload.single('resume')(request, response, (error) => {
    if (!error) return next()

    if (error.code === 'LIMIT_FILE_SIZE') {
      return response.status(413).json({
        error: { code: 'RESUME_FILE_TOO_LARGE', message: 'Resume files must be 10 MB or smaller.' },
      })
    }

    return response.status(422).json({
      error: { code: error.code || 'RESUME_UPLOAD_INVALID', message: error.message || 'Unable to read the resume file.' },
    })
  })
}, async (request, response) => {
  if (!request.file) {
    return response.status(422).json({
      error: { code: 'RESUME_FILE_REQUIRED', message: 'Choose a PDF or DOCX resume file to upload.' },
    })
  }

  const extension = request.file.originalname.toLowerCase().split('.').pop()

  try {
    let content

    if (extension === 'pdf') {
      const parser = new PDFParse({ data: request.file.buffer })
      try {
        const result = await parser.getText()
        content = result.text
      } finally {
        await parser.destroy()
      }
    } else {
      const result = await mammoth.extractRawText({ buffer: request.file.buffer })
      content = result.value
    }

    const text = content?.trim()
    if (!text) throw new Error('No readable text was found in the resume file.')

    return response.json({ text, fileName: request.file.originalname })
  } catch (error) {
    console.error('Resume extraction failed:', error)
    return response.status(422).json({
      error: { code: 'RESUME_EXTRACTION_FAILED', message: 'We could not extract readable text from that resume file.' },
    })
  }
})

router.get('/', async (request, response) => {
  if (request.auth.mode === 'local') {
    return response.json(getLocalIntakeSnapshot(request.auth.user.id))
  }

  const [resumeResult, jobResult] = await Promise.all([
    request.auth.client
      .from('candidate_documents')
      .select('id, document_type, source, file_name, content, analysis, analysis_status, created_at, updated_at')
      .eq('user_id', request.auth.user.id)
      .eq('document_type', 'resume')
      .maybeSingle(),
    request.auth.client
      .from('job_descriptions')
      .select('id, title, content, analysis, analysis_status, created_at, updated_at')
      .eq('user_id', request.auth.user.id)
      .maybeSingle(),
  ])

  if (resumeResult.error || jobResult.error) {
    console.error('Intake read failed:', resumeResult.error || jobResult.error)
    return response.status(502).json({
      error: { code: 'INTAKE_READ_FAILED', message: 'Unable to load your interview materials.' },
    })
  }

  return response.json({ resume: resumeResult.data, jobDescription: jobResult.data })
})

router.patch('/', async (request, response) => {
  const { resumeContent, jobDescription, jobTitle = null } = request.body || {}
  const hasResume = resumeContent !== undefined
  const hasJobDescription = jobDescription !== undefined

  if (!hasResume && !hasJobDescription) {
    return response.status(422).json({
      error: { code: 'INTAKE_UPDATE_EMPTY', message: 'Provide resume content or a job description.' },
    })
  }

  if (hasResume && (typeof resumeContent !== 'string' || resumeContent.trim().length < 80 || resumeContent.length > maxResumeLength)) {
    return response.status(422).json({
      error: { code: 'RESUME_INVALID', message: 'Resume text must be between 80 and 100,000 characters.' },
    })
  }

  if (hasJobDescription && (typeof jobDescription !== 'string' || jobDescription.trim().length < 80 || jobDescription.length > maxJobDescriptionLength)) {
    return response.status(422).json({
      error: { code: 'JOB_DESCRIPTION_INVALID', message: 'Job description must be between 80 and 50,000 characters.' },
    })
  }

  if (request.auth.mode === 'local') {
    const nextResume = hasResume ? upsertLocalResume(request.auth.user.id, {
      content: resumeContent.trim(),
      analysis_status: 'pending',
    }) : undefined
    const nextJobDescription = hasJobDescription ? upsertLocalJobDescription(request.auth.user.id, {
      title: typeof jobTitle === 'string' ? jobTitle.trim().slice(0, 160) || null : null,
      content: jobDescription.trim(),
      analysis_status: 'pending',
    }) : undefined

    return response.json({ saved: true, resume: nextResume, jobDescription: nextJobDescription })
  }

  const writes = []
  if (hasResume) {
    writes.push(request.auth.client.from('candidate_documents').upsert({
      user_id: request.auth.user.id,
      document_type: 'resume',
      source: 'paste',
      content: resumeContent.trim(),
      analysis_status: 'pending',
    }, { onConflict: 'user_id,document_type' }))
  }
  if (hasJobDescription) {
    writes.push(request.auth.client.from('job_descriptions').upsert({
      user_id: request.auth.user.id,
      title: typeof jobTitle === 'string' ? jobTitle.trim().slice(0, 160) || null : null,
      content: jobDescription.trim(),
      analysis_status: 'pending',
    }, { onConflict: 'user_id' }))
  }

  const results = await Promise.all(writes)
  const failedWrite = results.find((result) => result.error)
  if (failedWrite) {
    console.error('Intake update failed:', failedWrite.error)
    return response.status(502).json({
      error: { code: 'INTAKE_UPDATE_FAILED', message: 'Unable to save your interview materials.' },
    })
  }

  return response.json({ saved: true })
})

export default router