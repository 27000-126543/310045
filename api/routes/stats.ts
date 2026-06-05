import { Router, type Request, type Response } from 'express'
import { patients, plans, dailyStats } from '../db.js'

const router = Router()

router.get('/daily', (req: Request, res: Response): void => {
  const { startDate, endDate } = req.query

  let result = [...dailyStats]

  if (startDate && typeof startDate === 'string') {
    result = result.filter((s) => s.date >= startDate)
  }

  if (endDate && typeof endDate === 'string') {
    result = result.filter((s) => s.date <= endDate)
  }

  res.json({ success: true, data: result })
})

router.get('/overview', (req: Request, res: Response): void => {
  const totalPatients = patients.length
  const activePatients = patients.filter((p) => p.status === 'active').length
  const completedPatients = patients.filter((p) => p.status === 'completed').length

  const totalPlans = plans.length
  const pendingPlans = plans.filter((p) => p.status === 'pending').length
  const segmentingPlans = plans.filter((p) => p.status === 'segmenting').length
  const modeledPlans = plans.filter((p) => p.status === 'modeled').length
  const calculatingPlans = plans.filter((p) => p.status === 'calculating').length
  const optimizingPlans = plans.filter((p) => p.status === 'optimizing').length
  const reviewingPlans = plans.filter((p) => p.status === 'reviewing').length
  const approvedPlans = plans.filter((p) => p.status === 'approved').length
  const frozenPlans = plans.filter((p) => p.status === 'frozen').length

  const avgCoverage = plans.filter((p) => p.targetCoverage > 0).length > 0
    ? parseFloat((plans.filter((p) => p.targetCoverage > 0).reduce((sum, p) => sum + p.targetCoverage, 0) / plans.filter((p) => p.targetCoverage > 0).length).toFixed(1))
    : 0

  const avgOarDose = plans.filter((p) => p.oarMaxDose > 0).length > 0
    ? parseFloat((plans.filter((p) => p.oarMaxDose > 0).reduce((sum, p) => sum + p.oarMaxDose, 0) / plans.filter((p) => p.oarMaxDose > 0).length).toFixed(1))
    : 0

  const totalOptimizations = plans.reduce((sum, p) => sum + p.optimizationCount, 0)

  const diagnosisDistribution: Record<string, number> = {}
  patients.forEach((p) => {
    diagnosisDistribution[p.diagnosis] = (diagnosisDistribution[p.diagnosis] || 0) + 1
  })

  const techniqueDistribution: Record<string, number> = {}
  plans.forEach((p) => {
    techniqueDistribution[p.technique] = (techniqueDistribution[p.technique] || 0) + 1
  })

  const siteDistribution: Record<string, number> = {}
  patients.forEach((p) => {
    siteDistribution[p.treatmentSite] = (siteDistribution[p.treatmentSite] || 0) + 1
  })

  res.json({
    success: true,
    data: {
      patients: { total: totalPatients, active: activePatients, completed: completedPatients },
      plans: {
        total: totalPlans,
        byStatus: {
          pending: pendingPlans,
          segmenting: segmentingPlans,
          modeled: modeledPlans,
          calculating: calculatingPlans,
          optimizing: optimizingPlans,
          reviewing: reviewingPlans,
          approved: approvedPlans,
          frozen: frozenPlans,
        },
      },
      quality: { avgCoverage, avgOarDose, totalOptimizations },
      distributions: { byDiagnosis: diagnosisDistribution, byTechnique: techniqueDistribution, bySite: siteDistribution },
    },
  })
})

export default router
