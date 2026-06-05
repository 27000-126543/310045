import { useState, useEffect } from "react"
import { PLAN_STATUS_MAP } from "@/types"
import type { PlanStatus, TreatmentPlan, DailyStat } from "@/types"
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts"
import { Activity, Target, Zap, AlertTriangle, Clock, ShieldCheck } from "lucide-react"

interface Overview {
  completionRate: number
  optimizationCount: number
  doseDeviationMean: number
  doseDeviationStd: number
  pendingCount: number
}

interface Alert {
  id: string
  level: "warning" | "critical" | "info"
  message: string
  timestamp: string
}

const mockOverview: Overview = {
  completionRate: 87.5,
  optimizationCount: 142,
  doseDeviationMean: 1.23,
  doseDeviationStd: 0.45,
  pendingCount: 8,
}

const mockDaily: DailyStat[] = Array.from({ length: 14 }, (_, i) => ({
  date: `06-${String(i + 1).padStart(2, "0")}`,
  completionRate: 70 + Math.round(Math.random() * 25),
  optimizationCount: 5 + Math.floor(Math.random() * 12),
  doseDeviationMean: +(0.8 + Math.random() * 1.5).toFixed(2),
  doseDeviationStd: +(0.2 + Math.random() * 0.6).toFixed(2),
}))

const mockPlans: TreatmentPlan[] = [
  { id: "1", patientId: "P001", name: "胸部VMAT", status: "reviewing", beams: [], targetCoverage: 95.2, oarMaxDose: 42.1, optimizationCount: 3, isFrozen: false, qualityScore: 88, conformityIndex: 0.95, homogeneityIndex: 1.08, createdAt: "2026-06-03T10:00:00Z", updatedAt: "2026-06-04T08:30:00Z" },
  { id: "2", patientId: "P002", name: "头部IMRT", status: "optimizing", beams: [], targetCoverage: 91.8, oarMaxDose: 35.7, optimizationCount: 5, isFrozen: false, qualityScore: 76, conformityIndex: 0.88, homogeneityIndex: 1.15, createdAt: "2026-06-02T14:00:00Z", updatedAt: "2026-06-04T07:15:00Z" },
  { id: "3", patientId: "P003", name: "腹部3DCRT", status: "calculating", beams: [], targetCoverage: 89.5, oarMaxDose: 50.3, optimizationCount: 2, isFrozen: false, qualityScore: 72, conformityIndex: 0.82, homogeneityIndex: 1.22, createdAt: "2026-06-01T09:00:00Z", updatedAt: "2026-06-03T16:00:00Z" },
  { id: "4", patientId: "P004", name: "盆腔VMAT", status: "modeled", beams: [], targetCoverage: 0, oarMaxDose: 0, optimizationCount: 0, isFrozen: false, qualityScore: 0, conformityIndex: 0, homogeneityIndex: 0, createdAt: "2026-06-03T16:00:00Z", updatedAt: "2026-06-04T09:00:00Z" },
  { id: "5", patientId: "P005", name: "颈椎IMRT", status: "pending", beams: [], targetCoverage: 0, oarMaxDose: 0, optimizationCount: 0, isFrozen: false, qualityScore: 0, conformityIndex: 0, homogeneityIndex: 0, createdAt: "2026-06-04T08:00:00Z", updatedAt: "2026-06-04T08:00:00Z" },
]

const mockAlerts: Alert[] = [
  { id: "a1", level: "critical", message: "计划 P002 剂量超标，OAR最大剂量超出约束 5.3%", timestamp: "10:23" },
  { id: "a2", level: "warning", message: "优化队列堆积，当前等待 8 个任务", timestamp: "09:45" },
  { id: "a3", level: "info", message: "系统已完成每日自动备份", timestamp: "08:00" },
  { id: "a4", level: "warning", message: "患者 P007 影像数据导入超时", timestamp: "07:30" },
]

function CircularProgress({ value, size = 64, stroke = 5 }: { value: number; size?: number; stroke?: number }) {
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const offset = circ - (value / 100) * circ
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1E3A5F" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#cyanGrad)" strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round" className="transition-all duration-700" />
      <defs>
        <linearGradient id="cyanGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#00E5FF" />
          <stop offset="100%" stopColor="#00B8D4" />
        </linearGradient>
      </defs>
    </svg>
  )
}

const alertDot: Record<Alert["level"], string> = {
  critical: "bg-med-red",
  warning: "bg-med-amber",
  info: "bg-med-cyan",
}

