import { v4 as uuidv4 } from 'uuid'

export interface Patient {
  id: string
  name: string
  age: number
  gender: string
  diagnosis: string
  treatmentSite: string
  stage: string
  status: string
  createdAt: string
  updatedAt: string
}

export interface Beam {
  id: string
  angle: number
  energy: string
  weight: number
  mu: number
}

export interface TreatmentPlan {
  id: string
  patientId: string
  name: string
  status: 'pending' | 'segmenting' | 'modeled' | 'calculating' | 'optimizing' | 'reviewing' | 'approved' | 'frozen'
  beams: Beam[]
  coverageScore: number
  targetCoverage: number
  oarMaxDose: number
  optimizationCount: number
  consecutiveFailures: number
  conformityIndex?: number
  homogeneityIndex?: number
  doseResult?: any
  optimizationResult?: any
  weights: { targetWeight: number; oarWeight: number }
  technique: string
  totalDose: number
  fractions: number
  createdAt: string
  updatedAt: string
}

export interface Approval {
  id: string
  planId: string
  level: number
  status: 'pending' | 'approved' | 'rejected'
  reviewer: string
  comment: string
  createdAt: string
}

export interface OptimizationLog {
  id: string
  planId: string
  iteration: number
  previousCoverage: number
  newCoverage: number
  previousOarDose: number
  newOarDose: number
  status: 'success' | 'failure'
  message: string
  timestamp: string
}

export interface DailyStats {
  date: string
  newPatients: number
  completedPlans: number
  activePlans: number
  optimizations: number
}

export interface OarConstraint {
  organ: string
  maxDose: number
  meanDose: number
}

export interface Recommendation {
  treatmentSite: string
  targetDose: number
  fractionDose: number
  fractions: number
  technique: string
  beamAngles: number[]
  oarConstraints: OarConstraint[]
}

export interface PatientImage {
  id: string
  patientId: string
  seriesDescription: string
  modality: string
  sliceCount: number
  studyDate: string
  uploadedAt: string
}

export const patients: Patient[] = [
  { id: 'P001', name: '张伟', age: 65, gender: '男', diagnosis: '肺癌', treatmentSite: '肺部', stage: 'T2N1M0', status: 'active', createdAt: '2026-05-15T08:30:00Z', updatedAt: '2026-05-15T08:30:00Z' },
  { id: 'P002', name: '李秀英', age: 58, gender: '女', diagnosis: '肝癌', treatmentSite: '肝脏', stage: 'T3N0M0', status: 'active', createdAt: '2026-05-16T10:15:00Z', updatedAt: '2026-05-16T10:15:00Z' },
  { id: 'P003', name: '王建国', age: 72, gender: '男', diagnosis: '鼻咽癌', treatmentSite: '鼻咽', stage: 'T3N2M0', status: 'active', createdAt: '2026-05-17T09:00:00Z', updatedAt: '2026-05-17T09:00:00Z' },
  { id: 'P004', name: '刘芳', age: 45, gender: '女', diagnosis: '脑胶质瘤', treatmentSite: '脑部', stage: 'II级', status: 'active', createdAt: '2026-05-18T14:20:00Z', updatedAt: '2026-05-18T14:20:00Z' },
  { id: 'P005', name: '陈志强', age: 68, gender: '男', diagnosis: '食管癌', treatmentSite: '食管', stage: 'T2N1M0', status: 'active', createdAt: '2026-05-20T11:00:00Z', updatedAt: '2026-05-20T11:00:00Z' },
  { id: 'P006', name: '赵丽华', age: 52, gender: '女', diagnosis: '乳腺癌', treatmentSite: '乳腺', stage: 'T2N0M0', status: 'active', createdAt: '2026-05-21T08:45:00Z', updatedAt: '2026-05-21T08:45:00Z' },
  { id: 'P007', name: '孙明远', age: 70, gender: '男', diagnosis: '前列腺癌', treatmentSite: '前列腺', stage: 'T2cN0M0', status: 'active', createdAt: '2026-05-22T13:30:00Z', updatedAt: '2026-05-22T13:30:00Z' },
  { id: 'P008', name: '周雪梅', age: 60, gender: '女', diagnosis: '宫颈癌', treatmentSite: '宫颈', stage: 'T2bN0M0', status: 'active', createdAt: '2026-05-23T09:15:00Z', updatedAt: '2026-05-23T09:15:00Z' },
  { id: 'P009', name: '吴国庆', age: 55, gender: '男', diagnosis: '肺癌', treatmentSite: '肺部', stage: 'T1N0M0', status: 'active', createdAt: '2026-05-24T16:00:00Z', updatedAt: '2026-05-24T16:00:00Z' },
  { id: 'P010', name: '郑美玲', age: 48, gender: '女', diagnosis: '甲状腺癌', treatmentSite: '甲状腺', stage: 'T2N0M0', status: 'active', createdAt: '2026-05-25T10:30:00Z', updatedAt: '2026-05-25T10:30:00Z' },
  { id: 'P011', name: '黄德福', age: 78, gender: '男', diagnosis: '肝癌', treatmentSite: '肝脏', stage: 'T2N0M0', status: 'completed', createdAt: '2026-05-10T07:00:00Z', updatedAt: '2026-06-01T15:00:00Z' },
  { id: 'P012', name: '林淑芬', age: 63, gender: '女', diagnosis: '鼻咽癌', treatmentSite: '鼻咽', stage: 'T2N1M0', status: 'active', createdAt: '2026-05-26T11:20:00Z', updatedAt: '2026-05-26T11:20:00Z' },
]

