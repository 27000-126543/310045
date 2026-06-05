import { useState } from "react"
import { ShieldCheck, CheckCircle, XCircle, Clock, ArrowRight, Send, Filter, AlertTriangle } from "lucide-react"
import { APPROVAL_LEVEL_MAP } from "@/types"
import type { ApprovalLevel, ApprovalStatus, Approval } from "@/types"

const levelOptions: { value: ApprovalLevel | "all"; label: string }[] = [
  { value: "all", label: "全部" },
  { value: "physicist", label: "物理师验证" },
  { value: "physician", label: "放疗医师确认" },
  { value: "ethics", label: "伦理委员会备案" },
]

const statusOptions: { value: ApprovalStatus | "all"; label: string }[] = [
  { value: "all", label: "全部" },
  { value: "pending", label: "待审批" },
  { value: "approved", label: "已通过" },
  { value: "rejected", label: "已驳回" },
]

const levelColor: Record<ApprovalLevel, string> = {
  physicist: "bg-blue-500/15 text-blue-400",
  physician: "bg-emerald-500/15 text-emerald-400",
  ethics: "bg-amber-500/15 text-amber-400",
}

const statusConfig: Record<ApprovalStatus, { label: string; className: string; icon: React.ReactNode }> = {
  pending: { label: "待审批", className: "bg-med-amber/15 text-med-amber status-pulse", icon: <Clock className="w-3.5 h-3.5" /> },
  approved: { label: "已通过", className: "bg-med-green/15 text-med-green", icon: <CheckCircle className="w-3.5 h-3.5" /> },
  rejected: { label: "已驳回", className: "bg-med-red/15 text-med-red", icon: <XCircle className="w-3.5 h-3.5" /> },
}

const mockApprovals: (Approval & { planName: string; patientName: string })[] = [
  { id: "a1", planId: "P-2024-001", level: "physicist", status: "approved", reviewer: "陈物理师", comment: "", timestamp: "2024-06-01 09:30", planName: "Plan P-2024-001", patientName: "张伟" },
  { id: "a2", planId: "P-2024-001", level: "physician", status: "pending", reviewer: "", comment: "", timestamp: "2024-06-01 10:00", planName: "Plan P-2024-001", patientName: "张伟" },
  { id: "a3", planId: "P-2024-002", level: "physicist", status: "pending", reviewer: "", comment: "", timestamp: "2024-06-02 14:15", planName: "Plan P-2024-002", patientName: "李秀英" },
  { id: "a4", planId: "P-2024-003", level: "ethics", status: "approved", reviewer: "伦理委员会", comment: "", timestamp: "2024-06-03 11:00", planName: "Plan P-2024-003", patientName: "王建国" },
  { id: "a5", planId: "P-2024-004", level: "physicist", status: "rejected", reviewer: "", comment: "剂量偏差超2%需修正", timestamp: "2024-06-03 16:45", planName: "Plan P-2024-004", patientName: "刘芳" },
]

const completedPlans = [
  { planId: "P-2024-003", planName: "Plan P-2024-003", patientName: "王建国" },
]

const flowSteps: ApprovalLevel[] = ["physicist", "physician", "ethics"]

