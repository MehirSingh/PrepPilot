const store = {
  profiles: new Map(),
  candidateDocuments: new Map(),
  jobDescriptions: new Map(),
}

export function getLocalSessionUser() {
  return {
    id: 'local-user',
    email: 'guest@preppilot.app',
    role: 'local-dev',
  }
}

export function getLocalProfile(userId) {
  const existing = store.profiles.get(userId)
  return existing ?? {
    id: userId,
    display_name: 'Guest',
    target_role: 'Frontend track',
    experience_level: 'Mid level',
    avatar_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
}

export function setLocalProfile(userId, payload) {
  const current = getLocalProfile(userId)
  const next = {
    ...current,
    ...payload,
    id: userId,
    updated_at: new Date().toISOString(),
  }
  store.profiles.set(userId, next)
  return next
}

export function getLocalIntakeSnapshot(userId) {
  return {
    resume: store.candidateDocuments.get(userId) ?? null,
    jobDescription: store.jobDescriptions.get(userId) ?? null,
  }
}

export function upsertLocalResume(userId, payload) {
  const current = store.candidateDocuments.get(userId) ?? {
    id: `resume-${userId}`,
    user_id: userId,
    document_type: 'resume',
    source: 'paste',
    analysis_status: 'pending',
  }

  const next = {
    ...current,
    ...payload,
    user_id: userId,
    document_type: 'resume',
    updated_at: new Date().toISOString(),
  }

  store.candidateDocuments.set(userId, next)
  return next
}

export function upsertLocalJobDescription(userId, payload) {
  const current = store.jobDescriptions.get(userId) ?? {
    id: `job-${userId}`,
    user_id: userId,
    title: null,
    analysis_status: 'pending',
  }

  const next = {
    ...current,
    ...payload,
    user_id: userId,
    updated_at: new Date().toISOString(),
  }

  store.jobDescriptions.set(userId, next)
  return next
}

export function clearLocalStoreForUser(userId) {
  store.profiles.delete(userId)
  store.candidateDocuments.delete(userId)
  store.jobDescriptions.delete(userId)
}