export const patientImages: PatientImage[] = [
  { id: 'IMG001', patientId: 'P001', seriesDescription: '胸部CT平扫+增强', modality: 'CT', sliceCount: 256, studyDate: '2026-05-15', uploadedAt: '2026-05-15T09:00:00Z' },
  { id: 'IMG002', patientId: 'P001', seriesDescription: '胸部PET-CT', modality: 'PET', sliceCount: 256, studyDate: '2026-05-14', uploadedAt: '2026-05-14T16:00:00Z' },
  { id: 'IMG003', patientId: 'P002', seriesDescription: '腹部CT平扫+增强', modality: 'CT', sliceCount: 200, studyDate: '2026-05-16', uploadedAt: '2026-05-16T11:00:00Z' },
  { id: 'IMG004', patientId: 'P003', seriesDescription: '头颈部CT平扫+增强', modality: 'CT', sliceCount: 180, studyDate: '2026-05-17', uploadedAt: '2026-05-17T10:00:00Z' },
  { id: 'IMG005', patientId: 'P003', seriesDescription: '头颈部MRI', modality: 'MRI', sliceCount: 160, studyDate: '2026-05-17', uploadedAt: '2026-05-17T10:30:00Z' },
  { id: 'IMG006', patientId: 'P004', seriesDescription: '脑部MRI增强', modality: 'MRI', sliceCount: 120, studyDate: '2026-05-18', uploadedAt: '2026-05-18T15:00:00Z' },
  { id: 'IMG007', patientId: 'P005', seriesDescription: '胸部CT平扫+增强', modality: 'CT', sliceCount: 240, studyDate: '2026-05-20', uploadedAt: '2026-05-20T12:00:00Z' },
  { id: 'IMG008', patientId: 'P006', seriesDescription: '乳腺CT定位', modality: 'CT', sliceCount: 150, studyDate: '2026-05-21', uploadedAt: '2026-05-21T09:30:00Z' },
  { id: 'IMG009', patientId: 'P007', seriesDescription: '盆腔CT平扫+增强', modality: 'CT', sliceCount: 200, studyDate: '2026-05-22', uploadedAt: '2026-05-22T14:00:00Z' },
  { id: 'IMG010', patientId: 'P008', seriesDescription: '盆腔MRI增强', modality: 'MRI', sliceCount: 180, studyDate: '2026-05-23', uploadedAt: '2026-05-23T10:00:00Z' },
]

