import { Router, type Request, type Response } from 'express'
import { approvals, plans, generateId } from '../db.js'

const router = Router()

router.get('/', (req: Request, res: Response): void => {
  const { planId, level, status } = req.query

  let result = [...approvals]

  if (planId && typeof planId === 'string') {
    result = result.filter((a) => a.planId === planId)
  }

  if (level && typeof level === 'string') {
    result = result.filter((a) => a.level === parseInt(level, 10))
  }

  if (status && typeof status === 'string') {
    result = result.filter((a) => a.status === status)
  }

  res.json({ success: true, data: result })
})

router.post('/plans/:id/approve', (req: Request, res: Response): void => {
  const plan = plans.find((p) => p.id === req.params.id)
  if (!plan) {
    res.status(404).json({ success: false, error: '计划未找到' })
    return
  }

  if (plan.status !== 'reviewing') {
    res.status(400).json({ success: false, error: '计划当前状态不允许提交审批' })
    return
  }

  const planApprovals = approvals.filter((a) => a.planId === plan.id)
  const currentLevel = planApprovals.length > 0
    ? Math.max(...planApprovals.filter((a) => a.status === 'approved').map((a) => a.level), 0) + 1
    : 1

  if (currentLevel > 3) {
    res.status(400).json({ success: false, error: '计划已完成所有审批级别' })
    return
  }

  const existingPending = planApprovals.find((a) => a.level === currentLevel && a.status === 'pending')
  if (existingPending) {
    res.status(400).json({ success: false, error: '该级别已有待审批记录' })
    return
  }

  const approval = {
    id: generateId(),
    planId: plan.id,
    level: currentLevel,
    status: 'pending' as const,
    reviewer: '',
    comment: '',
    createdAt: new Date().toISOString(),
  }
  approvals.push(approval)
  res.status(201).json({ success: true, data: approval, message: `已提交第${currentLevel}级审批` })
})

router.put('/:id', (req: Request, res: Response): void => {
  const approval = approvals.find((a) => a.id === req.params.id)
  if (!approval) {
    res.status(404).json({ success: false, error: '审批记录未找到' })
    return
  }

  if (approval.status !== 'pending') {
    res.status(400).json({ success: false, error: '该审批已处理' })
    return
  }

  const { status, reviewer, comment } = req.body
  if (!status || !['approved', 'rejected'].includes(status)) {
    res.status(400).json({ success: false, error: '无效的审批状态' })
    return
  }

  approval.status = status
  approval.reviewer = reviewer || ''
  approval.comment = comment || ''

  if (status === 'approved') {
    const planApprovals = approvals.filter((a) => a.planId === approval.planId)
    const approvedLevels = planApprovals.filter((a) => a.status === 'approved').map((a) => a.level)
    if (approvedLevels.length >= 3 || (approval.level === 3 && status === 'approved')) {
      const plan = plans.find((p) => p.id === approval.planId)
      if (plan) {
        plan.status = 'approved'
        plan.updatedAt = new Date().toISOString()
      }
    }
  }

  if (status === 'rejected') {
    const plan = plans.find((p) => p.id === approval.planId)
    if (plan) {
      plan.status = 'optimizing'
      plan.updatedAt = new Date().toISOString()
    }
  }

  res.json({ success: true, data: approval })
})

router.post('/plans/:id/push-to-rt', (req: Request, res: Response): void => {
  const plan = plans.find((p) => p.id === req.params.id)
  if (!plan) {
    res.status(404).json({ success: false, error: '计划未找到' })
    return
  }

  if (plan.status !== 'approved') {
    res.status(400).json({ success: false, error: '计划未完成审批，无法推送到放疗设备' })
    return
  }

  const planApprovals = approvals.filter((a) => a.planId === plan.id && a.status === 'approved')
  if (planApprovals.length < 3) {
    res.status(400).json({ success: false, error: '三级审批未全部通过' })
    return
  }

  res.json({ success: true, data: { planId: plan.id, planName: plan.name, pushedAt: new Date().toISOString(), status: 'pushed' }, message: '计划已成功推送到放疗设备' })
})

export default router
