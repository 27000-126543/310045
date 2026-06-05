export async function fetchJson(url: string, options?: RequestInit) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  })
  return res.json()
}

export async function runRegistration(patientId: string, type: 'rigid' | 'deformable' = 'rigid') {
  return fetchJson(`/api/engine/register/${patientId}`, {
    method: 'POST',
    body: JSON.stringify({ type }),
  })
}

export async function runSegmentation(patientId: string) {
  return fetchJson(`/api/engine/segment/${patientId}`, {
    method: 'POST',
  })
}

export async function runDensityAssignment(patientId: string) {
  return fetchJson(`/api/engine/density/${patientId}`, {
    method: 'POST',
  })
}

export async function runDoseCalculation(patientId: string, nParticles = 20000) {
  return fetchJson(`/api/engine/dose/${patientId}`, {
    method: 'POST',
    body: JSON.stringify({ nParticles }),
  })
}

export async function runOptimization(patientId: string, method: 'gradient' | 'genetic' = 'gradient') {
  return fetchJson(`/api/engine/optimize/${patientId}`, {
    method: 'POST',
    body: JSON.stringify({ method }),
  })
}

export async function runFullPipeline(patientId: string) {
  return fetchJson(`/api/engine/pipeline/${patientId}`, {
    method: 'POST',
  })
}

export async function generatePDFReport(planId: string) {
  return fetchJson(`/api/reports/pdf/${planId}`, {
    method: 'POST',
  })
}

export async function pushToTTS(planId: string) {
  return fetchJson(`/api/plans/${planId}/push-to-tts`, {
    method: 'POST',
  })
}

export async function calculateDose(planId: string) {
  return fetchJson(`/api/plans/${planId}/calculate`, {
    method: 'POST',
  })
}

export async function optimizePlan(planId: string) {
  return fetchJson(`/api/plans/${planId}/optimize`, {
    method: 'POST',
  })
}
