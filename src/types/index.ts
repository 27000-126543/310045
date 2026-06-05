export type PlanStatus = "pending" | "segmenting" | "modeled" | "calculating" | "optimizing" | "reviewing" | "approved" | "frozen"
export type ParticleType = "photon" | "electron" | "proton"
export type ApprovalLevel = "physicist" | "physician" | "ethics"
export type ApprovalStatus = "pending" | "approved" | "rejected"
export type ImageModality = "CT" | "MRI" | "PET"

export interface Patient {
  id: string
  name: string
  age: number
  gender: "male" | "female"
  diagnosis: string
  treatmentSite: string
  createdAt: string
}

export interface PatientImage {
  id: string
  patientId: string
  modality: ImageModality
  filePath: string
  uploadedAt: string
}

export interface Beam {
  id: string
  energy: number
  angle: number
  weight: number
  particleType: ParticleType
}

export interface TreatmentPlan {
  id: string
  patientId: string
  name: string
  status: PlanStatus
  beams: Beam[]
  targetCoverage: number
  oarMaxDose: number
  optimizationCount: number
  isFrozen: boolean
  qualityScore: number
  conformityIndex: number
  homogeneityIndex: number
  createdAt: string
  updatedAt: string
}

export interface Approval {
  id: string
  planId: string
  level: ApprovalLevel
  status: ApprovalStatus
  reviewer: string
  comment: string
  timestamp: string
}

export interface OptimizationLog {
  id: string
  planId: string
  timestamp: string
  previousWeights: number[]
  newWeights: number[]
  reason: string
  result: "improved" | "no_change" | "worsened"
}

export interface DailyStat {
  date: string
  completionRate: number
  optimizationCount: number
  doseDeviationMean: number
  doseDeviationStd: number
}

export interface Recommendation {
  id: string
  treatmentSite: string
  beamCount: number
  recommendedAngles: number[]
  confidence: number
  basedOnCases: number
  oarConstraints: string[]
}

export interface DVHData {
  structureName: string
  data: { dose: number; volume: number }[]
}

export interface QualityScore {
  score: number
  details: {
    coverage: { score: number; max: number; value: number }
    oarProtection: { score: number; max: number; value: number }
    conformity: { score: number; max: number; value: number }
    homogeneity: { score: number; max: number; value: number }
  }
  issues: string[]
  suggestions: string[]
}

export const PLAN_STATUS_MAP: Record<PlanStatus, { label: string; color: string }> = {
  pending: { label: "待解析", color: "text-slate-400" },
  segmenting: { label: "图像分割", color: "text-blue-400" },
  modeled: { label: "建模完成", color: "text-cyan-400" },
  calculating: { label: "剂量计算", color: "text-amber-400" },
  optimizing: { label: "优化迭代", color: "text-orange-400" },
  reviewing: { label: "审核状态", color: "text-emerald-400" },
  approved: { label: "已批准", color: "text-green-400" },
  frozen: { label: "已冻结", color: "text-red-400" },
}

export const APPROVAL_LEVEL_MAP: Record<ApprovalLevel, string> = {
  physicist: "物理师验证",
  physician: "放疗医师确认",
  ethics: "伦理委员会备案",
}

export const PARTICLE_TYPE_MAP: Record<ParticleType, string> = {
  photon: "光子",
  electron: "电子",
  proton: "质子",
}
