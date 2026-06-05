import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Search as SearchIcon, Download, FileSpreadsheet, Table, Filter, Calendar, ChevronLeft, ChevronRight } from "lucide-react"

interface SearchResult {
  id: string
  planId: string
  patientName: string
  diagnosis: string
  treatmentSite: string
  status: string
  targetCoverage: number
  conformityIndex: number
  homogeneityIndex: number
  qualityScore: number
  createdAt: string
}

const mockResults: SearchResult[] = [
  { id: "1", planId: "PL-2026-001", patientName: "张伟", diagnosis: "肺鳞癌", treatmentSite: "胸部", status: "审核通过", targetCoverage: 95.2, conformityIndex: 0.95, homogeneityIndex: 1.08, qualityScore: 88, createdAt: "2026-06-03" },
  { id: "2", planId: "PL-2026-002", patientName: "李秀英", diagnosis: "肝细胞癌", treatmentSite: "腹部", status: "审核通过", targetCoverage: 93.8, conformityIndex: 0.91, homogeneityIndex: 1.12, qualityScore: 82, createdAt: "2026-06-02" },
  { id: "3", planId: "PL-2026-003", patientName: "王建国", diagnosis: "鼻咽癌", treatmentSite: "头颈部", status: "待审核", targetCoverage: 88.5, conformityIndex: 0.84, homogeneityIndex: 1.22, qualityScore: 65, createdAt: "2026-06-01" },
  { id: "4", planId: "PL-2026-004", patientName: "刘芳", diagnosis: "乳腺癌", treatmentSite: "胸部", status: "审核通过", targetCoverage: 96.1, conformityIndex: 0.97, homogeneityIndex: 1.05, qualityScore: 91, createdAt: "2026-05-30" },
  { id: "5", planId: "PL-2026-005", patientName: "陈明", diagnosis: "前列腺癌", treatmentSite: "盆腔", status: "优化中", targetCoverage: 89.7, conformityIndex: 0.86, homogeneityIndex: 1.18, qualityScore: 74, createdAt: "2026-05-29" },
  { id: "6", planId: "PL-2026-006", patientName: "赵丽华", diagnosis: "脑胶质瘤", treatmentSite: "颅内", status: "审核通过", targetCoverage: 94.3, conformityIndex: 0.93, homogeneityIndex: 1.10, qualityScore: 86, createdAt: "2026-05-28" },
  { id: "7", planId: "PL-2026-007", patientName: "孙志强", diagnosis: "食管癌", treatmentSite: "胸部", status: "待审核", targetCoverage: 91.2, conformityIndex: 0.89, homogeneityIndex: 1.15, qualityScore: 78, createdAt: "2026-05-27" },
  { id: "8", planId: "PL-2026-008", patientName: "周婷", diagnosis: "甲状腺癌", treatmentSite: "颈部", status: "审核通过", targetCoverage: 97.0, conformityIndex: 0.98, homogeneityIndex: 1.03, qualityScore: 93, createdAt: "2026-05-26" },
  { id: "9", planId: "PL-2026-009", patientName: "吴强", diagnosis: "肺鳞癌", treatmentSite: "胸部", status: "优化中", targetCoverage: 87.4, conformityIndex: 0.81, homogeneityIndex: 1.25, qualityScore: 68, createdAt: "2026-05-25" },
  { id: "10", planId: "PL-2026-010", patientName: "郑美玲", diagnosis: "乳腺癌", treatmentSite: "胸部", status: "审核通过", targetCoverage: 95.8, conformityIndex: 0.96, homogeneityIndex: 1.06, qualityScore: 89, createdAt: "2026-05-24" },
]

const diagnosisOptions = ["全部", "肺鳞癌", "肝细胞癌", "鼻咽癌", "乳腺癌", "前列腺癌", "脑胶质瘤", "食管癌", "甲状腺癌"]
const siteOptions = ["全部", "胸部", "腹部", "头颈部", "盆腔", "颅内", "颈部"]

const statusColor: Record<string, string> = {
  "审核通过": "text-med-green",
  "待审核": "text-med-amber",
  "优化中": "text-med-cyan",
}

