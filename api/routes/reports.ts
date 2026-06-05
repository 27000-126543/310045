import { Router, type Request, type Response } from 'express'
import { plans, patients, generateId } from '../db.js'

const router = Router()

function generateDvhCurve(maxDose: number, type: 'ptv' | 'oar'): { dose: number; volume: number }[] {
  const points: { dose: number; volume: number }[] = []
  const steps = 50

  for (let i = 0; i <= steps; i++) {
    const dose = parseFloat(((maxDose * i) / steps).toFixed(1))
    let volume: number

    if (type === 'ptv') {
      if (dose < maxDose * 0.85) {
        volume = 100 - (dose / (maxDose * 0.85)) * 5
      } else if (dose < maxDose * 1.05) {
        const t = (dose - maxDose * 0.85) / (maxDose * 0.2)
        volume = 95 * (1 - Math.pow(t, 0.5))
      } else {
        const t = (dose - maxDose * 1.05) / (maxDose * 0.15)
        volume = Math.max(5 * (1 - t * t), 0)
      }
    } else {
      volume = 100 * Math.exp(-2.5 * Math.pow(dose / maxDose, 1.5))
    }

    points.push({ dose, volume: parseFloat(Math.max(volume, 0).toFixed(1)) })
  }

  return points
}

function generateIsodoseData(plan: typeof plans[0]): Record<string, unknown> {
  const levels = [
    { label: '105%', dose: plan.totalDose * 1.05, color: '#ff0000' },
    { label: '100%', dose: plan.totalDose, color: '#ff6600' },
    { label: '95%', dose: plan.totalDose * 0.95, color: '#ffcc00' },
    { label: '80%', dose: plan.totalDose * 0.8, color: '#00cc00' },
    { label: '50%', dose: plan.totalDose * 0.5, color: '#0066ff' },
    { label: '30%', dose: plan.totalDose * 0.3, color: '#9900cc' },
  ]

  return {
    planId: plan.id,
    totalDose: plan.totalDose,
    levels: levels.map((l) => ({
      ...l,
      dose: parseFloat(l.dose.toFixed(1)),
      contours: Array.from({ length: 3 }, (_, i) => ({
        sliceIndex: 40 + i * 20,
        points: Array.from({ length: 12 }, (_, j) => ({
          x: parseFloat((Math.cos((j * 2 * Math.PI) / 12) * (50 - l.dose / plan.totalDose * 20 + Math.random() * 5)).toFixed(1)),
          y: parseFloat((Math.sin((j * 2 * Math.PI) / 12) * (50 - l.dose / plan.totalDose * 20 + Math.random() * 5)).toFixed(1)),
        })),
      })),
    })),
  }
}

function generateBevData(plan: typeof plans[0]): Record<string, unknown> {
  return {
    planId: plan.id,
    beams: plan.beams.map((b) => ({
      ...b,
      fieldSize: { x: parseFloat((8 + Math.random() * 12).toFixed(1)), y: parseFloat((6 + Math.random() * 10).toFixed(1)) },
      mlcPositions: Array.from({ length: 30 }, () => parseFloat((-5 + Math.random() * 10).toFixed(1))),
    })),
    structures: ['PTV', 'OAR1', 'OAR2'].map((name) => ({
      name,
      outline: Array.from({ length: 20 }, (_, i) => ({
        x: parseFloat((Math.cos((i * 2 * Math.PI) / 20) * (15 + Math.random() * 10)).toFixed(1)),
        y: parseFloat((Math.sin((i * 2 * Math.PI) / 20) * (15 + Math.random() * 10)).toFixed(1)),
      })),
    })),
  }
}

