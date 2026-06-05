import { Router, type Request, type Response } from 'express'
import { patients, patientImages, generateId } from '../db.js'

const router = Router()

router.get('/', (req: Request, res: Response): void => {
  const { search, diagnosis, treatmentSite, status, page = '1', limit = '20' } = req.query

  let result = [...patients]

  if (search && typeof search === 'string') {
    const keyword = search.toLowerCase()
    result = result.filter(
      (p) =>
        p.name.includes(keyword) ||
        p.id.toLowerCase().includes(keyword) ||
        p.diagnosis.includes(keyword),
    )
  }

  if (diagnosis && typeof diagnosis === 'string') {
    result = result.filter((p) => p.diagnosis === diagnosis)
  }

  if (treatmentSite && typeof treatmentSite === 'string') {
    result = result.filter((p) => p.treatmentSite === treatmentSite)
  }

  if (status && typeof status === 'string') {
    result = result.filter((p) => p.status === status)
  }

  const pageNum = parseInt(page as string, 10)
  const limitNum = parseInt(limit as string, 10)
  const total = result.length
  const start = (pageNum - 1) * limitNum
  const end = start + limitNum
  const data = result.slice(start, end)

  res.json({ success: true, data, pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) } })
})

router.get('/:id', (req: Request, res: Response): void => {
  const patient = patients.find((p) => p.id === req.params.id)
  if (!patient) {
    res.status(404).json({ success: false, error: '患者未找到' })
    return
  }
  res.json({ success: true, data: patient })
})

router.post('/', (req: Request, res: Response): void => {
  const { name, age, gender, diagnosis, treatmentSite, stage } = req.body
  if (!name || !age || !gender || !diagnosis || !treatmentSite) {
    res.status(400).json({ success: false, error: '缺少必填字段' })
    return
  }

  const now = new Date().toISOString()
  const patient = {
    id: generateId(),
    name,
    age,
    gender,
    diagnosis,
    treatmentSite,
    stage: stage || '',
    status: 'active',
    createdAt: now,
    updatedAt: now,
  }
  patients.push(patient)
  res.status(201).json({ success: true, data: patient })
})

router.get('/:id/images', (req: Request, res: Response): void => {
  const patient = patients.find((p) => p.id === req.params.id)
  if (!patient) {
    res.status(404).json({ success: false, error: '患者未找到' })
    return
  }
  const images = patientImages.filter((img) => img.patientId === req.params.id)
  res.json({ success: true, data: images })
})

router.post('/:id/images', (req: Request, res: Response): void => {
  const patient = patients.find((p) => p.id === req.params.id)
  if (!patient) {
    res.status(404).json({ success: false, error: '患者未找到' })
    return
  }

  const { seriesDescription, modality, sliceCount, studyDate } = req.body
  if (!seriesDescription || !modality) {
    res.status(400).json({ success: false, error: '缺少必填字段' })
    return
  }

  const image = {
    id: generateId(),
    patientId: req.params.id,
    seriesDescription,
    modality,
    sliceCount: sliceCount || 0,
    studyDate: studyDate || new Date().toISOString().split('T')[0],
    uploadedAt: new Date().toISOString(),
  }
  patientImages.push(image)
  res.status(201).json({ success: true, data: image })
})

export default router