export const plans: TreatmentPlan[] = [
  {
    id: 'PL001', patientId: 'P001', name: '肺部IMRT计划', status: 'pending',
    beams: [
      { id: 'B1', angle: 0, energy: '6MV', weight: 1.0, mu: 152 },
      { id: 'B2', angle: 45, energy: '6MV', weight: 0.92, mu: 138 },
      { id: 'B3', angle: 90, energy: '6MV', weight: 1.08, mu: 163 },
      { id: 'B4', angle: 270, energy: '6MV', weight: 0.85, mu: 128 },
      { id: 'B5', angle: 315, energy: '6MV', weight: 1.0, mu: 150 },
    ],
    coverageScore: 0, targetCoverage: 0, oarMaxDose: 0, optimizationCount: 0, consecutiveFailures: 0,
    weights: { targetWeight: 1.0, oarWeight: 0.5 }, technique: 'IMRT', totalDose: 60, fractions: 30,
    createdAt: '2026-05-15T10:00:00Z', updatedAt: '2026-05-15T10:00:00Z',
  },
  {
    id: 'PL002', patientId: 'P002', name: '肝脏SBRT计划', status: 'segmenting',
    beams: [
      { id: 'B1', angle: 0, energy: '6MV', weight: 1.2, mu: 220 },
      { id: 'B2', angle: 45, energy: '6MV', weight: 1.1, mu: 200 },
      { id: 'B3', angle: 90, energy: '10MV', weight: 1.3, mu: 240 },
      { id: 'B4', angle: 135, energy: '6MV', weight: 1.0, mu: 185 },
      { id: 'B5', angle: 180, energy: '6MV', weight: 1.15, mu: 210 },
      { id: 'B6', angle: 225, energy: '10MV', weight: 1.2, mu: 225 },
      { id: 'B7', angle: 270, energy: '6MV', weight: 0.95, mu: 175 },
      { id: 'B8', angle: 315, energy: '6MV', weight: 1.05, mu: 195 },
    ],
    coverageScore: 0, targetCoverage: 0, oarMaxDose: 0, optimizationCount: 0, consecutiveFailures: 0,
    weights: { targetWeight: 1.0, oarWeight: 0.5 }, technique: 'SBRT', totalDose: 48, fractions: 4,
    createdAt: '2026-05-16T12:00:00Z', updatedAt: '2026-05-16T14:00:00Z',
  },
  {
    id: 'PL003', patientId: 'P003', name: '鼻咽VMAT计划', status: 'modeled',
    beams: [
      { id: 'B1', angle: 181, energy: '6MV', weight: 1.0, mu: 380 },
      { id: 'B2', angle: 90, energy: '6MV', weight: 0.9, mu: 340 },
      { id: 'B3', angle: 270, energy: '6MV', weight: 0.85, mu: 320 },
      { id: 'B4', angle: 0, energy: '6MV', weight: 1.1, mu: 400 },
      { id: 'B5', angle: 45, energy: '6MV', weight: 0.95, mu: 360 },
      { id: 'B6', angle: 135, energy: '6MV', weight: 0.88, mu: 335 },
      { id: 'B7', angle: 315, energy: '6MV', weight: 0.92, mu: 350 },
    ],
    coverageScore: 0, targetCoverage: 0, oarMaxDose: 0, optimizationCount: 0, consecutiveFailures: 0,
    weights: { targetWeight: 1.0, oarWeight: 0.5 }, technique: 'VMAT', totalDose: 70, fractions: 33,
    createdAt: '2026-05-17T11:00:00Z', updatedAt: '2026-05-18T09:00:00Z',
  },
  {
    id: 'PL004', patientId: 'P004', name: '脑部SRS计划', status: 'calculating',
    beams: [
      { id: 'B1', angle: 30, energy: '6MV', weight: 1.15, mu: 280 },
      { id: 'B2', angle: 90, energy: '6MV', weight: 1.0, mu: 245 },
      { id: 'B3', angle: 150, energy: '6MV', weight: 0.9, mu: 220 },
      { id: 'B4', angle: 210, energy: '6MV', weight: 0.95, mu: 232 },
      { id: 'B5', angle: 270, energy: '6MV', weight: 1.05, mu: 258 },
      { id: 'B6', angle: 330, energy: '6MV', weight: 1.1, mu: 270 },
    ],
    coverageScore: 0, targetCoverage: 0, oarMaxDose: 0, optimizationCount: 0, consecutiveFailures: 0,
    weights: { targetWeight: 1.0, oarWeight: 0.5 }, technique: 'SRS', totalDose: 20, fractions: 1,
    createdAt: '2026-05-18T16:00:00Z', updatedAt: '2026-05-19T10:00:00Z',
  },
  {
    id: 'PL005', patientId: 'P005', name: '食管IMRT计划', status: 'optimizing',
    beams: [
      { id: 'B1', angle: 0, energy: '6MV', weight: 1.0, mu: 148 },
      { id: 'B2', angle: 60, energy: '6MV', weight: 0.88, mu: 130 },
      { id: 'B3', angle: 120, energy: '6MV', weight: 0.95, mu: 140 },
      { id: 'B4', angle: 240, energy: '6MV', weight: 0.9, mu: 135 },
      { id: 'B5', angle: 300, energy: '6MV', weight: 1.02, mu: 152 },
    ],
    coverageScore: 87, targetCoverage: 92.3, oarMaxDose: 45.2, optimizationCount: 2, consecutiveFailures: 0,
    weights: { targetWeight: 1.2, oarWeight: 0.7 }, technique: 'IMRT', totalDose: 60, fractions: 30,
    createdAt: '2026-05-20T13:00:00Z', updatedAt: '2026-06-02T08:00:00Z',
  },
  {
    id: 'PL006', patientId: 'P006', name: '乳腺IMRT计划', status: 'reviewing',
    beams: [
      { id: 'B1', angle: 315, energy: '6MV', weight: 1.2, mu: 180 },
      { id: 'B2', angle: 0, energy: '6MV', weight: 1.0, mu: 150 },
      { id: 'B3', angle: 45, energy: '6MV', weight: 0.85, mu: 128 },
      { id: 'B4', angle: 90, energy: '6MV', weight: 0.78, mu: 117 },
    ],
    coverageScore: 94, targetCoverage: 96.8, oarMaxDose: 28.5, optimizationCount: 0, consecutiveFailures: 0,
    weights: { targetWeight: 1.0, oarWeight: 0.5 }, technique: 'IMRT', totalDose: 50, fractions: 25,
    createdAt: '2026-05-21T09:30:00Z', updatedAt: '2026-06-01T14:00:00Z',
  },
  {
    id: 'PL007', patientId: 'P007', name: '前列腺VMAT计划', status: 'reviewing',
    beams: [
      { id: 'B1', angle: 181, energy: '10MV', weight: 1.1, mu: 420 },
      { id: 'B2', angle: 90, energy: '10MV', weight: 0.95, mu: 365 },
      { id: 'B3', angle: 270, energy: '10MV', weight: 0.9, mu: 348 },
      { id: 'B4', angle: 0, energy: '6MV', weight: 1.05, mu: 405 },
      { id: 'B5', angle: 135, energy: '6MV', weight: 0.88, mu: 340 },
      { id: 'B6', angle: 225, energy: '6MV', weight: 0.92, mu: 355 },
    ],
    coverageScore: 96, targetCoverage: 97.5, oarMaxDose: 35.1, optimizationCount: 1, consecutiveFailures: 0,
    weights: { targetWeight: 1.15, oarWeight: 0.65 }, technique: 'VMAT', totalDose: 76, fractions: 38,
    createdAt: '2026-05-22T14:30:00Z', updatedAt: '2026-06-03T11:00:00Z',
  },
  {
    id: 'PL008', patientId: 'P008', name: '宫颈IMRT计划', status: 'reviewing',
    beams: [
      { id: 'B1', angle: 0, energy: '6MV', weight: 1.0, mu: 155 },
      { id: 'B2', angle: 72, energy: '6MV', weight: 0.92, mu: 142 },
      { id: 'B3', angle: 144, energy: '6MV', weight: 0.88, mu: 136 },
      { id: 'B4', angle: 216, energy: '6MV', weight: 0.95, mu: 147 },
      { id: 'B5', angle: 288, energy: '6MV', weight: 1.02, mu: 158 },
    ],
    coverageScore: 92, targetCoverage: 95.1, oarMaxDose: 40.8, optimizationCount: 0, consecutiveFailures: 0,
    weights: { targetWeight: 1.0, oarWeight: 0.5 }, technique: 'IMRT', totalDose: 50, fractions: 25,
    createdAt: '2026-05-23T10:30:00Z', updatedAt: '2026-06-02T16:00:00Z',
  },
]

