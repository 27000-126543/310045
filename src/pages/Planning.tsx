import { useState, useEffect } from "react"
import { useParams } from "react-router-dom"
import { PLAN_STATUS_MAP, PARTICLE_TYPE_MAP } from "@/types"
import type { PlanStatus, ParticleType, Beam, OptimizationLog } from "@/types"
import { calculateDose, optimizePlan, runDoseCalculation, runOptimization } from "@/api/engine"
import { Play, RefreshCw, Plus, Trash2, AlertTriangle, CheckCircle, ChevronDown, ChevronUp, Zap, Loader2, Lock } from "lucide-react"

const STEPS: PlanStatus[] = ["pending", "segmenting", "modeled", "calculating", "optimizing", "reviewing", "approved", "frozen"]
const DOSE_SCALE = [
  { pct: "105%", color: "#FF5252" },
  { pct: "100%", color: "#FFB300" },
  { pct: "95%", color: "#FFEB3B" },
  { pct: "80%", color: "#69F0AE" },
  { pct: "50%", color: "#00E5FF" },
  { pct: "30%", color: "#448AFF" },
]

const initBeams: Beam[] = [
  { id: "b1", energy: 6, angle: 0, weight: 1.0, particleType: "photon" },
  { id: "b2", energy: 6, angle: 90, weight: 0.85, particleType: "photon" },
  { id: "b3", energy: 6, angle: 180, weight: 0.92, particleType: "photon" },
  { id: "b4", energy: 6, angle: 270, weight: 0.78, particleType: "photon" },
]

const logResultStyle: Record<string, string> = {
  success: "text-med-green",
  improved: "text-med-green",
  no_change: "text-med-amber",
  worsened: "text-med-red",
  failure: "text-med-red",
}
const logResultLabel: Record<string, string> = {
  success: "改善",
  improved: "改善",
  no_change: "无变化",
  worsened: "恶化",
  failure: "失败",
}

