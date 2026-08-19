import { createAuthenticatedClient, hasSupabaseConfig } from '../lib/supabase.js'

export async function requireAuth(request, response, next) {
  if (!hasSupabaseConfig) {
    return response.status(503).json({
      error: {
        code: 'AUTH_NOT_CONFIGURED',
        message: 'Supabase authentication is not configured on the server.',
      },
    })
  }

  const authorization = request.get('authorization')
  const accessToken = authorization?.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length).trim()
    : ''

  if (!accessToken) {
    return response.status(401).json({
      error: {
        code: 'AUTH_REQUIRED',
        message: 'A valid bearer token is required.',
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
          message: 'The supplied access token is invalid or expired.',
        },
      })
    }

    request.auth = { client, user: data.user }
    return next()
  } catch (error) {
    console.error('Authentication check failed:', error)
    return response.status(503).json({
      error: {
        code: 'AUTH_UNAVAILABLE',
        message: 'Authentication service is temporarily unavailable.',
      },
    })
  }
}