export const approvals: Approval[] = [
  { id: 'AP001', planId: 'PL006', level: 1, status: 'approved', reviewer: '王主任', comment: '靶区勾画合理，剂量分布可接受', createdAt: '2026-06-01T15:00:00Z' },
  { id: 'AP002', planId: 'PL006', level: 2, status: 'pending', reviewer: '', comment: '', createdAt: '2026-06-01T15:00:00Z' },
  { id: 'AP003', planId: 'PL007', level: 1, status: 'approved', reviewer: '李主任', comment: '计划质量良好，OAR剂量在安全范围内', createdAt: '2026-06-02T09:00:00Z' },
  { id: 'AP004', planId: 'PL007', level: 2, status: 'approved', reviewer: '张主任', comment: '同意，可提交终审', createdAt: '2026-06-02T16:00:00Z' },
  { id: 'AP005', planId: 'PL007', level: 3, status: 'pending', reviewer: '', comment: '', createdAt: '2026-06-02T16:00:00Z' },
  { id: 'AP006', planId: 'PL008', level: 1, status: 'pending', reviewer: '', comment: '', createdAt: '2026-06-02T17:00:00Z' },
]

export const optimizationLogs: OptimizationLog[] = [
  { id: 'OL001', planId: 'PL005', iteration: 1, previousCoverage: 88.5, newCoverage: 90.2, previousOarDose: 47.8, newOarDose: 46.5, status: 'success', message: '靶区覆盖率提升1.7%，OAR最大剂量降低1.3Gy', timestamp: '2026-05-28T10:00:00Z' },
  { id: 'OL002', planId: 'PL005', iteration: 2, previousCoverage: 90.2, newCoverage: 92.3, previousOarDose: 46.5, newOarDose: 45.2, status: 'success', message: '靶区覆盖率提升2.1%，OAR最大剂量降低1.3Gy', timestamp: '2026-06-01T09:00:00Z' },
  { id: 'OL003', planId: 'PL007', iteration: 1, previousCoverage: 96.0, newCoverage: 97.5, previousOarDose: 37.2, newOarDose: 35.1, status: 'success', message: '靶区覆盖率提升1.5%，OAR最大剂量降低2.1Gy', timestamp: '2026-05-28T14:00:00Z' },
]

