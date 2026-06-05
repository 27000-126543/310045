import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { Search, Plus, User, Eye, ChevronRight, X } from "lucide-react"
import type { Patient } from "@/types"

const mockPatients: Patient[] = [
  { id: "p1", name: "张伟", age: 65, gender: "male", diagnosis: "肺鳞癌", treatmentSite: "胸部", createdAt: "2024-12-01" },
  { id: "p2", name: "李秀英", age: 58, gender: "female", diagnosis: "肝细胞癌", treatmentSite: "腹部", createdAt: "2024-12-03" },
  { id: "p3", name: "王建国", age: 72, gender: "male", diagnosis: "鼻咽癌", treatmentSite: "头颈部", createdAt: "2024-12-05" },
  { id: "p4", name: "刘芳", age: 45, gender: "female", diagnosis: "乳腺癌", treatmentSite: "胸部", createdAt: "2024-12-07" },
  { id: "p5", name: "陈明", age: 68, gender: "male", diagnosis: "前列腺癌", treatmentSite: "盆腔", createdAt: "2024-12-09" },
  { id: "p6", name: "赵丽华", age: 55, gender: "female", diagnosis: "脑胶质瘤", treatmentSite: "颅内", createdAt: "2024-12-10" },
  { id: "p7", name: "孙志强", age: 60, gender: "male", diagnosis: "食管癌", treatmentSite: "胸部", createdAt: "2024-12-12" },
  { id: "p8", name: "周婷", age: 42, gender: "female", diagnosis: "甲状腺癌", treatmentSite: "颈部", createdAt: "2024-12-14" },
]

const diagnosisOptions = ["全部", "肺鳞癌", "肝细胞癌", "鼻咽癌", "乳腺癌", "前列腺癌", "脑胶质瘤", "食管癌", "甲状腺癌"]
const siteOptions = ["全部", "胸部", "腹部", "头颈部", "盆腔", "颅内", "颈部"]

