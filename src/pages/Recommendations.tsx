import { useState } from "react"
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts"
import { Lightbulb, TrendingUp, AlertTriangle, Users, ChevronDown } from "lucide-react"

interface SiteData {
  beamCount: number
  angles: number[]
  energy: string
  confidence: number
  cases: number
  weights: number[]
}

const siteDataMap: Record<string, SiteData> = {
  胸部: { beamCount: 5, angles: [0, 45, 90, 270, 315], energy: "6MV", confidence: 87, cases: 342, weights: [0.22, 0.18, 0.20, 0.20, 0.20] },
  头颈部: { beamCount: 7, angles: [0, 30, 60, 90, 270, 300, 330], energy: "6MV", confidence: 91, cases: 518, weights: [0.16, 0.14, 0.14, 0.14, 0.14, 0.14, 0.14] },
  腹部: { beamCount: 4, angles: [0, 90, 180, 270], energy: "10MV", confidence: 82, cases: 256, weights: [0.25, 0.25, 0.25, 0.25] },
  盆腔: { beamCount: 5, angles: [0, 45, 90, 270, 315], energy: "10MV", confidence: 84, cases: 289, weights: [0.22, 0.18, 0.20, 0.20, 0.20] },
  颅内: { beamCount: 6, angles: [0, 60, 120, 240, 300, 340], energy: "6MV", confidence: 89, cases: 401, weights: [0.18, 0.17, 0.16, 0.17, 0.16, 0.16] },
  颈部: { beamCount: 5, angles: [0, 30, 90, 270, 330], energy: "6MV", confidence: 85, cases: 267, weights: [0.22, 0.18, 0.20, 0.20, 0.20] },
}

const qualityTrend = [
  { time: "05-27", score: 78 },
  { time: "05-28", score: 82 },
  { time: "05-29", score: 75 },
  { time: "05-30", score: 68 },
  { time: "05-31", score: 72 },
  { time: "06-01", score: 85 },
  { time: "06-02", score: 90 },
  { time: "06-03", score: 65 },
]

const siteOptions = ["胸部", "腹部", "头颈部", "盆腔", "颅内", "颈部"]

function ConfidenceRing({ value, size = 80, stroke = 6 }: { value: number; size?: number; stroke?: number }) {
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const offset = circ - (value / 100) * circ
  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1E3A5F" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#confGrad)" strokeWidth={stroke}
          strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round" className="transition-all duration-700" />
        <defs>
          <linearGradient id="confGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00E5FF" />
            <stop offset="100%" stopColor="#69F0AE" />
          </linearGradient>
        </defs>
      </svg>
      <span className="absolute text-lg font-bold glow-text font-display">{value}%</span>
    </div>
  )
}

