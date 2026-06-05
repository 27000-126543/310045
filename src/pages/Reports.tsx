import { useState } from "react"
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from "recharts"
import { FileBarChart, Download, GitCompare, Eye, Printer } from "lucide-react"

const tabs = ["DVH图", "等剂量线", "射野方向图", "计划对比", "PDF报告"] as const
type TabKey = typeof tabs[number]

const dvhData = Array.from({ length: 21 }, (_, i) => {
  const d = i * 4
  return {
    dose: d,
    PTV7000: Math.max(0, Math.min(100, 100 / (1 + Math.exp((d - 70) / 2)))),
    PTV6000: Math.max(0, Math.min(100, 100 / (1 + Math.exp((d - 60) / 3)))),
    spinalCord: Math.max(0, Math.min(100, 20 * Math.exp(-((d - 10) ** 2) / 800))),
    heart: Math.max(0, Math.min(100, 35 / (1 + Math.exp((d - 40) / 5)))),
    leftLung: Math.max(0, Math.min(100, 50 / (1 + Math.exp((d - 25) / 6)))),
    rightLung: Math.max(0, Math.min(100, 45 / (1 + Math.exp((d - 28) / 6)))),
  }
})

const dvhLines: { key: string; color: string; name: string }[] = [
  { key: "PTV7000", color: "#FF5252", name: "PTV 7000" },
  { key: "PTV6000", color: "#FFB300", name: "PTV 6000" },
  { key: "spinalCord", color: "#448AFF", name: "脊髓" },
  { key: "heart", color: "#69F0AE", name: "心脏" },
  { key: "leftLung", color: "#00E5FF", name: "左肺" },
  { key: "rightLung", color: "#26A69A", name: "右肺" },
]

const doseLevels = [
  { pct: "105%", color: "#FF5252" },
  { pct: "100%", color: "#FFB300" },
  { pct: "95%", color: "#FFEB3B" },
  { pct: "80%", color: "#69F0AE" },
  { pct: "50%", color: "#00E5FF" },
]

const isoPaths = [
  "M180,120 Q220,80 280,100 Q320,130 300,180 Q270,210 220,200 Q170,180 180,120Z",
  "M160,100 Q210,60 300,80 Q350,120 330,200 Q290,240 200,230 Q140,200 160,100Z",
  "M140,90 Q200,40 320,60 Q380,110 360,210 Q310,260 180,250 Q100,220 140,90Z",
  "M120,80 Q190,20 350,40 Q410,100 400,230 Q340,290 160,270 Q70,230 120,80Z",
  "M100,70 Q180,0 380,20 Q450,90 440,250 Q370,320 140,300 Q40,250 100,70Z",
]

const comparisons = [
  { label: "适形指数 (CI)", a: 0.87, b: 0.92, better: "b" },
  { label: "均匀性指数 (HI)", a: 0.08, b: 0.05, better: "b" },
  { label: "靶区覆盖率", a: "92.3%", b: "96.8%", better: "b" },
  { label: "OAR最大剂量", a: "48.6 Gy", b: "45.2 Gy", better: "b" },
]

const reportSections = ["患者信息", "射野参数", "DVH图", "等剂量线", "BEV", "指标汇总"]