export default function Dashboard() {
  const [overview, setOverview] = useState<Overview>(mockOverview)
  const [daily, setDaily] = useState<DailyStat[]>(mockDaily)
  const [plans, setPlans] = useState<TreatmentPlan[]>(mockPlans)
  const [alerts] = useState<Alert[]>(mockAlerts)

  useEffect(() => {
    async function loadData() {
      try {
        const planRes = await fetch("/api/plans")
        const planJson = await planRes.json()
        if (planJson.success && Array.isArray(planJson.data)) {
          setPlans(planJson.data.map((p: any) => ({
            id: p.id, patientId: p.patientId, name: p.name,
            status: p.status, beams: p.beams || [],
            targetCoverage: p.targetCoverage || 0, oarMaxDose: p.oarMaxDose || 0,
            optimizationCount: p.optimizationCount || 0, isFrozen: p.status === "frozen",
            qualityScore: p.coverageScore || 0, conformityIndex: 0, homogeneityIndex: 0,
            createdAt: p.createdAt, updatedAt: p.updatedAt,
          })))
        }
      } catch {}
    }
    loadData()
  }, [])

  return (
    <div className="space-y-4 fade-in">
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-med-card rounded-xl p-5 glow-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-med-text2 text-sm mb-1">计划完成率</p>
              <p className="text-3xl font-bold glow-text font-display">{overview.completionRate}%</p>
            </div>
            <CircularProgress value={overview.completionRate} />
          </div>
          <div className="flex items-center gap-1 mt-3 text-med-text2 text-xs">
            <Target size={14} /> 本月目标 90%
          </div>
        </div>

        <div className="bg-med-card rounded-xl p-5 glow-card">
          <p className="text-med-text2 text-sm mb-1">调优次数</p>
          <p className="text-3xl font-bold glow-text font-display">{overview.optimizationCount}</p>
          <div className="flex items-center gap-1 mt-3 text-med-text2 text-xs">
            <Zap size={14} className="text-med-amber" /> 本月累计
          </div>
        </div>

        <div className="bg-med-card rounded-xl p-5 glow-card">
          <p className="text-med-text2 text-sm mb-1">平均剂量偏差</p>
          <p className="text-3xl font-bold glow-amber-text font-display">
            ±{overview.doseDeviationMean}
          </p>
          <div className="flex items-center gap-1 mt-3 text-med-text2 text-xs">
            <Activity size={14} /> σ = {overview.doseDeviationStd} Gy
          </div>
        </div>

        <div className="bg-med-card rounded-xl p-5 glow-card">
          <p className="text-med-text2 text-sm mb-1">待处理任务</p>
          <p className="text-3xl font-bold glow-text font-display">{overview.pendingCount}</p>
          <div className="flex items-center gap-1 mt-3 text-med-text2 text-xs">
            <Clock size={14} className="text-med-amber" /> 不含审核中
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-med-card rounded-xl p-5 glow-card">
          <h3 className="text-med-text font-display text-lg mb-4">每日计划完成趋势</h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={daily}>
              <defs>
                <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00E5FF" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#00E5FF" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E3A5F" />
              <XAxis dataKey="date" tick={{ fill: "#8B9CB6", fontSize: 12 }} />
              <YAxis tick={{ fill: "#8B9CB6", fontSize: 12 }} domain={[60, 100]} />
              <Tooltip contentStyle={{ background: "#132F4C", border: "1px solid #1E3A5F", borderRadius: 8, color: "#E0E6ED" }} />
              <Area type="monotone" dataKey="completionRate" stroke="#00E5FF" fill="url(#areaGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-med-card rounded-xl p-5 glow-card">
          <h3 className="text-med-text font-display text-lg mb-4">剂量偏差分布</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={daily}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E3A5F" />
              <XAxis dataKey="date" tick={{ fill: "#8B9CB6", fontSize: 12 }} />
              <YAxis tick={{ fill: "#8B9CB6", fontSize: 12 }} />
              <Tooltip contentStyle={{ background: "#132F4C", border: "1px solid #1E3A5F", borderRadius: 8, color: "#E0E6ED" }} />
              <Bar dataKey="doseDeviationMean" fill="#FFB300" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-med-card rounded-xl p-5 glow-card">
          <h3 className="text-med-text font-display text-lg mb-4">近期治疗计划</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-med-text2 text-left border-b border-med-border">
                  <th className="pb-2">计划名称</th>
                  <th className="pb-2">患者</th>
                  <th className="pb-2">状态</th>
                  <th className="pb-2 text-right">靶区覆盖</th>
                  <th className="pb-2 text-right">质量评分</th>
                </tr>
              </thead>
              <tbody>
                {plans.map(p => (
                  <tr key={p.id} className="border-b border-med-border/50 hover:bg-med-card-hover transition-colors">
                    <td className="py-2.5 text-med-text">{p.name}</td>
                    <td className="py-2.5 text-med-text2">{p.patientId}</td>
                    <td className="py-2.5">
                      <span className={`text-xs px-2 py-0.5 rounded-full bg-med-bg ${PLAN_STATUS_MAP[p.status as PlanStatus].color}`}>
                        {PLAN_STATUS_MAP[p.status as PlanStatus].label}
                      </span>
                    </td>
                    <td className="py-2.5 text-right text-med-text2">{p.targetCoverage > 0 ? `${p.targetCoverage}%` : "-"}</td>
                    <td className="py-2.5 text-right">
                      {p.qualityScore > 0 ? (
                        <span className={p.qualityScore >= 85 ? "text-med-green" : p.qualityScore >= 70 ? "text-med-amber" : "text-med-red"}>
                          {p.qualityScore}
                        </span>
                      ) : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-med-card rounded-xl p-5 glow-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-med-text font-display text-lg">系统告警</h3>
            <AlertTriangle size={16} className="text-med-amber" />
          </div>
          <div className="space-y-3">
            {alerts.map(a => (
              <div key={a.id} className="flex items-start gap-3 bg-med-bg rounded-lg p-3">
                <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 pulse-dot ${alertDot[a.level]}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-med-text leading-relaxed">{a.message}</p>
                  <p className="text-xs text-med-text2 mt-1">{a.timestamp}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