export default function Recommendations() {
  const [site, setSite] = useState("胸部")
  const data = siteDataMap[site]

  return (
    <div className="space-y-4 fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Lightbulb className="w-6 h-6 text-med-cyan" />
          <div>
            <h2 className="font-display text-2xl font-bold text-med-text">智能推荐</h2>
            <p className="text-sm text-med-text2 mt-0.5">基于历史病例的射野方案推荐</p>
          </div>
        </div>
        <div className="relative">
          <select className="input-dark text-sm pr-8 appearance-none min-w-[140px]" value={site} onChange={(e) => setSite(e.target.value)}>
            {siteOptions.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-med-text2 pointer-events-none" />
        </div>
      </div>

      <div className="glow-card rounded-xl bg-med-card p-5">
        <h3 className="text-med-text font-display text-lg mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-med-cyan" /> 射野推荐方案
        </h3>
        <div className="flex gap-6">
          <div className="flex flex-col items-center">
            <svg width={160} height={160} viewBox="0 0 160 160">
              <circle cx={80} cy={80} r={70} fill="none" stroke="#1E3A5F" strokeWidth={1} />
              {[0, 90, 180, 270].map((a) => {
                const rad = (a - 90) * (Math.PI / 180)
                const x1 = 80 + 60 * Math.cos(rad)
                const y1 = 80 + 60 * Math.sin(rad)
                const x2 = 80 + 72 * Math.cos(rad)
                const y2 = 80 + 72 * Math.sin(rad)
                return <line key={a} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#1E3A5F" strokeWidth={1.5} />
              })}
              {[0, 90, 180, 270].map((a) => {
                const rad = (a - 90) * (Math.PI / 180)
                const x = 80 + 56 * Math.cos(rad)
                const y = 80 + 56 * Math.sin(rad)
                return <text key={a} x={x} y={y} fill="#8B9CB6" fontSize={10} textAnchor="middle" dominantBaseline="central">{a}°</text>
              })}
              {data.angles.map((a) => {
                const rad = (a - 90) * (Math.PI / 180)
                const x1 = 80 + 70 * Math.cos(rad)
                const y1 = 80 + 70 * Math.sin(rad)
                const x2 = 80 + 40 * Math.cos(rad)
                const y2 = 80 + 40 * Math.sin(rad)
                return (
                  <g key={a}>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#00E5FF" strokeWidth={2.5} strokeLinecap="round" />
                    <circle cx={x1} cy={y1} r={3.5} fill="#00E5FF" />
                  </g>
                )
              })}
              <circle cx={80} cy={80} r={20} fill="rgba(0,229,255,0.1)" stroke="#00E5FF" strokeWidth={1} />
              <text x={80} y={76} fill="#00E5FF" fontSize={14} textAnchor="middle" fontWeight="bold" fontFamily="Rajdhani">{data.beamCount}</text>
              <text x={80} y={90} fill="#8B9CB6" fontSize={9} textAnchor="middle">射野</text>
            </svg>
            <p className="text-xs text-med-text2 mt-2">推荐 {data.beamCount} 野方案</p>
          </div>

          <div className="flex-1">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-med-text2 text-left border-b border-med-border">
                  <th className="pb-2">#</th>
                  <th className="pb-2">推荐角度</th>
                  <th className="pb-2">建议能量</th>
                  <th className="pb-2">推荐权重</th>
                </tr>
              </thead>
              <tbody>
                {data.angles.map((a, i) => (
                  <tr key={a} className="border-b border-med-border/40 hover:bg-med-card-hover transition-colors">
                    <td className="py-2 text-med-cyan font-display font-bold">{i + 1}</td>
                    <td className="py-2 text-med-text">{a}°</td>
                    <td className="py-2 text-med-amber">{data.energy}</td>
                    <td className="py-2 text-med-text">{data.weights[i]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col items-center justify-center gap-2 min-w-[120px]">
            <ConfidenceRing value={data.confidence} />
            <p className="text-xs text-med-text2 mt-1">置信度</p>
            <div className="flex items-center gap-1 text-xs text-med-text2 mt-1">
              <Users className="w-3.5 h-3.5 text-med-cyan" />
              基于 {data.cases} 个相似病例
            </div>
          </div>
        </div>
      </div>

      <div className="glow-card rounded-xl bg-med-card p-5">
        <h3 className="text-med-text font-display text-lg mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-med-amber" /> 质量评分趋势
        </h3>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={qualityTrend}>
            <defs>
              <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00E5FF" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#00E5FF" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1E3A5F" />
            <XAxis dataKey="time" tick={{ fill: "#8B9CB6", fontSize: 12 }} />
            <YAxis tick={{ fill: "#8B9CB6", fontSize: 12 }} domain={[50, 100]} />
            <Tooltip contentStyle={{ background: "#132F4C", border: "1px solid #1E3A5F", borderRadius: 8, color: "#E0E6ED" }} />
            <ReferenceLine y={70} stroke="#FF5252" strokeDasharray="6 4" strokeWidth={1.5} />
            <Area type="monotone" dataKey="score" stroke="#00E5FF" fill="url(#scoreGrad)" strokeWidth={2}
              dot={({ cx, cy, payload }) => {
                const below = payload.score < 70
                return <circle key={payload.time} cx={cx} cy={cy} r={below ? 5 : 3} fill={below ? "#FF5252" : "#00E5FF"} stroke={below ? "#FF5252" : "#00E5FF"} />
              }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="glow-card rounded-xl bg-med-card p-5 border-l-4 border-l-med-amber">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 text-med-amber shrink-0" />
            <div>
              <p className="text-med-text font-medium">患者王建国连续两次计划质量评分低于阈值</p>
              <p className="text-xs text-med-text2 mt-1">最近评分: 68, 65 · 阈值: 70</p>
            </div>
          </div>
          <button className="btn-danger text-sm shrink-0">生成病例讨论邀请</button>
        </div>
      </div>
    </div>
  )
}
