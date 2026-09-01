import { createAuthenticatedClient, hasSupabaseConfig } from '../lib/supabase.js'
import { getLocalSessionUser } from '../lib/localStore.js'

const LOCAL_DEVELOPMENT_TOKEN = 'local-development-token'

export async function requireAuth(request, response, next) {
  const authorization = request.get('authorization')
  const accessToken = authorization?.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length).trim()
    : ''

  if (accessToken === LOCAL_DEVELOPMENT_TOKEN) {
    request.auth = { client: null, user: getLocalSessionUser(), mode: 'local' }
    return next()
  }

  if (!hasSupabaseConfig) {
    return response.status(503).json({
      error: {
        code: 'AUTH_NOT_CONFIGURED',
        message: 'Authentication is temporarily unavailable. Please try again later.',
      },
    })
  }

  if (!accessToken) {
    return response.status(401).json({
      error: {
        code: 'AUTH_REQUIRED',
        message: 'Authentication is required to continue.',
      },
    })
  }

  try {
    const client = createAuthenticatedClient(accessToken)
    const { data, error } = await client.auth.getUser(accessToken)

    if (error || !data.user) {
      return response.status(401).json({
        error: {
          code: 'AUTH_INVALID',
          message: 'Authentication failed. Please sign in again.',
        },
      })
    }

    request.auth = { client, user: data.user, mode: 'supabase' }
    return next()
  } catch (error) {
    console.error('Authentication check failed:', error)
    return response.status(503).json({
      error: {
        code: 'AUTH_UNAVAILABLE',
        message: 'Authentication is temporarily unavailable. Please try again later.',
      },
    })
  }
}