export const dailyStats: DailyStats[] = [
  { date: '2026-05-22', newPatients: 2, completedPlans: 1, activePlans: 8, optimizations: 3 },
  { date: '2026-05-23', newPatients: 1, completedPlans: 0, activePlans: 9, optimizations: 2 },
  { date: '2026-05-24', newPatients: 1, completedPlans: 1, activePlans: 9, optimizations: 4 },
  { date: '2026-05-25', newPatients: 1, completedPlans: 0, activePlans: 10, optimizations: 1 },
  { date: '2026-05-26', newPatients: 1, completedPlans: 0, activePlans: 11, optimizations: 3 },
  { date: '2026-05-27', newPatients: 0, completedPlans: 1, activePlans: 10, optimizations: 2 },
  { date: '2026-05-28', newPatients: 0, completedPlans: 0, activePlans: 10, optimizations: 5 },
  { date: '2026-05-29', newPatients: 2, completedPlans: 1, activePlans: 11, optimizations: 4 },
  { date: '2026-05-30', newPatients: 1, completedPlans: 0, activePlans: 12, optimizations: 2 },
  { date: '2026-05-31', newPatients: 0, completedPlans: 2, activePlans: 10, optimizations: 3 },
  { date: '2026-06-01', newPatients: 1, completedPlans: 1, activePlans: 10, optimizations: 6 },
  { date: '2026-06-02', newPatients: 0, completedPlans: 0, activePlans: 10, optimizations: 4 },
  { date: '2026-06-03', newPatients: 1, completedPlans: 1, activePlans: 10, optimizations: 5 },
  { date: '2026-06-04', newPatients: 0, completedPlans: 0, activePlans: 10, optimizations: 3 },
]

