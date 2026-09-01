import { Router } from 'express'
import { requireAuth } from '../middleware/requireAuth.js'
import { getLocalProfile, setLocalProfile } from '../lib/localStore.js'

const router = Router()
const profileFields = ['display_name', 'target_role', 'experience_level', 'avatar_url']
const fieldLimits = {
  display_name: 100,
  target_role: 120,
  experience_level: 40,
  avatar_url: 500,
}

router.use(requireAuth)

router.get('/', async (request, response) => {
  if (request.auth.mode === 'local') {
    return response.json({ profile: getLocalProfile(request.auth.user.id) })
  }

  const { data, error } = await request.auth.client
    .from('profiles')
    .select('id, display_name, target_role, experience_level, avatar_url, created_at, updated_at')
    .eq('id', request.auth.user.id)
    .maybeSingle()

  if (error) {
    console.error('Profile read failed:', error)
    return response.status(502).json({
      error: { code: 'PROFILE_READ_FAILED', message: 'Unable to load your profile.' },
    })
  }

  return response.json({ profile: data })
})

router.patch('/', async (request, response) => {
  const payload = {}

  for (const field of profileFields) {
    if (request.body?.[field] === undefined) continue
    const value = request.body[field]

    if (value !== null && (typeof value !== 'string' || value.length > fieldLimits[field])) {
      return response.status(422).json({
        error: {
          code: 'PROFILE_FIELD_INVALID',
          message: `${field} must be a string with at most ${fieldLimits[field]} characters or null.`,
        },
      })
    }

    payload[field] = typeof value === 'string' ? value.trim() : value
  }

  if (Object.keys(payload).length === 0) {
    return response.status(422).json({
      error: { code: 'PROFILE_UPDATE_EMPTY', message: 'Provide at least one profile field.' },
    })
  }

  if (request.auth.mode === 'local') {
    return response.json({ profile: setLocalProfile(request.auth.user.id, payload) })
  }

  const { data, error } = await request.auth.client
    .from('profiles')
    .upsert({ id: request.auth.user.id, ...payload }, { onConflict: 'id' })
    .select('id, display_name, target_role, experience_level, avatar_url, created_at, updated_at')
    .single()

  if (error) {
    console.error('Profile update failed:', error)
    return response.status(502).json({
      error: { code: 'PROFILE_UPDATE_FAILED', message: 'Unable to save your profile.' },
    })
  }

  return response.json({ profile: data })
})

export default router