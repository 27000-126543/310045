import { create } from "zustand"
import type { Patient, TreatmentPlan, Approval, DailyStat, Recommendation, DVHData, QualityScore, OptimizationLog } from "@/types"

interface AppState {
  patients: Patient[]
  plans: TreatmentPlan[]
  approvals: Approval[]
  dailyStats: DailyStat[]
  recommendations: Recommendation[]
  alerts: { id: string; type: string; message: string; timestamp: string; read: boolean }[]
  currentPlanId: string | null
  setCurrentPlanId: (id: string | null) => void
  setPatients: (patients: Patient[]) => void
  setPlans: (plans: TreatmentPlan[]) => void
  setApprovals: (approvals: Approval[]) => void
  setDailyStats: (stats: DailyStat[]) => void
  setRecommendations: (recs: Recommendation[]) => void
  addAlert: (alert: { id: string; type: string; message: string; timestamp: string }) => void
  markAlertRead: (id: string) => void
  updatePlan: (id: string, updates: Partial<TreatmentPlan>) => void
  addOptimizationLog: (planId: string, log: OptimizationLog) => void
}

export const useStore = create<AppState>((set) => ({
  patients: [],
  plans: [],
  approvals: [],
  dailyStats: [],
  recommendations: [],
  alerts: [
    { id: "a1", type: "warning", message: "计划 P-2024-006 连续3次优化未达标，已冻结", timestamp: "2024-12-18 14:30:00", read: false },
    { id: "a2", type: "alert", message: "患者王建国连续两次计划质量评分低于阈值", timestamp: "2024-12-18 11:20:00", read: false },
    { id: "a3", type: "info", message: "计划 P-2024-003 等待放疗医师确认审批", timestamp: "2024-12-17 16:45:00", read: true },
  ],
  currentPlanId: null,
  setCurrentPlanId: (id) => set({ currentPlanId: id }),
  setPatients: (patients) => set({ patients }),
  setPlans: (plans) => set({ plans }),
  setApprovals: (approvals) => set({ approvals }),
  setDailyStats: (stats) => set({ dailyStats: stats }),
  setRecommendations: (recs) => set({ recommendations: recs }),
  addAlert: (alert) => set((s) => ({ alerts: [{ ...alert, read: false }, ...s.alerts] })),
  markAlertRead: (id) => set((s) => ({ alerts: s.alerts.map((a) => (a.id === id ? { ...a, read: true } : a)) })),
  updatePlan: (id, updates) => set((s) => ({ plans: s.plans.map((p) => (p.id === id ? { ...p, ...updates } : p)) })),
  addOptimizationLog: () => {},
}))
