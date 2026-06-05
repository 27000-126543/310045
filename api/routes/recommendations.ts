import { Router, type Request, type Response } from 'express'
import { recommendations, plans, patients, generateId } from '../db.js'

const router = Router()

router.get('/:treatmentSite', (req: Request, res: Response): void => {
  const { treatmentSite } = req.params
  const rec = recommendations.find((r) => r.treatmentSite === treatmentSite)
  if (!rec) {
    res.status(404).json({ success: false, error: '未找到该治疗部位的推荐方案' })
    return
  }
  res.json({ success: true, data: rec })
})

router.get('/plans/:id/quality-score', (req: Request, res: Response): void => {
  const plan = plans.find((p) => p.id === req.params.id)
  if (!plan) {
    res.status(404).json({ success: false, error: '计划未找到' })
    return
  }

  const patient = patients.find((p) => p.id === plan.patientId)
  const rec = recommendations.find((r) => r.treatmentSite === (patient?.treatmentSite || ''))

  let coverageScore = 0
  let oarScore = 0
  let conformityScore = 0
  let homogeneityScore = 0

  if (plan.targetCoverage > 0) {
    coverageScore = Math.min(plan.targetCoverage / 95 * 30, 30)
    oarScore = Math.max(30 - Math.max(plan.oarMaxDose - 45, 0) * 2, 0)
    conformityScore = Math.min(plan.targetCoverage * 0.2, 20)
    const hi = rec ? Math.abs(plan.totalDose * 1.05 - plan.totalDose * 0.95) / plan.totalDose : 0.1
    homogeneityScore = Math.max(20 - hi * 100, 0)
  }

  const totalScore = parseFloat((coverageScore + oarScore + conformityScore + homogeneityScore).toFixed(1))

  const issues: string[] = []
  if (plan.targetCoverage < 95) issues.push(`靶区覆盖率${plan.targetCoverage}%低于95%标准`)
  if (plan.oarMaxDose > 45) issues.push(`OAR最大剂量${plan.oarMaxDose}Gy超过45Gy限值`)
  if (rec && plan.totalDose !== rec.targetDose) issues.push(`处方剂量与推荐剂量${rec.targetDose}Gy不一致`)

  const suggestions: string[] = []
  if (plan.targetCoverage < 95) suggestions.push('建议增加靶区权重或调整射野角度')
  if (plan.oarMaxDose > 45) suggestions.push('建议增加OAR权重或减少射野数量')
  if (plan.beams.length < 4) suggestions.push('建议增加射野数量以提高适形度')

  res.json({
    success: true,
    data: {
      planId: plan.id,
      totalScore,
      breakdown: {
        coverage: parseFloat(coverageScore.toFixed(1)),
        oarProtection: parseFloat(oarScore.toFixed(1)),
        conformity: parseFloat(conformityScore.toFixed(1)),
        homogeneity: parseFloat(homogeneityScore.toFixed(1)),
      },
      issues,
      suggestions,
      recommendation: rec || null,
    },
  })
})

router.post('/alerts/discussion', (req: Request, res: Response): void => {
  const { planId, topic, content, author } = req.body
  if (!planId || !topic || !content) {
    res.status(400).json({ success: false, error: '缺少必填字段' })
    return
  }

  const plan = plans.find((p) => p.id === planId)
  if (!plan) {
    res.status(404).json({ success: false, error: '计划未找到' })
    return
  }

  const alert = {
    id: generateId(),
    planId,
    topic,
    content,
    author: author || '匿名',
    status: 'open',
    createdAt: new Date().toISOString(),
    replies: [],
  }

  res.status(201).json({ success: true, data: alert, message: '讨论已创建' })
})

export default router