export default function Planning() {
  const { planId } = useParams<{ planId: string }>()
  const [status, setStatus] = useState<PlanStatus>("modeled")
  const [beams, setBeams] = useState<Beam[]>(initBeams)
  const [calculating, setCalculating] = useState(false)
  const [optimizing, setOptimizing] = useState(false)
  const [optCount, setOptCount] = useState(0)
  const [logs, setLogs] = useState<OptimizationLog[]>([])
  const [logsOpen, setLogsOpen] = useState(true)
  const [algoMode, setAlgoMode] = useState<"photon" | "electron" | "proton">("photon")
  const [targetCoverage, setTargetCoverage] = useState(0)
  const [oarMaxDose, setOarMaxDose] = useState(0)
  const [ci, setCi] = useState(0)
  const [hi, setHi] = useState(0)
  const [patientName, setPatientName] = useState("演示患者")
  const [consecutiveFailures, setConsecutiveFailures] = useState(0)

  useEffect(() => {
    if (planId) {
      fetch(`/api/plans/${planId}`)
        .then(r => r.json())
        .then(res => {
          if (res.success) {
            const p = res.data
            if (p.status) setStatus(p.status)
            if (p.targetCoverage) setTargetCoverage(p.targetCoverage)
            if (p.oarMaxDose) setOarMaxDose(p.oarMaxDose)
            if (p.conformityIndex) setCi(p.conformityIndex)
            if (p.homogeneityIndex) setHi(p.homogeneityIndex)
            if (p.optimizationCount) setOptCount(p.optimizationCount)
            if (p.consecutiveFailures) setConsecutiveFailures(p.consecutiveFailures)
            if (p.patient?.name) setPatientName(p.patient.name)
          }
        })
    }
  }, [planId])

  const fetchLogs = () => {
    if (planId) {
      fetch(`/api/plans/${planId}/optimization-logs`)
        .then(r => r.json())
        .then(res => {
          if (res.success) {
            setLogs(res.data.map((l: any) => ({
              id: l.id,
              planId: l.planId,
              timestamp: new Date(l.timestamp).toLocaleString("zh-CN"),
              previousWeights: [],
              newWeights: [],
              reason: l.message,
              result: l.status,
            })))
          }
        })
    }
  }

  const stepIdx = STEPS.indexOf(status)

  const updateBeam = (id: string, field: keyof Beam, value: number | string) => {
    setBeams(prev => prev.map(b => b.id === id ? { ...b, [field]: value } : b))
  }
  const addBeam = () => {
    const id = `b${Date.now()}`
    setBeams(prev => [...prev, { id, energy: 6, angle: 0, weight: 1.0, particleType: "photon" }])
  }
  const removeBeam = (id: string) => setBeams(prev => prev.filter(b => b.id !== id))

  const handleCalculate = async () => {
    setCalculating(true)
    setStatus("calculating")
    try {
      if (planId) {
        const calcRes = await calculateDose(planId)
        if (calcRes.success) {
          const doseRes = await runDoseCalculation("demo", 20000)
          if (doseRes.success && doseRes.data) {
            if (doseRes.data.metrics) {
              setTargetCoverage(doseRes.data.metrics.coverage || 0)
              setCi(doseRes.data.metrics.conformity_index || 0.8)
              setHi(doseRes.data.metrics.homogeneity_index || 0.1)
            }
            if (doseRes.data.max_dose) {
              setOarMaxDose(doseRes.data.max_dose * 0.6)
            }
          }
          if (calcRes.data) {
            setStatus(calcRes.data.status || "optimizing")
          }
        }
      }
    } finally {
      setCalculating(false)
    }
  }

  const handleOptimize = async () => {
    if (needsOptimization && !isFrozen) {
      setOptimizing(true)
      try {
        if (planId) {
          const optRes = await optimizePlan(planId)
          if (optRes.success) {
            if (optRes.data) {
              setTargetCoverage(optRes.data.targetCoverage || 0)
              setOarMaxDose(optRes.data.oarMaxDose || 0)
              setOptCount(optRes.data.optimizationCount || 0)
              setConsecutiveFailures(optRes.data.consecutiveFailures || 0)
              setStatus(optRes.data.status)
            }
            await runOptimization("demo", "gradient")
            fetchLogs()
          }
        }
      } finally {
        setOptimizing(false)
      }
    }
  }

  const needsOptimization = targetCoverage > 0 && (targetCoverage < 95 || oarMaxDose > 45)
  const isFrozen = consecutiveFailures >= 3 || status === "frozen"

  return (
    <div className="fade-in space-y-4">
      <div className="bg-med-card rounded-xl p-4 glow-card">
        <div className="flex items-center justify-between">
          {STEPS.slice(0, 6).map((s, i) => (
            <div key={s} className="flex items-center flex-1 last:flex-none">
              <div className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2
                  ${i < stepIdx ? "bg-med-cyan border-med-cyan text-med-bg" :
                  i === stepIdx ? "border-med-cyan text-med-cyan status-pulse" :
                  "border-med-border text-med-text2"}`}>
                  {i < stepIdx ? <CheckCircle size={16} /> : i + 1}
                </div>
                <span className={`text-xs mt-1.5 ${PLAN_STATUS_MAP[s].color}`}>{PLAN_STATUS_MAP[s].label}</span>
              </div>
              {i < 5 && (
                <div className={`flex-1 h-0.5 mx-2 ${i < stepIdx ? "bg-med-cyan" : "bg-med-border"}`} />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-4">
        <div className="w-[40%] space-y-4">
          <div className="bg-med-card rounded-xl p-5 glow-card">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-lg font-display text-med-text">{planId || "演示计划"}</h2>
                <p className="text-sm text-med-text2">患者: {patientName}</p>
              </div>
              <span className={`text-xs px-3 py-1 rounded-full bg-med-bg ${PLAN_STATUS_MAP[status].color}`}>
                {PLAN_STATUS_MAP[status].label}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-med-bg rounded-lg p-3">
                <p className="text-xs text-med-text2 mb-1">靶区覆盖率</p>
                <p className={`text-xl font-display font-bold glow-text ${targetCoverage > 0 && targetCoverage < 95 ? "!text-med-amber" : ""}`}>
                  {targetCoverage > 0 ? `${targetCoverage.toFixed(1)}%` : "--"}
                </p>
                {targetCoverage > 0 && targetCoverage < 95 && <p className="text-xs text-med-amber mt-1 flex items-center gap-1"><AlertTriangle size={12} />低于95%</p>}
              </div>
              <div className="bg-med-bg rounded-lg p-3">
                <p className="text-xs text-med-text2 mb-1">OAR最大剂量</p>
                <p className={`text-xl font-display font-bold ${oarMaxDose > 45 ? "!text-med-red" : "glow-text"}`}>
                  {oarMaxDose > 0 ? `${oarMaxDose.toFixed(1)} Gy` : "--"}
                </p>
                {oarMaxDose > 45 && <p className="text-xs text-med-red mt-1 flex items-center gap-1"><AlertTriangle size={12} />超出约束</p>}
              </div>
              <div className="bg-med-bg rounded-lg p-3">
                <p className="text-xs text-med-text2 mb-1">适形指数CI</p>
                <p className="text-xl font-display font-bold glow-text">{ci > 0 ? ci.toFixed(2) : "--"}</p>
              </div>
              <div className="bg-med-bg rounded-lg p-3">
                <p className="text-xs text-med-text2 mb-1">均匀性指数HI</p>
                <p className="text-xl font-display font-bold glow-text">{hi > 0 ? hi.toFixed(2) : "--"}</p>
              </div>
            </div>
          </div>

          <div className="bg-med-card rounded-xl p-5 glow-card">
            <h3 className="text-med-text font-display mb-3">射野配置</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-med-text2 text-left border-b border-med-border">
                  <th className="pb-2">#</th><th className="pb-2">粒子类型</th><th className="pb-2">能量(MV)</th>
                  <th className="pb-2">角度(°)</th><th className="pb-2">权重</th><th className="pb-2 w-8" />
                </tr>
              </thead>
              <tbody>
                {beams.map((b, i) => (
                  <tr key={b.id} className="border-b border-med-border/50">
                    <td className="py-2 text-med-text2">{i + 1}</td>
                    <td className="py-2">
                      <select value={b.particleType} onChange={e => updateBeam(b.id, "particleType", e.target.value)}
                        className="bg-med-bg text-med-text text-xs rounded px-1 py-1 border border-med-border focus:outline-none focus:border-med-cyan">
                        {(Object.keys(PARTICLE_TYPE_MAP) as ParticleType[]).map(k => (
                          <option key={k} value={k}>{PARTICLE_TYPE_MAP[k]}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2">
                      <input type="number" value={b.energy} onChange={e => updateBeam(b.id, "energy", +e.target.value)}
                        className="bg-med-bg text-med-text text-xs rounded px-1 py-1 w-14 border border-med-border focus:outline-none focus:border-med-cyan" />
                    </td>
                    <td className="py-2">
                      <input type="number" value={b.angle} onChange={e => updateBeam(b.id, "angle", +e.target.value)}
                        className="bg-med-bg text-med-text text-xs rounded px-1 py-1 w-14 border border-med-border focus:outline-none focus:border-med-cyan" />
                    </td>
                    <td className="py-2">
                      <input type="number" step="0.01" value={b.weight} onChange={e => updateBeam(b.id, "weight", +e.target.value)}
                        className="bg-med-bg text-med-text text-xs rounded px-1 py-1 w-14 border border-med-border focus:outline-none focus:border-med-cyan" />
                    </td>
                    <td className="py-2">
                      <button onClick={() => removeBeam(b.id)} className="text-med-red hover:text-red-400 transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button onClick={addBeam} className="mt-3 text-med-cyan text-sm flex items-center gap-1 hover:underline">
              <Plus size={14} /> 添加射野
            </button>
          </div>

          <div className="flex gap-3">
            <button onClick={handleCalculate} disabled={calculating || isFrozen}
              className="flex-1 btn-primary flex items-center justify-center gap-2 disabled:opacity-50">
              {calculating ? <><Loader2 size={16} className="animate-spin" /> 计算中...</> : <><Play size={16} /> 启动剂量计算</>}
            </button>
            {isFrozen ? (
              <button disabled className="flex-1 btn-danger flex items-center justify-center gap-2 opacity-60 cursor-not-allowed">
                <Lock size={16} /> 方案已冻结
              </button>
            ) : (
              <button onClick={handleOptimize} disabled={optimizing || !needsOptimization || calculating}
                className="flex-1 btn-secondary flex items-center justify-center gap-2 disabled:opacity-50">
                {optimizing ? <><Loader2 size={16} className="animate-spin" /> 优化中...</> : <><RefreshCw size={16} /> 射野权重优化</>}
              </button>
            )}
          </div>

          <div className="bg-med-card rounded-xl glow-card">
            <button onClick={() => setLogsOpen(o => !o)}
              className="w-full p-4 flex items-center justify-between text-med-text font-display">
              <span className="flex items-center gap-2"><Zap size={16} className="text-med-amber" /> 优化日志 ({optCount})</span>
              {logsOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            {logsOpen && (
              <div className="px-4 pb-4 space-y-2 max-h-48 overflow-y-auto">
                {logs.length === 0 ? (
                  <p className="text-med-text2 text-sm text-center py-4">暂无优化记录</p>
                ) : (
                  logs.map(l => (
                    <div key={l.id} className="bg-med-bg rounded-lg p-3 text-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-med-text2">{l.timestamp}</span>
                        <span className={logResultStyle[l.result] || "text-med-text2"}>{logResultLabel[l.result] || l.result}</span>
                      </div>
                      <p className="text-med-text">{l.reason}</p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        <div className="w-[60%] space-y-4">
          <div className="bg-med-card rounded-xl p-5 glow-card">
            <h3 className="text-med-text font-display mb-4">剂量分布</h3>
            <div className="relative rounded-lg overflow-hidden" style={{ height: 340 }}>
              <div className="absolute inset-0" style={{
                background: targetCoverage > 0 
                  ? "radial-gradient(ellipse at 45% 45%, rgba(0,229,255,0.25) 0%, rgba(0,229,255,0.05) 35%, transparent 60%), radial-gradient(ellipse at 50% 50%, rgba(255,82,82,0.15) 0%, transparent 25%), radial-gradient(ellipse at 55% 48%, rgba(255,179,0,0.12) 0%, transparent 30%), #0A1929"
                  : "linear-gradient(135deg, #0A1929 0%, #0F2744 100%)",
              }} />
              {targetCoverage > 0 && (
                <svg className="absolute inset-0 w-full h-full" viewBox="0 0 400 340">
                  <ellipse cx="180" cy="170" rx="40" ry="35" fill="none" stroke="#FF5252" strokeWidth="1.5" strokeDasharray="4 2" />
                  <ellipse cx="180" cy="170" rx="60" ry="52" fill="none" stroke="#FFB300" strokeWidth="1.5" strokeDasharray="4 2" />
                  <ellipse cx="180" cy="170" rx="80" ry="68" fill="none" stroke="#FFEB3B" strokeWidth="1" strokeDasharray="4 2" />
                  <ellipse cx="180" cy="170" rx="100" ry="85" fill="none" stroke="#69F0AE" strokeWidth="1" strokeDasharray="4 2" />
                  <ellipse cx="180" cy="170" rx="130" ry="110" fill="none" stroke="#00E5FF" strokeWidth="1" strokeDasharray="4 2" />
                  <ellipse cx="180" cy="170" rx="155" ry="130" fill="none" stroke="#448AFF" strokeWidth="1" strokeDasharray="4 2" />
                </svg>
              )}
              <div className="absolute right-3 top-3 flex flex-col gap-1">
                {DOSE_SCALE.map(d => (
                  <div key={d.pct} className="flex items-center gap-1.5 text-xs">
                    <span className="w-3 h-3 rounded-sm" style={{ background: d.color }} />
                    <span className="text-med-text2">{d.pct}</span>
                  </div>
                ))}
              </div>
              {targetCoverage === 0 && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <p className="text-med-text2 text-sm">点击「启动剂量计算」开始模拟</p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-med-card rounded-xl p-5 glow-card">
            <h3 className="text-med-text font-display mb-3">DVH曲线</h3>
            <svg viewBox="0 0 400 140" className="w-full" style={{ height: 140 }}>
              <line x1="40" y1="120" x2="380" y2="120" stroke="#1E3A5F" strokeWidth="1" />
              <line x1="40" y1="10" x2="40" y2="120" stroke="#1E3A5F" strokeWidth="1" />
              <text x="15" y="70" fill="#8B9CB6" fontSize="9" transform="rotate(-90,15,70)">体积(%)</text>
              <text x="210" y="138" fill="#8B9CB6" fontSize="9" textAnchor="middle">剂量(Gy)</text>
              {targetCoverage > 0 && (
                <>
                  <polyline fill="none" stroke="#FF5252" strokeWidth="2"
                    points="40,10 60,10 90,12 120,20 150,45 180,75 210,100 250,115 300,119 380,120" />
                  <polyline fill="none" stroke="#00E5FF" strokeWidth="2"
                    points="40,10 50,10 70,11 100,14 130,22 160,50 190,85 230,112 280,119 380,120" />
                  <polyline fill="none" stroke="#69F0AE" strokeWidth="2"
                    points="40,10 55,10 80,10 110,10 140,11 170,15 200,30 240,70 290,110 340,118 380,120" />
                  <text x="382" y="18" fill="#FF5252" fontSize="8">PTV</text>
                  <text x="382" y="28" fill="#00E5FF" fontSize="8">脊髓</text>
                  <text x="382" y="38" fill="#69F0AE" fontSize="8">肺</text>
                </>
              )}
              {targetCoverage === 0 && (
                <text x="210" y="75" fill="#8B9CB6" fontSize="11" textAnchor="middle">剂量计算后显示DVH曲线</text>
              )}
            </svg>
          </div>

          <div className="bg-med-card rounded-xl p-4 glow-card">
            <div className="flex gap-2">
              {(["photon", "electron", "proton"] as const).map(m => (
                <button key={m} onClick={() => setAlgoMode(m)}
                  className={`flex-1 py-2 rounded-lg text-sm font-display transition-colors
                    ${algoMode === m ? "bg-med-cyan text-med-bg" : "bg-med-bg text-med-text2 hover:text-med-text"}`}>
                  {PARTICLE_TYPE_MAP[m]}算法
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