const scoreColor = (s: number) => s >= 85 ? "text-med-green" : s >= 70 ? "text-med-amber" : "text-med-red"

export default function Search() {
  const navigate = useNavigate()
  const [diagnosis, setDiagnosis] = useState("全部")
  const [site, setSite] = useState("全部")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [page, setPage] = useState(1)

  const filtered = mockResults.filter((r) => {
    const matchD = diagnosis === "全部" || r.diagnosis === diagnosis
    const matchS = site === "全部" || r.treatmentSite === site
    const matchStart = !startDate || r.createdAt >= startDate
    const matchEnd = !endDate || r.createdAt <= endDate
    return matchD && matchS && matchStart && matchEnd
  })

  const totalPages = 2
  const pageData = filtered.slice((page - 1) * 10, page * 10)

  const handleReset = () => {
    setDiagnosis("全部")
    setSite("全部")
    setStartDate("")
    setEndDate("")
    setPage(1)
  }

  return (
    <div className="space-y-4 fade-in">
      <div className="flex items-center gap-3">
        <SearchIcon className="w-6 h-6 text-med-cyan" />
        <div>
          <h2 className="font-display text-2xl font-bold text-med-text">搜索与导出</h2>
          <p className="text-sm text-med-text2 mt-0.5">高级搜索治疗计划与数据导出</p>
        </div>
      </div>

      <div className="glow-card rounded-xl bg-med-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-4 h-4 text-med-cyan" />
          <h3 className="text-med-text font-display text-base">高级搜索</h3>
        </div>
        <div className="flex items-end gap-4 flex-wrap">
          <div className="min-w-[140px]">
            <label className="block text-xs text-med-text2 mb-1">病种</label>
            <select className="input-dark text-sm w-full" value={diagnosis} onChange={(e) => { setDiagnosis(e.target.value); setPage(1) }}>
              {diagnosisOptions.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div className="min-w-[140px]">
            <label className="block text-xs text-med-text2 mb-1">治疗部位</label>
            <select className="input-dark text-sm w-full" value={site} onChange={(e) => { setSite(e.target.value); setPage(1) }}>
              {siteOptions.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="min-w-[150px]">
            <label className="block text-xs text-med-text2 mb-1">开始日期</label>
            <div className="relative">
              <input type="date" className="input-dark text-sm w-full" value={startDate} onChange={(e) => { setStartDate(e.target.value); setPage(1) }} />
              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-med-text2 pointer-events-none"><Calendar size={16} /></span>
            </div>
          </div>
          <div className="min-w-[150px]">
            <label className="block text-xs text-med-text2 mb-1">结束日期</label>
            <div className="relative">
              <input type="date" className="input-dark text-sm w-full" value={endDate} onChange={(e) => { setEndDate(e.target.value); setPage(1) }} />
              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-med-text2 pointer-events-none"><Calendar size={16} /></span>
            </div>
          </div>
          <div className="flex gap-2">
            <button className="btn-primary text-sm flex items-center gap-1.5">
              <SearchIcon className="w-4 h-4" /> 搜索
            </button>
            <button className="btn-secondary text-sm" onClick={handleReset}>重置</button>
          </div>
        </div>
      </div>

      <div className="glow-card rounded-lg overflow-hidden bg-med-card/50">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-med-border bg-med-bg2/60">
              <th className="text-left px-4 py-3 text-med-text2 font-medium">计划编号</th>
              <th className="text-left px-4 py-3 text-med-text2 font-medium">患者姓名</th>
              <th className="text-left px-4 py-3 text-med-text2 font-medium">诊断</th>
              <th className="text-left px-4 py-3 text-med-text2 font-medium">治疗部位</th>
              <th className="text-left px-4 py-3 text-med-text2 font-medium">状态</th>
              <th className="text-right px-4 py-3 text-med-text2 font-medium">靶区覆盖率</th>
              <th className="text-right px-4 py-3 text-med-text2 font-medium">CI</th>
              <th className="text-right px-4 py-3 text-med-text2 font-medium">HI</th>
              <th className="text-right px-4 py-3 text-med-text2 font-medium">质量评分</th>
              <th className="text-left px-4 py-3 text-med-text2 font-medium">创建日期</th>
            </tr>
          </thead>
          <tbody>
            {pageData.map((r, i) => (
              <tr
                key={r.id}
                className={`border-b border-med-border/40 transition-colors hover:bg-med-card-hover cursor-pointer ${i % 2 === 0 ? "bg-transparent" : "bg-med-card/20"}`}
                onClick={() => navigate(`/planning/${r.id}`)}
              >
                <td className="px-4 py-3 text-med-cyan font-display font-semibold">{r.planId}</td>
                <td className="px-4 py-3 text-med-text font-medium">{r.patientName}</td>
                <td className="px-4 py-3 text-med-amber">{r.diagnosis}</td>
                <td className="px-4 py-3 text-med-text">{r.treatmentSite}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs font-medium ${statusColor[r.status] || "text-med-text2"}`}>{r.status}</span>
                </td>
                <td className="px-4 py-3 text-right text-med-text">{r.targetCoverage}%</td>
                <td className="px-4 py-3 text-right text-med-text">{r.conformityIndex}</td>
                <td className="px-4 py-3 text-right text-med-text">{r.homogeneityIndex}</td>
                <td className="px-4 py-3 text-right">
                  <span className={`font-bold font-display ${scoreColor(r.qualityScore)}`}>{r.qualityScore}</span>
                </td>
                <td className="px-4 py-3 text-med-text2">{r.createdAt}</td>
              </tr>
            ))}
            {pageData.length === 0 && (
              <tr>
                <td colSpan={10} className="text-center py-12 text-med-text2">未找到匹配的计划记录</td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="flex items-center justify-between px-4 py-3 border-t border-med-border/40">
          <p className="text-xs text-med-text2">共 {filtered.length} 条结果，每页 10 条</p>
          <div className="flex items-center gap-2">
            <button
              className="btn-secondary text-xs !px-2.5 !py-1 flex items-center gap-1 disabled:opacity-40"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="w-3.5 h-3.5" /> 上一页
            </button>
            <span className="text-xs text-med-text2">{page} / {totalPages}</span>
            <button
              className="btn-secondary text-xs !px-2.5 !py-1 flex items-center gap-1 disabled:opacity-40"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              下一页 <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="glow-card rounded-xl bg-med-card p-5 flex items-start gap-4">
          <div className="w-12 h-12 rounded-lg bg-med-cyan/10 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-6 h-6 text-med-cyan" />
          </div>
          <div className="flex-1">
            <h4 className="text-med-text font-display text-base font-semibold">剂量矩阵导出</h4>
            <p className="text-xs text-med-text2 mt-1 leading-relaxed">导出治疗计划的剂量分布矩阵数据，支持 CSV 和 NPZ 格式，可用于第三方剂量验证与分析</p>
            <div className="flex items-center gap-3 mt-3">
              <button className="btn-secondary text-xs flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" /> 导出 CSV
              </button>
              <button className="btn-secondary text-xs flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" /> 导出 NPZ
              </button>
            </div>
          </div>
        </div>

        <div className="glow-card rounded-xl bg-med-card p-5 flex items-start gap-4">
          <div className="w-12 h-12 rounded-lg bg-med-amber/10 flex items-center justify-center shrink-0">
            <Table className="w-6 h-6 text-med-amber" />
          </div>
          <div className="flex-1">
            <h4 className="text-med-text font-display text-base font-semibold">计划统计表导出</h4>
            <p className="text-xs text-med-text2 mt-1 leading-relaxed">导出治疗计划统计汇总表，包含覆盖率、CI、HI 及质量评分等指标，支持 Excel 和 CSV 格式</p>
            <div className="flex items-center gap-3 mt-3">
              <button className="btn-secondary text-xs flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" /> 导出 Excel
              </button>
              <button className="btn-secondary text-xs flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" /> 导出 CSV
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