export const recommendations: Recommendation[] = [
  {
    treatmentSite: '肺部', targetDose: 60, fractionDose: 2, fractions: 30, technique: 'IMRT',
    beamAngles: [0, 45, 90, 270, 315],
    oarConstraints: [
      { organ: '脊髓', maxDose: 45, meanDose: 20 },
      { organ: '心脏', maxDose: 55, meanDose: 26 },
      { organ: '食管', maxDose: 55, meanDose: 30 },
    ],
  },
  {
    treatmentSite: '肝脏', targetDose: 48, fractionDose: 12, fractions: 4, technique: 'SBRT',
    beamAngles: [0, 45, 90, 135, 180, 225, 270, 315],
    oarConstraints: [
      { organ: '脊髓', maxDose: 45, meanDose: 20 },
      { organ: '肾脏', maxDose: 35, meanDose: 18 },
      { organ: '胃', maxDose: 50, meanDose: 28 },
    ],
  },
  {
    treatmentSite: '鼻咽', targetDose: 70, fractionDose: 2.12, fractions: 33, technique: 'VMAT',
    beamAngles: [181, 90, 270],
    oarConstraints: [
      { organ: '脊髓', maxDose: 45, meanDose: 20 },
      { organ: '腮腺', maxDose: 55, meanDose: 26 },
      { organ: '视神经', maxDose: 55, meanDose: 30 },
    ],
  },
  {
    treatmentSite: '脑部', targetDose: 20, fractionDose: 20, fractions: 1, technique: 'SRS',
    beamAngles: [30, 90, 150, 210, 270, 330],
    oarConstraints: [
      { organ: '脑干', maxDose: 55, meanDose: 30 },
      { organ: '视神经', maxDose: 55, meanDose: 30 },
      { organ: '晶体', maxDose: 10, meanDose: 5 },
    ],
  },
  {
    treatmentSite: '食管', targetDose: 60, fractionDose: 2, fractions: 30, technique: 'IMRT',
    beamAngles: [0, 60, 120, 240, 300],
    oarConstraints: [
      { organ: '脊髓', maxDose: 45, meanDose: 20 },
      { organ: '心脏', maxDose: 55, meanDose: 26 },
      { organ: '肺', maxDose: 50, meanDose: 20 },
    ],
  },
  {
    treatmentSite: '乳腺', targetDose: 50, fractionDose: 2, fractions: 25, technique: 'IMRT',
    beamAngles: [315, 0, 45, 90],
    oarConstraints: [
      { organ: '心脏', maxDose: 50, meanDose: 26 },
      { organ: '肺', maxDose: 50, meanDose: 20 },
      { organ: '甲状腺', maxDose: 45, meanDose: 25 },
    ],
  },
  {
    treatmentSite: '前列腺', targetDose: 76, fractionDose: 2, fractions: 38, technique: 'VMAT',
    beamAngles: [181, 90, 270],
    oarConstraints: [
      { organ: '膀胱', maxDose: 70, meanDose: 45 },
      { organ: '直肠', maxDose: 70, meanDose: 40 },
      { organ: '股骨头', maxDose: 50, meanDose: 30 },
    ],
  },
  {
    treatmentSite: '宫颈', targetDose: 50, fractionDose: 2, fractions: 25, technique: 'IMRT',
    beamAngles: [0, 72, 144, 216, 288],
    oarConstraints: [
      { organ: '膀胱', maxDose: 70, meanDose: 45 },
      { organ: '直肠', maxDose: 70, meanDose: 40 },
      { organ: '小肠', maxDose: 50, meanDose: 30 },
    ],
  },
]

export function generateId(): string {
  return uuidv4()
}