function FlowVisualization({ planId, approvals }: { planId: string; approvals: typeof mockApprovals }) {
  const planApprovals = approvals.filter(a => a.planId === planId)
  const stepStatus: Record<ApprovalLevel, ApprovalStatus> = {
    physicist: planApprovals.find(a => a.level === "physicist")?.status ?? "pending",
    physician: planApprovals.find(a => a.level === "physician")?.status ?? "pending",
    ethics: planApprovals.find(a => a.level === "ethics")?.status ?? "pending",
  }

  return (
    <div className="flex items-center justify-center gap-0 py-4">
      {flowSteps.map((step, i) => {
        const st = stepStatus[step]
        const isCurrent = st === "pending" && (i === 0 || stepStatus[flowSteps[i - 1]] === "approved")
        const isDone = st === "approved"
        return (
          <div key={step} className="flex items-center">
            {i > 0 && (
              <div className={`w-12 h-0.5 ${isDone || isCurrent ? "bg-med-cyan" : "bg-med-border"}`} />
            )}
            <div className="flex flex-col items-center gap-1.5">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 ${
                isDone ? "bg-med-green/20 border-med-green text-med-green" :
                isCurrent ? "bg-med-cyan/20 border-med-cyan text-med-cyan status-pulse" :
                "bg-med-card border-med-border text-med-text2"
              }`}>
                {isDone ? <CheckCircle className="w-4 h-4" /> : i + 1}
              </div>
              <span className={`text-xs ${isDone ? "text-med-green" : isCurrent ? "text-med-cyan" : "text-med-text2"}`}>
                {APPROVAL_LEVEL_MAP[step]}
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default function ApprovalPage() {
  const [filterLevel, setFilterLevel] = useState<ApprovalLevel | "all">("all")
  const [filterStatus, setFilterStatus] = useState<ApprovalStatus | "all">("all")
  const [approvals, setApprovals] = useState(mockApprovals)
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null)

  const pendingCount = approvals.filter(a => a.status === "pending").length

  const filtered = approvals.filter(a => {
    const matchLevel = filterLevel === "all" || a.level === filterLevel
    const matchStatus = filterStatus === "all" || a.status === filterStatus
    return matchLevel && matchStatus
  })

  const handleAction = (id: string, action: "approved" | "rejected") => {
    setApprovals(prev => prev.map(a => a.id === id ? { ...a, status: action } : a))
  }

  return (
    <div className="fade-in space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-med-text flex items-center gap-2">
            <ShieldCheck className="w-7 h-7 text-med-cyan" /> 审批管理
          </h2>
          <p className="text-sm text-med-text2 mt-1">
            待审批 <span className="text-med-amber font-semibold">{pendingCount}</span> 项
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <Filter className="w-4 h-4 text-med-text2" />
        <select className="input-dark text-sm min-w-[140px]" value={filterLevel} onChange={e => setFilterLevel(e.target.value as ApprovalLevel | "all")}>
          {levelOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <select className="input-dark text-sm min-w-[120px]" value={filterStatus} onChange={e => setFilterStatus(e.target.value as ApprovalStatus | "all")}>
          {statusOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-3">
          {filtered.map(a => (
            <div key={a.id} className="bg-med-card rounded-xl p-4 glow-card cursor-pointer" onClick={() => setSelectedPlanId(a.planId)}>
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h4 className="text-med-text font-display text-lg font-semibold">{a.planName}</h4>
                  <p className="text-sm text-med-text2">{a.patientName}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${levelColor[a.level]}`}>
                    {APPROVAL_LEVEL_MAP[a.level]}
                  </span>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium flex items-center gap-1 ${statusConfig[a.status].className}`}>
                    {statusConfig[a.status].icon} {statusConfig[a.status].label}
                  </span>
                </div>
              </div>
              {a.reviewer && <p className="text-xs text-med-text2 mb-1">审核人：{a.reviewer}</p>}
              {a.comment && (
                <div className="flex items-start gap-1.5 mt-2 mb-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-med-amber shrink-0 mt-0.5" />
                  <p className="text-xs text-med-amber">{a.comment}</p>
                </div>
              )}
              <div className="flex items-center justify-between mt-3">
                <span className="text-xs text-med-text2 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {a.timestamp}
                </span>
                {a.status === "pending" && (
                  <div className="flex gap-2" onClick={e => e.stopPropagation()}>
                    <button className="btn-primary text-xs !px-3 !py-1 flex items-center gap-1" onClick={() => handleAction(a.id, "approved")}>
                      <CheckCircle className="w-3.5 h-3.5" /> 通过
                    </button>
                    <button className="btn-danger text-xs !px-3 !py-1 flex items-center gap-1" onClick={() => handleAction(a.id, "rejected")}>
                      <XCircle className="w-3.5 h-3.5" /> 驳回
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="text-center py-12 text-med-text2 bg-med-card rounded-xl glow-card">暂无匹配的审批记录</div>
          )}
        </div>

        <div className="space-y-4">
          <div className="bg-med-card rounded-xl p-5 glow-card">
            <h3 className="text-med-text font-display text-lg mb-3">审批流程</h3>
            {selectedPlanId ? (
              <>
                <p className="text-sm text-med-cyan font-medium mb-2">{selectedPlanId}</p>
                <FlowVisualization planId={selectedPlanId} approvals={approvals} />
              </>
            ) : (
              <p className="text-sm text-med-text2 py-6 text-center">点击左侧卡片查看审批流程</p>
            )}
          </div>

          <div className="bg-med-card rounded-xl p-5 glow-card">
            <div className="flex items-center gap-2 mb-4">
              <Send className="w-5 h-5 text-med-green" />
              <h3 className="text-med-text font-display text-lg">推送至治疗记录系统</h3>
            </div>
            {completedPlans.map(p => (
              <div key={p.planId} className="flex items-center justify-between bg-med-bg rounded-lg p-3 mb-2 last:mb-0">
                <div>
                  <p className="text-sm text-med-text font-medium">{p.planName}</p>
                  <p className="text-xs text-med-text2">{p.patientName}</p>
                </div>
                <button className="btn-primary text-xs !px-3 !py-1.5 flex items-center gap-1">
                  推送 <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            {completedPlans.length === 0 && (
              <p className="text-sm text-med-text2 text-center py-4">暂无已完成全部审批的计划</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