function DVHTab() {
  return (
    <div className="bg-med-card rounded-xl p-5 glow-card">
      <h3 className="text-med-text font-display text-lg mb-4">剂量-体积直方图</h3>
      <ResponsiveContainer width="100%" height={400}>
        <LineChart data={dvhData} margin={{ top: 5, right: 30, bottom: 5, left: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1E3A5F" />
          <XAxis dataKey="dose" tick={{ fill: "#8B9CB6", fontSize: 12 }} label={{ value: "剂量 (Gy)", position: "insideBottomRight", offset: -5, fill: "#8B9CB6" }} domain={[0, 80]} />
          <YAxis tick={{ fill: "#8B9CB6", fontSize: 12 }} label={{ value: "体积 (%)", angle: -90, position: "insideLeft", fill: "#8B9CB6" }} domain={[0, 100]} />
          <Tooltip contentStyle={{ background: "#132F4C", border: "1px solid #1E3A5F", borderRadius: 8, color: "#E0E6ED" }} />
          <Legend wrapperStyle={{ color: "#8B9CB6", paddingTop: 12 }} />
          {dvhLines.map(l => (
            <Line key={l.key} type="monotone" dataKey={l.key} name={l.name} stroke={l.color} strokeWidth={2} dot={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

function IsodoseTab() {
  const [view, setView] = useState<"横断面" | "矢状面" | "冠状面">("横断面")
  return (
    <div className="bg-med-card rounded-xl p-5 glow-card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-med-text font-display text-lg">等剂量线分布</h3>
        <div className="flex gap-2">
          {(["横断面", "矢状面", "冠状面"] as const).map(v => (
            <button key={v} onClick={() => setView(v)}
              className={`px-3 py-1 rounded text-sm transition-colors ${view === v ? "bg-med-cyan/20 text-med-cyan border border-med-cyan/40" : "text-med-text2 hover:text-med-text border border-med-border"}`}>
              {v}
            </button>
          ))}
        </div>
      </div>
      <div className="bg-med-bg rounded-lg p-4 flex justify-center">
        <svg viewBox="0 0 500 350" className="w-full max-w-2xl">
          <rect x="0" y="0" width="500" height="350" fill="#0A1929" rx="4" />
          <rect x="40" y="20" width="420" height="300" fill="none" stroke="#1E3A5F" strokeWidth="1" rx="2" />
          <text x="250" y="12" textAnchor="middle" fill="#8B9CB6" fontSize="11">{view}</text>
          {isoPaths.map((p, i) => (
            <path key={i} d={p} fill="none" stroke={doseLevels[i].color} strokeWidth={2} opacity={0.85} />
          ))}
          <text x="250" y="340" textAnchor="middle" fill="#8B9CB6" fontSize="10">Dose Distribution</text>
        </svg>
      </div>
      <div className="flex gap-4 justify-center mt-4">
        {doseLevels.map(l => (
          <div key={l.pct} className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 rounded" style={{ backgroundColor: l.color }} />
            <span className="text-xs text-med-text2">{l.pct}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function BEVTab() {
  return (
    <div className="bg-med-card rounded-xl p-5 glow-card">
      <h3 className="text-med-text font-display text-lg mb-4">射野方向图 (BEV)</h3>
      <div className="bg-med-bg rounded-lg p-4 flex justify-center">
        <svg viewBox="0 0 400 400" className="w-full max-w-md">
          <rect width="400" height="400" fill="#0A1929" />
          <circle cx="200" cy="200" r="170" fill="none" stroke="#1E3A5F" strokeWidth="2" />
          <circle cx="200" cy="200" r="170" fill="#0F2B46" opacity={0.3} />
          <circle cx="200" cy="200" r="130" fill="none" stroke="#1E3A5F" strokeWidth="1" strokeDasharray="4 4" />
          <text x="200" y="18" textAnchor="middle" fill="#8B9CB6" fontSize="11">BEV - Field 1</text>
          <text x="200" y="395" textAnchor="middle" fill="#8B9CB6" fontSize="10">Field Size: 10×12 cm</text>
          <path d="M120,100 Q160,90 200,95 Q240,90 280,100 L280,140 L120,140 Z" fill="none" stroke="#FF5252" strokeWidth="2" strokeDasharray="6 3" />
          <ellipse cx="200" cy="180" rx="60" ry="40" fill="none" stroke="#448AFF" strokeWidth="1.5" />
          <rect x="80" y="80" width="20" height="240" fill="#1E3A5F" opacity={0.7} rx="1" />
          <rect x="300" y="80" width="20" height="240" fill="#1E3A5F" opacity={0.7} rx="1" />
          <rect x="100" y="60" width="100" height="12" fill="#1E3A5F" opacity={0.6} rx="1" transform="rotate(0, 200, 200)" />
          <rect x="100" y="75" width="80" height="12" fill="#1E3A5F" opacity={0.6} rx="1" />
          <rect x="220" y="60" width="100" height="12" fill="#1E3A5F" opacity={0.6} rx="1" />
          <rect x="240" y="75" width="80" height="12" fill="#1E3A5F" opacity={0.6} rx="1" />
          <rect x="100" y="328" width="100" height="12" fill="#1E3A5F" opacity={0.6} rx="1" />
          <rect x="220" y="328" width="100" height="12" fill="#1E3A5F" opacity={0.6} rx="1" />
          <rect x="100" y="315" width="80" height="12" fill="#1E3A5F" opacity={0.6} rx="1" />
          <rect x="240" y="315" width="80" height="12" fill="#1E3A5F" opacity={0.6} rx="1" />
          <line x1="200" y1="30" x2="200" y2="370" stroke="#1E3A5F" strokeWidth="0.5" strokeDasharray="2 4" />
          <line x1="30" y1="200" x2="370" y2="200" stroke="#1E3A5F" strokeWidth="0.5" strokeDasharray="2 4" />
        </svg>
      </div>
      <div className="flex gap-6 justify-center mt-4">
        <div className="flex items-center gap-1.5">
          <span className="w-5 h-0 border-t-2 border-dashed border-med-red" />
          <span className="text-xs text-med-text2">靶区轮廓</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-4 h-3 border border-[#448AFF] rounded-sm" />
          <span className="text-xs text-med-text2">OAR轮廓</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-4 h-2.5 bg-[#1E3A5F] opacity-70 rounded-sm" />
          <span className="text-xs text-med-text2">MLC叶片</span>
        </div>
      </div>
    </div>
  )
}

function CompareTab() {
  const [planA, setPlanA] = useState("Plan A - VMAT")
  const [planB, setPlanB] = useState("Plan B - IMRT")
  return (
    <div className="bg-med-card rounded-xl p-5 glow-card">
      <h3 className="text-med-text font-display text-lg mb-4 flex items-center gap-2">
        <GitCompare size={18} className="text-med-cyan" /> 计划对比
      </h3>
      <div className="grid grid-cols-2 gap-4 mb-4">
        <select value={planA} onChange={e => setPlanA(e.target.value)} className="input-dark w-full">
          <option>Plan A - VMAT</option>
          <option>Plan A - IMRT</option>
          <option>Plan A - 3DCRT</option>
        </select>
        <select value={planB} onChange={e => setPlanB(e.target.value)} className="input-dark w-full">
          <option>Plan B - IMRT</option>
          <option>Plan B - VMAT</option>
          <option>Plan B - 3DCRT</option>
        </select>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-med-text2 border-b border-med-border">
            <th className="pb-2 text-left">指标</th>
            <th className="pb-2 text-right">{planA}</th>
            <th className="pb-2 text-right">{planB}</th>
          </tr>
        </thead>
        <tbody>
          {comparisons.map((c, i) => (
            <tr key={i} className="border-b border-med-border/50">
              <td className="py-3 text-med-text">{c.label}</td>
              <td className={`py-3 text-right font-mono ${c.better === "a" ? "text-med-green font-semibold" : "text-med-text2"}`}>{c.a}</td>
              <td className={`py-3 text-right font-mono ${c.better === "b" ? "text-med-green font-semibold" : "text-med-text2"}`}>{c.b}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function PDFReportTab() {
  return (
    <div className="bg-med-card rounded-xl p-5 glow-card">
      <h3 className="text-med-text font-display text-lg mb-4 flex items-center gap-2">
        <FileBarChart size={18} className="text-med-cyan" /> PDF报告生成
      </h3>
      <div className="bg-med-bg rounded-lg p-6 mb-4">
        <div className="border border-med-border rounded-lg p-5 max-w-lg mx-auto">
          <div className="text-center mb-4">
            <Printer size={32} className="text-med-cyan mx-auto mb-2" />
            <h4 className="text-med-text font-display text-base">放射治疗计划报告</h4>
            <p className="text-med-text2 text-xs mt-1">Radiotherapy Plan Report</p>
          </div>
          <div className="space-y-2">
            {reportSections.map((s, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-med-text2">
                <span className="w-5 h-5 rounded bg-med-cyan/10 text-med-cyan text-xs flex items-center justify-center">{i + 1}</span>
                {s}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex gap-3 justify-end">
        <button className="btn-secondary flex items-center gap-2"><Download size={16} /> 下载报告</button>
        <button className="btn-primary flex items-center gap-2"><FileBarChart size={16} /> 生成PDF报告</button>
      </div>
    </div>
  )
}

const tabIcons: Record<TabKey, React.ReactNode> = {
  "DVH图": <Eye size={14} />,
  "等剂量线": <Eye size={14} />,
  "射野方向图": <Eye size={14} />,
  "计划对比": <GitCompare size={14} />,
  "PDF报告": <FileBarChart size={14} />,
}

export default function Reports() {
  const [active, setActive] = useState<TabKey>("DVH图")
  return (
    <div className="space-y-4 fade-in">
      <div className="flex gap-1 bg-med-card rounded-xl p-1.5 glow-card">
        {tabs.map(t => (
          <button key={t} onClick={() => setActive(t)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              active === t
                ? "bg-med-cyan/15 text-med-cyan shadow-sm"
                : "text-med-text2 hover:text-med-text hover:bg-med-card-hover"
            }`}>
            {tabIcons[t]} {t}
          </button>
        ))}
      </div>
      {active === "DVH图" && <DVHTab />}
      {active === "等剂量线" && <IsodoseTab />}
      {active === "射野方向图" && <BEVTab />}
      {active === "计划对比" && <CompareTab />}
      {active === "PDF报告" && <PDFReportTab />}
    </div>
  )
}