export default function Patients() {
  const navigate = useNavigate()
  const [patients, setPatients] = useState<Patient[]>([])
  const [search, setSearch] = useState("")
  const [filterDiagnosis, setFilterDiagnosis] = useState("全部")
  const [filterSite, setFilterSite] = useState("全部")
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ name: "", age: "", gender: "male" as "male" | "female", diagnosis: "", treatmentSite: "" })

  useEffect(() => {
    fetch("/api/patients")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((json) => {
        const data = json.success ? json.data : json
        if (Array.isArray(data)) {
          setPatients(data.map((p: any) => ({
            id: p.id, name: p.name, age: p.age,
            gender: p.gender === "男" ? "male" : "female",
            diagnosis: p.diagnosis, treatmentSite: p.treatmentSite,
            createdAt: p.createdAt,
          })))
        }
      })
      .catch(() => setPatients(mockPatients))
  }, [])

  const filtered = patients.filter((p) => {
    const matchSearch = p.name.includes(search) || p.diagnosis.includes(search) || p.treatmentSite.includes(search)
    const matchDiagnosis = filterDiagnosis === "全部" || p.diagnosis === filterDiagnosis
    const matchSite = filterSite === "全部" || p.treatmentSite === filterSite
    return matchSearch && matchDiagnosis && matchSite
  })

  const handleAdd = () => {
    if (!form.name || !form.age || !form.diagnosis || !form.treatmentSite) return
    const newPatient: Patient = {
      id: `p${Date.now()}`,
      name: form.name,
      age: Number(form.age),
      gender: form.gender,
      diagnosis: form.diagnosis,
      treatmentSite: form.treatmentSite,
      createdAt: new Date().toISOString().slice(0, 10),
    }
    setPatients((prev) => [...prev, newPatient])
    setForm({ name: "", age: "", gender: "male", diagnosis: "", treatmentSite: "" })
    setShowModal(false)
  }

  return (
    <div className="fade-in space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-med-text">患者管理</h2>
          <p className="text-sm text-med-text2 mt-1">
            共 <span className="text-med-cyan font-semibold">{patients.length}</span> 名患者
            {(filterDiagnosis !== "全部" || filterSite !== "全部" || search) && (
              <span className="text-med-amber ml-2">筛选中 · {filtered.length} 条结果</span>
            )}
          </p>
        </div>
        <button className="btn-primary flex items-center gap-2 text-sm" onClick={() => setShowModal(true)}>
          <Plus className="w-4 h-4" /> 新增患者
        </button>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-med-text2" />
          <input
            className="input-dark w-full pl-9 text-sm"
            placeholder="搜索姓名、诊断、治疗部位..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input-dark text-sm min-w-[120px]"
          value={filterDiagnosis}
          onChange={(e) => setFilterDiagnosis(e.target.value)}
        >
          {diagnosisOptions.map((d) => <option key={d} value={d}>{d === "全部" ? "诊断筛选" : d}</option>)}
        </select>
        <select
          className="input-dark text-sm min-w-[120px]"
          value={filterSite}
          onChange={(e) => setFilterSite(e.target.value)}
        >
          {siteOptions.map((s) => <option key={s} value={s}>{s === "全部" ? "部位筛选" : s}</option>)}
        </select>
      </div>

      <div className="glow-card rounded-lg overflow-hidden bg-med-card/50">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-med-border bg-med-bg2/60">
              <th className="text-left px-4 py-3 text-med-text2 font-medium">姓名</th>
              <th className="text-left px-4 py-3 text-med-text2 font-medium">年龄</th>
              <th className="text-left px-4 py-3 text-med-text2 font-medium">性别</th>
              <th className="text-left px-4 py-3 text-med-text2 font-medium">诊断</th>
              <th className="text-left px-4 py-3 text-med-text2 font-medium">治疗部位</th>
              <th className="text-left px-4 py-3 text-med-text2 font-medium">创建日期</th>
              <th className="text-left px-4 py-3 text-med-text2 font-medium">操作</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p, i) => (
              <tr
                key={p.id}
                className={`border-b border-med-border/40 transition-colors hover:bg-med-card-hover ${
                  i % 2 === 0 ? "bg-transparent" : "bg-med-card/20"
                }`}
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-med-cyan/10 flex items-center justify-center">
                      <User className="w-3.5 h-3.5 text-med-cyan" />
                    </div>
                    <span className="text-med-text font-medium">{p.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-med-text">{p.age}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${p.gender === "male" ? "bg-blue-500/15 text-blue-400" : "bg-pink-500/15 text-pink-400"}`}>
                    {p.gender === "male" ? "男" : "女"}
                  </span>
                </td>
                <td className="px-4 py-3 text-med-amber">{p.diagnosis}</td>
                <td className="px-4 py-3 text-med-text">{p.treatmentSite}</td>
                <td className="px-4 py-3 text-med-text2">{p.createdAt}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <button
                      className="btn-secondary text-xs !px-2.5 !py-1 flex items-center gap-1"
                      onClick={() => navigate(`/imaging/${p.id}`)}
                    >
                      <Eye className="w-3 h-3" /> 影像
                    </button>
                    <button
                      className="btn-secondary text-xs !px-2.5 !py-1 flex items-center gap-1"
                      onClick={() => navigate(`/planning/${p.id}`)}
                    >
                      <ChevronRight className="w-3 h-3" /> 计划
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center py-12 text-med-text2">
                  未找到匹配的患者记录
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={() => setShowModal(false)}>
          <div
            className="w-full max-w-md bg-med-card border border-med-border rounded-xl p-6 shadow-2xl fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display text-lg font-semibold text-med-text">新增患者</h3>
              <button onClick={() => setShowModal(false)} className="text-med-text2 hover:text-med-cyan transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-med-text2 mb-1">姓名</label>
                <input
                  className="input-dark w-full text-sm"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="block text-xs text-med-text2 mb-1">年龄</label>
                  <input
                    type="number"
                    className="input-dark w-full text-sm"
                    value={form.age}
                    onChange={(e) => setForm((f) => ({ ...f, age: e.target.value }))}
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs text-med-text2 mb-1">性别</label>
                  <select
                    className="input-dark w-full text-sm"
                    value={form.gender}
                    onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value as "male" | "female" }))}
                  >
                    <option value="male">男</option>
                    <option value="female">女</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-med-text2 mb-1">诊断</label>
                <input
                  className="input-dark w-full text-sm"
                  value={form.diagnosis}
                  onChange={(e) => setForm((f) => ({ ...f, diagnosis: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-xs text-med-text2 mb-1">治疗部位</label>
                <input
                  className="input-dark w-full text-sm"
                  value={form.treatmentSite}
                  onChange={(e) => setForm((f) => ({ ...f, treatmentSite: e.target.value }))}
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button className="btn-secondary text-sm" onClick={() => setShowModal(false)}>取消</button>
              <button className="btn-primary text-sm" onClick={handleAdd}>确认添加</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