router.get('/plans/:id/dvh', (req: Request, res: Response): void => {
  const plan = plans.find((p) => p.id === req.params.id)
  if (!plan) {
    res.status(404).json({ success: false, error: '计划未找到' })
    return
  }

  const oarStructures = getOarStructures(plan)
  const structures = [
    {
      name: 'PTV',
      type: 'target' as const,
      data: generateDvhCurve(plan.totalDose, 'ptv'),
      metrics: { d95: parseFloat((plan.totalDose * 0.95).toFixed(1)), d2: parseFloat((plan.totalDose * 1.05).toFixed(1)), mean: parseFloat((plan.totalDose * 0.98).toFixed(1)) },
    },
    ...oarStructures.map((oar) => ({
      name: oar,
      type: 'oar' as const,
      data: generateDvhCurve(plan.totalDose * 0.8, 'oar'),
      metrics: { dmax: parseFloat((15 + Math.random() * 35).toFixed(1)), dmean: parseFloat((8 + Math.random() * 20).toFixed(1)), v50: parseFloat((Math.random() * 30).toFixed(1)) },
    })),
  ]

  res.json({ success: true, data: { planId: plan.id, structures, prescription: { totalDose: plan.totalDose, fractions: plan.fractions, fractionDose: parseFloat((plan.totalDose / plan.fractions).toFixed(2)) } } })
})

router.get('/plans/:id/isodose', (req: Request, res: Response): void => {
  const plan = plans.find((p) => p.id === req.params.id)
  if (!plan) {
    res.status(404).json({ success: false, error: '计划未找到' })
    return
  }
  res.json({ success: true, data: generateIsodoseData(plan) })
})

router.get('/plans/:id/bev', (req: Request, res: Response): void => {
  const plan = plans.find((p) => p.id === req.params.id)
  if (!plan) {
    res.status(404).json({ success: false, error: '计划未找到' })
    return
  }
  res.json({ success: true, data: generateBevData(plan) })
})

router.post('/plans/compare', (req: Request, res: Response): void => {
  const { planIds } = req.body
  if (!planIds || !Array.isArray(planIds) || planIds.length < 2) {
    res.status(400).json({ success: false, error: '请提供至少两个计划ID' })
    return
  }

  const comparePlans = planIds.map((id: string) => plans.find((p) => p.id === id)).filter(Boolean)
  if (comparePlans.length !== planIds.length) {
    res.status(404).json({ success: false, error: '部分计划未找到' })
    return
  }

  const comparison = comparePlans.map((plan) => {
    if (!plan) return null
    const oarStructures = getOarStructures(plan)
    return {
      planId: plan.id,
      planName: plan.name,
      technique: plan.technique,
      totalDose: plan.totalDose,
      targetCoverage: plan.targetCoverage,
      oarMaxDose: plan.oarMaxDose,
      coverageScore: plan.coverageScore,
      beamCount: plan.beams.length,
      dvh: {
        PTV: generateDvhCurve(plan.totalDose, 'ptv'),
        ...Object.fromEntries(oarStructures.map((oar) => [oar, generateDvhCurve(plan.totalDose * 0.8, 'oar')])),
      },
    }
  })

  res.json({ success: true, data: comparison })
})

function getOarStructures(plan: typeof plans[0]): string[] {
  const oarMap: Record<string, string[]> = {
    '肺部': ['脊髓', '心脏', '食管'],
    '肝脏': ['脊髓', '肾脏', '胃'],
    '鼻咽': ['脊髓', '腮腺', '视神经'],
    '脑部': ['脑干', '视神经', '晶体'],
    '食管': ['脊髓', '心脏', '肺'],
    '乳腺': ['心脏', '肺', '甲状腺'],
    '前列腺': ['膀胱', '直肠', '股骨头'],
    '宫颈': ['膀胱', '直肠', '小肠'],
    '甲状腺': ['脊髓', '气管', '食管'],
  }
  const patient = patients.find((p) => p.id === plan.patientId)
  if (!patient) return ['脊髓', '心脏', '肺']
  return oarMap[patient.treatmentSite] || ['脊髓', '心脏', '肺']
}

export default router
