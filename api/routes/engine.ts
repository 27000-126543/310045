import { Router, type Request, type Response } from 'express'
import {
  runRegistration,
  runSegmentation,
  runDensityAssignment,
  runDoseCalculation,
  runOptimization,
  runFullPipeline,
} from '../engine.js'

const router = Router()

router.post('/register/:patientId', async (req: Request, res: Response): Promise<void> => {
  const patientId = req.params.patientId
  const type = (req.body.type as 'rigid' | 'deformable') || 'rigid'

  try {
    const result = await runRegistration(patientId, type)
    if (!result.success) {
      res.status(500).json({
        success: false,
        error: '配准计算失败',
        details: result.stderr
      })
      return
    }
    res.json({
      success: true,
      data: result.data,
      stdout: result.stdout
    })
  } catch (err) {
    res.status(500).json({
      success: false,
      error: '服务器错误',
      details: (err as Error).message
    })
  }
})

router.post('/segment/:patientId', async (req: Request, res: Response): Promise<void> => {
  const patientId = req.params.patientId

  try {
    const result = await runSegmentation(patientId)
    if (!result.success) {
      res.status(500).json({
        success: false,
        error: '分割计算失败',
        details: result.stderr
      })
      return
    }
    res.json({
      success: true,
      data: result.data,
      stdout: result.stdout
    })
  } catch (err) {
    res.status(500).json({
      success: false,
      error: '服务器错误',
      details: (err as Error).message
    })
  }
})

router.post('/density/:patientId', async (req: Request, res: Response): Promise<void> => {
  const patientId = req.params.patientId

  try {
    const result = await runDensityAssignment(patientId)
    if (!result.success) {
      res.status(500).json({
        success: false,
        error: '密度赋值失败',
        details: result.stderr
      })
      return
    }
    res.json({
      success: true,
      data: result.data,
      stdout: result.stdout
    })
  } catch (err) {
    res.status(500).json({
      success: false,
      error: '服务器错误',
      details: (err as Error).message
    })
  }
})

router.post('/dose/:patientId', async (req: Request, res: Response): Promise<void> => {
  const patientId = req.params.patientId
  const nParticles = req.body.nParticles || 50000

  try {
    const result = await runDoseCalculation(patientId, nParticles)
    if (!result.success) {
      res.status(500).json({
        success: false,
        error: '剂量计算失败',
        details: result.stderr
      })
      return
    }
    res.json({
      success: true,
      data: result.data,
      stdout: result.stdout
    })
  } catch (err) {
    res.status(500).json({
      success: false,
      error: '服务器错误',
      details: (err as Error).message
    })
  }
})

router.post('/optimize/:patientId', async (req: Request, res: Response): Promise<void> => {
  const patientId = req.params.patientId
  const method = (req.body.method as 'gradient' | 'genetic') || 'gradient'

  try {
    const result = await runOptimization(patientId, method)
    if (!result.success) {
      res.status(500).json({
        success: false,
        error: '优化计算失败',
        details: result.stderr
      })
      return
    }
    res.json({
      success: true,
      data: result.data,
      stdout: result.stdout
    })
  } catch (err) {
    res.status(500).json({
      success: false,
      error: '服务器错误',
      details: (err as Error).message
    })
  }
})

router.post('/pipeline/:patientId', async (req: Request, res: Response): Promise<void> => {
  const patientId = req.params.patientId

  try {
    const result = await runFullPipeline(patientId)
    if (!result.success) {
      res.status(500).json({
        success: false,
        error: '全流程计算失败',
        details: result.stderr
      })
      return
    }
    res.json({
      success: true,
      data: result.data,
      stdout: result.stdout
    })
  } catch (err) {
    res.status(500).json({
      success: false,
      error: '服务器错误',
      details: (err as Error).message
    })
  }
})

export default router
