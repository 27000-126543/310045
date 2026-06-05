import { useState } from "react"
import { Upload, ScanLine, Layers, ChevronLeft, ChevronRight, Check, Loader2, Activity } from "lucide-react"

const seriesList = [
  { id: 1, modality: "CT" as const, name: "CT序列", count: 186, date: "2024-12-15" },
  { id: 2, modality: "MRI" as const, name: "MRI T1增强", count: 120, date: "2024-12-15" },
  { id: 3, modality: "PET" as const, name: "PET-CT融合", count: 186, date: "2024-12-14" },
]

const modalityStyle: Record<string, string> = {
  CT: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  MRI: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  PET: "bg-amber-500/20 text-amber-400 border-amber-500/30",
}

const segItems = [
  { label: "PTV", color: "bg-med-red" },
  { label: "脊髓", color: "bg-blue-500" },
  { label: "心脏", color: "bg-med-green" },
  { label: "肺-左", color: "bg-cyan-400" },
  { label: "肺-右", color: "bg-cyan-400" },
  { label: "食管", color: "bg-yellow-400" },
]

const workflowSteps = ["上传", "配准", "分割", "赋值", "建模"]
const viewModes = ["横断面", "矢状面", "冠状面"]

export default function Imaging() {
  const [activeSeries, setActiveSeries] = useState(1)
  const [sliceIndex, setSliceIndex] = useState(93)
  const [viewMode, setViewMode] = useState("横断面")
  const [segChecked, setSegChecked] = useState<Record<string, boolean>>({
    PTV: true, 脊髓: true, 心脏: false, "肺-左": true, "肺-右": true, 食管: false,
  })
  const [currentStep, setCurrentStep] = useState(2)
  const [regProgress] = useState(100)

  const toggleSeg = (key: string) => setSegChecked((p) => ({ ...p, [key]: !p[key] }))

  return (
    <div className="flex flex-col h-full gap-3 fade-in">
      <div className="flex items-center justify-between px-4 py-2.5 bg-med-card rounded-lg border border-med-border">
        <div className="flex items-center gap-3">
          <Activity className="w-4 h-4 text-med-cyan" />
          <span className="font-display font-semibold text-sm text-med-text">张伟 - 肺鳞癌 - 胸部</span>
          <span className="text-[10px] text-med-text2 bg-med-bg px-2 py-0.5 rounded">ID: 310045</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-med-green status-pulse" />
          <span className="text-xs text-med-green">处理中</span>
        </div>
      </div>

      <div className="flex flex-1 gap-3 min-h-0">
        <div className="w-64 flex flex-col gap-3 shrink-0">
          <div className="border-2 border-dashed border-med-border rounded-lg p-6 flex flex-col items-center justify-center gap-2 hover:border-med-cyan/40 transition-colors cursor-pointer">
            <Upload className="w-8 h-8 text-med-text2" />
            <span className="text-xs text-med-text2">拖拽上传DICOM序列</span>
          </div>

          <div className="flex-1 bg-med-card rounded-lg border border-med-border overflow-y-auto">
            <div className="px-3 py-2 border-b border-med-border">
              <span className="text-xs font-semibold text-med-text flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-med-cyan" />影像序列
              </span>
            </div>
            {seriesList.map((s) => (
              <button
                key={s.id}
                onClick={() => setActiveSeries(s.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 border-b border-med-border/50 transition-colors ${
                  activeSeries === s.id ? "bg-med-cyan/5" : "hover:bg-med-card-hover"
                }`}
              >
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${modalityStyle[s.modality]}`}>
                  {s.modality}
                </span>
                <div className="flex-1 text-left">
                  <p className="text-xs text-med-text">{s.name}</p>
                  <p className="text-[10px] text-med-text2">{s.count}张 · {s.date}</p>
                </div>
                {activeSeries === s.id && <Check className="w-3.5 h-3.5 text-med-cyan" />}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-3 min-w-0">
          <div className="flex-1 relative bg-med-bg rounded-lg border border-med-border overflow-hidden">
            <div
              className="absolute inset-0"
              style={{
                background: `
                  radial-gradient(ellipse 60% 50% at 50% 45%, rgba(180,180,180,0.15) 0%, transparent 70%),
                  radial-gradient(ellipse 40% 35% at 45% 40%, rgba(220,220,220,0.1) 0%, transparent 60%),
                  radial-gradient(ellipse 25% 20% at 55% 50%, rgba(160,160,160,0.08) 0%, transparent 50%),
                  linear-gradient(135deg, #0A1929 0%, #0F2B46 50%, #0A1929 100%)
                `,
              }}
            />
            <div className="absolute inset-0" style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.06'/%3E%3C/svg%3E")`,
            }} />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="absolute w-full h-px bg-cyan-400/30" />
              <div className="absolute h-full w-px bg-cyan-400/30" />
              <div className="w-1.5 h-1.5 rounded-full border border-cyan-400/60 bg-transparent" />
            </div>
            <div className="absolute top-3 left-3 text-[10px] text-med-text2 bg-med-bg/70 px-2 py-0.5 rounded">
              {viewMode} · 层 {sliceIndex}/186
            </div>
            <div className="absolute top-3 right-3 text-[10px] text-med-text2 bg-med-bg/70 px-2 py-0.5 rounded">
              W:400 L:40
            </div>
            <ScanLine className="absolute bottom-3 right-3 w-4 h-4 text-med-cyan/30" />
          </div>

          <div className="flex items-center gap-3">
            <div className="flex gap-1">
              {viewModes.map((m) => (
                <button
                  key={m}
                  onClick={() => setViewMode(m)}
                  className={`px-3 py-1 text-xs rounded transition-colors ${
                    viewMode === m
                      ? "bg-med-cyan/20 text-med-cyan border border-med-cyan/30"
                      : "bg-med-card text-med-text2 border border-med-border hover:text-med-text"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <ChevronLeft className="w-4 h-4 text-med-text2 cursor-pointer hover:text-med-cyan" onClick={() => setSliceIndex(Math.max(1, sliceIndex - 1))} />
            <input
              type="range"
              min={1}
              max={186}
              value={sliceIndex}
              onChange={(e) => setSliceIndex(Number(e.target.value))}
              className="flex-1 h-1 accent-med-cyan cursor-pointer"
            />
            <ChevronRight className="w-4 h-4 text-med-text2 cursor-pointer hover:text-med-cyan" onClick={() => setSliceIndex(Math.min(186, sliceIndex + 1))} />
            <span className="text-[10px] text-med-text2 w-16 text-right">{sliceIndex}/186</span>
          </div>
        </div>

        <div className="w-72 flex flex-col gap-3 shrink-0 overflow-y-auto">
          <div className="bg-med-card rounded-lg border border-med-border p-3">
            <h3 className="font-display font-semibold text-xs text-med-text mb-3 flex items-center gap-1.5">
              <ScanLine className="w-3.5 h-3.5 text-med-cyan" />多模态配准
            </h3>
            <div className="flex gap-2 mb-3">
              <button className="flex-1 text-[10px] px-2 py-1.5 rounded bg-med-cyan/10 text-med-cyan border border-med-cyan/20">
                刚性配准
              </button>
              <button className="flex-1 text-[10px] px-2 py-1.5 rounded bg-med-bg text-med-text2 border border-med-border hover:text-med-text transition-colors">
                形变配准
              </button>
            </div>
            <button className="w-full btn-primary text-xs py-1.5 mb-3">执行配准</button>
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-med-text2">配准进度</span>
                <span className="text-med-green flex items-center gap-1">
                  <Check className="w-3 h-3" />{regProgress}%
                </span>
              </div>
              <div className="h-1.5 bg-med-bg rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-med-cyan to-med-green rounded-full transition-all" style={{ width: `${regProgress}%` }} />
              </div>
            </div>
          </div>

          <div className="bg-med-card rounded-lg border border-med-border p-3">
            <h3 className="font-display font-semibold text-xs text-med-text mb-3 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-med-amber" />组织分割
            </h3>
            <div className="space-y-1.5">
              {segItems.map((item) => (
                <label key={item.label} className="flex items-center gap-2 cursor-pointer group">
                  <span className={`w-3 h-3 rounded-sm ${item.color} ${segChecked[item.label] ? "opacity-100" : "opacity-25"} transition-opacity`} />
                  <span className="text-xs text-med-text2 group-hover:text-med-text transition-colors flex-1">{item.label}</span>
                  <span className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                    segChecked[item.label]
                      ? "bg-med-cyan/20 border-med-cyan/40 text-med-cyan"
                      : "border-med-border text-transparent"
                  }`}>
                    <Check className="w-2.5 h-2.5" />
                  </span>
                  <input type="checkbox" className="hidden" checked={segChecked[item.label]} onChange={() => toggleSeg(item.label)} />
                </label>
              ))}
            </div>
          </div>

          <div className="bg-med-card rounded-lg border border-med-border p-3">
            <h3 className="font-display font-semibold text-xs text-med-text mb-3 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-med-green" />密度赋值
            </h3>
            <div className="bg-med-bg rounded p-2 mb-3">
              <svg viewBox="0 0 200 60" className="w-full h-12">
                <line x1="20" y1="50" x2="180" y2="50" stroke="#1E3A5F" strokeWidth="0.5" />
                <line x1="20" y1="10" x2="20" y2="50" stroke="#1E3A5F" strokeWidth="0.5" />
                <text x="10" y="32" fill="#8B9CB6" fontSize="5">ρ</text>
                <text x="95" y="58" fill="#8B9CB6" fontSize="5">HU</text>
                <path d="M20,48 Q60,46 80,38 Q100,25 120,18 Q140,12 180,10" fill="none" stroke="#00E5FF" strokeWidth="1.5" />
                <path d="M20,48 Q60,46 80,38 Q100,25 120,18 Q140,12 180,10 L180,50 L20,50 Z" fill="url(#densGrad)" opacity="0.15" />
                <defs>
                  <linearGradient id="densGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00E5FF" />
                    <stop offset="100%" stopColor="#0A1929" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <button className="w-full btn-secondary text-xs py-1.5">自动赋值</button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 px-3 py-2 bg-med-card rounded-lg border border-med-border">
        {workflowSteps.map((step, i) => (
          <div key={step} className="flex items-center">
            <button
              onClick={() => setCurrentStep(i)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs transition-colors ${
                i < currentStep
                  ? "bg-med-cyan/10 text-med-cyan"
                  : i === currentStep
                  ? "bg-med-cyan/20 text-med-cyan border border-med-cyan/30"
                  : "text-med-text2"
              }`}
            >
              {i < currentStep ? (
                <Check className="w-3 h-3" />
              ) : i === currentStep ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <span className="w-3 h-3 rounded-full border border-med-border flex items-center justify-center text-[8px]">{i + 1}</span>
              )}
              {step}
            </button>
            {i < workflowSteps.length - 1 && (
              <ChevronRight className="w-3 h-3 text-med-border mx-1" />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
