import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import fs from 'fs'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import { generateId, plans, patients, approvals } from './db.js'
import { runPythonScript } from './engine.js'
import authRoutes from './routes/auth.js'
import patientRoutes from './routes/patients.js'
import planRoutes from './routes/plans.js'
import approvalRoutes from './routes/approvals.js'
import reportRoutes from './routes/reports.js'
import recommendationRoutes from './routes/recommendations.js'
import statsRoutes from './routes/stats.js'
import engineRoutes from './routes/engine.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ENGINE_DIR = path.resolve(__dirname, '../engine')

dotenv.config()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '50mb' }))
app.use(express.urlencoded({ extended: true, limit: '50mb' }))

app.use('/api/auth', authRoutes)
app.use('/api/patients', patientRoutes)
app.use('/api/plans', planRoutes)
app.use('/api/approvals', approvalRoutes)
app.use('/api/reports', reportRoutes)
app.use('/api/recommendations', recommendationRoutes)
app.use('/api/stats', statsRoutes)
app.use('/api/engine', engineRoutes)

app.use(
  '/api/health',
  (req: Request, res: Response, next: NextFunction): void => {
    res.status(200).json({
      success: true,
      message: 'ok',
    })
  },
)

const REPORTS_DIR = path.resolve(__dirname, '../data/reports')
if (!fs.existsSync(REPORTS_DIR)) {
  fs.mkdirSync(REPORTS_DIR, { recursive: true })
}

app.get('/reports/pdf/:filename', (req: Request, res: Response): void => {
  const filePath = path.join(REPORTS_DIR, req.params.filename)
  if (fs.existsSync(filePath)) {
    res.download(filePath)
  } else {
    res.status(404).json({ success: false, error: 'PDF file not found' })
  }
})

app.post('/api/reports/pdf/:planId', async (req: Request, res: Response): Promise<void> => {
  const plan = plans.find((p) => p.id === req.params.planId)
  if (!plan) {
    res.status(404).json({ success: false, error: '计划未找到' })
    return
  }

  const patient = patients.find((p) => p.id === plan.patientId)

  try {
    const reportData = {
      planId: plan.id,
      patientName: patient?.name || '未知',
      planName: plan.name,
      diagnosis: patient?.diagnosis || 'N/A',
      createdAt: plan.createdAt,
      targetCoverage: plan.targetCoverage,
      oarMaxDose: plan.oarMaxDose,
      conformityIndex: plan.conformityIndex || 0,
      homogeneityIndex: plan.homogeneityIndex || 0,
      beams: plan.beams,
      optimizationCount: plan.optimizationCount,
      status: plan.status,
      technique: plan.technique,
      totalDose: plan.totalDose,
      fractions: plan.fractions,
      dvhData: plan.doseResult?.dvh || null,
      generatedAt: new Date().toISOString(),
    }

    const filename = `RadOptima_Report_${plan.id}.pdf`
    const outputPdfPath = path.join(REPORTS_DIR, filename)

    const scriptPath = path.join(ENGINE_DIR, 'reports', 'pdf_report.py')
    const result = await runPythonScript(scriptPath, [
      JSON.stringify(reportData),
      outputPdfPath,
    ])

    if (fs.existsSync(outputPdfPath)) {
      res.json({
        success: true,
        data: {
          reportUrl: `/reports/pdf/${filename}`,
          filename,
          filePath: outputPdfPath,
          fileSize: fs.statSync(outputPdfPath).size,
        },
        message: 'PDF报告已生成',
      })
    } else if (fs.existsSync(outputPdfPath.replace('.pdf', '.txt'))) {
      res.json({
        success: true,
        data: {
          reportUrl: `/reports/pdf/${filename.replace('.pdf', '.txt')}`,
          filename: filename.replace('.pdf', '.txt'),
          note: 'Generated as text (reportlab not available)',
        },
        message: '文本报告已生成（PDF库不可用）',
      })
    } else {
      res.json({
        success: true,
        data: {
          reportUrl: `/reports/pdf/${filename}`,
          filename,
          reportData,
        },
        message: 'PDF生成脚本已执行',
      })
    }
  } catch (err) {
    res.status(500).json({
      success: false,
      error: 'PDF生成失败',
      details: (err as Error).message,
    })
  }
})

app.post('/api/plans/:planId/push-to-tts', async (req: Request, res: Response): Promise<void> => {
  const plan = plans.find((p) => p.id === req.params.planId)
  if (!plan) {
    res.status(404).json({ success: false, error: '计划未找到' })
    return
  }

  const planApprovals = approvals.filter((a) => a.planId === plan.id)
  const allApproved = [1, 2, 3].every(
    (level) => planApprovals.some((a) => a.level === level && a.status === 'approved')
  )

  if (!allApproved) {
    res.status(400).json({
      success: false,
      error: '计划未完成三级审批，无法推送',
    })
    return
  }

  const patient = patients.find((p) => p.id === plan.patientId)

  const ttsPayload = {
    planId: plan.id,
    planName: plan.name,
    patientId: plan.patientId,
    patientName: patient?.name,
    technique: plan.technique,
    totalDose: plan.totalDose,
    fractions: plan.fractions,
    beams: plan.beams,
    targetCoverage: plan.targetCoverage,
    oarMaxDose: plan.oarMaxDose,
    approvedAt: new Date().toISOString(),
    source: 'RadOptima',
  }

  const ttsEndpoint = process.env.TTS_ENDPOINT || 'https://tts.example.com/api/plans'
  const ttsApiKey = process.env.TTS_API_KEY || 'demo-key'

  let pushStatus = 'pending'
  let httpResponse: any = null

  try {
    const response = await fetch(ttsEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${ttsApiKey}`,
        'X-Source': 'RadOptima',
      },
      body: JSON.stringify(ttsPayload),
      signal: AbortSignal.timeout(10000),
    })

    httpResponse = {
      status: response.status,
      statusText: response.statusText,
    }

    if (response.ok) {
      pushStatus = 'success'
      try {
        const responseBody = await response.json()
        httpResponse.body = responseBody
      } catch {
        httpResponse.body = null
      }
    } else {
      pushStatus = 'http_error'
      console.log(`[TTS Push] HTTP ${response.status}: ${response.statusText}`)
    }
  } catch (err: any) {
    if (err.name === 'AbortError' || err.name === 'TimeoutError') {
      pushStatus = 'timeout'
      httpResponse = { error: 'Request timed out after 10s' }
    } else if (err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED') {
      pushStatus = 'connection_failed'
      httpResponse = { error: err.message, code: err.code }
    } else {
      pushStatus = 'network_error'
      httpResponse = { error: err.message }
    }
    console.log(`[TTS Push] Network error: ${err.message}`)
  }

  const pushRecord = {
    id: generateId(),
    planId: plan.id,
    status: pushStatus,
    pushedAt: new Date().toISOString(),
    ttsReference: `TTS-${plan.id}-${Date.now()}`,
    endpoint: ttsEndpoint,
    payload: ttsPayload,
    httpResponse,
  }

  if (pushStatus === 'success') {
    res.json({
      success: true,
      data: pushRecord,
      message: '计划已成功推送至治疗记录系统',
    })
  } else {
    res.json({
      success: true,
      data: pushRecord,
      message: `推送尝试完成，状态: ${pushStatus}。目标端点: ${ttsEndpoint}`,
      warning: 'TTS端点不可达，推送已记录但未成功投递',
    })
  }
})

app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  res.status(500).json({
    success: false,
    error: 'Server internal error',
    details: error.message,
  })
})

app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

export default app
