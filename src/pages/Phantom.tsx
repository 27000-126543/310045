import { useState } from "react"
import { useParams } from "react-router-dom"
import { Eye, EyeOff, RotateCcw, Camera, Download, Crosshair, Box } from "lucide-react"

const structures = [
  { id: 1, name: "PTV 7000", color: "#FF5252", type: "靶区", volume: 156.3, visible: true, Dmean: 71.2, Dmax: 75.8, D2: 74.3, density: 1.04 },
  { id: 2, name: "PTV 6000", color: "#FFB300", type: "靶区", volume: 289.7, visible: true, Dmean: 62.5, Dmax: 66.1, D2: 65.0, density: 1.04 },
  { id: 3, name: "脊髓", color: "#448AFF", type: "危及器官", volume: 24.1, visible: true, Dmean: 28.3, Dmax: 45.2, D2: 42.1, density: 1.03 },
  { id: 4, name: "心脏", color: "#69F0AE", type: "危及器官", volume: 312.5, visible: true, Dmean: 18.7, Dmax: 52.3, D2: 48.6, density: 1.06 },
  { id: 5, name: "左肺", color: "#00E5FF", type: "危及器官", volume: 1245.8, visible: true, Dmean: 12.4, Dmax: 68.5, D2: 55.2, density: 0.26 },
  { id: 6, name: "右肺", color: "#00E5FF", type: "危及器官", volume: 1387.2, visible: true, Dmean: 10.8, Dmax: 65.3, D2: 52.1, density: 0.26 },
  { id: 7, name: "食管", color: "#FFEE58", type: "危及器官", volume: 18.6, visible: false, Dmean: 35.6, Dmax: 70.2, D2: 66.8, density: 1.04 },
]

export default function Phantom() {
  const { patientId } = useParams()
  const [items, setItems] = useState(structures)
  const [selected, setSelected] = useState(structures[0])
  const [rotating, setRotating] = useState(true)
  const [bev, setBev] = useState(false)

  const toggleVis = (id: number) =>
    setItems((prev) => prev.map((s) => (s.id === id ? { ...s, visible: !s.visible } : s)))

  return (
    <div className="h-full flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Box className="w-5 h-5 text-med-cyan" />
          <h2 className="font-display text-lg font-bold text-med-text">三维数字体模</h2>
          <span className="text-xs text-med-text2 bg-med-card px-2 py-0.5 rounded">患者 {patientId}</span>
        </div>
        <div className="flex items-center gap-4 text-xs text-med-text2">
          <span>结构: {items.length}</span>
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-med-green" />
            已配准
          </span>
        </div>
      </div>

      <div className="flex-1 flex gap-3 min-h-0">
        <div className="w-56 flex-shrink-0 bg-med-card border border-med-border rounded-lg overflow-y-auto">
          <div className="p-3 border-b border-med-border">
            <h3 className="font-display text-sm font-semibold text-med-text">结构列表</h3>
          </div>
          <div className="p-2 space-y-1">
            {items.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelected(s)}
                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-left transition-colors ${
                  selected.id === s.id ? "bg-med-cyan/10 border border-med-cyan/20" : "hover:bg-med-card-hover"
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} />
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-med-text truncate">{s.name}</div>
                  <div className="text-[10px] text-med-text2">{s.type} · {s.volume} cc</div>
                </div>
                <span onClick={(e) => { e.stopPropagation(); toggleVis(s.id) }} className="cursor-pointer p-0.5">
                  {s.visible ? <Eye className="w-3.5 h-3.5 text-med-text2" /> : <EyeOff className="w-3.5 h-3.5 text-med-text2/40" />}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-3 min-h-0">
          <div className="flex-1 relative bg-med-bg border border-med-border rounded-lg overflow-hidden"
            style={{ backgroundImage: "radial-gradient(circle at 50% 50%, #0F2B46 0%, #0A1929 70%)" }}>
            <div className="absolute inset-0 opacity-10"
              style={{
                backgroundImage: "linear-gradient(rgba(0,229,255,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(0,229,255,0.3) 1px, transparent 1px)",
                backgroundSize: "40px 40px",
              }}
            />

            <div className="absolute inset-0 flex items-center justify-center"
              style={{ animation: rotating ? "phantomSpin 12s linear infinite" : "none", transformStyle: "preserve-3d", perspective: "800px" }}>
              <style>{`@keyframes phantomSpin { from { transform: rotateY(0deg) } to { transform: rotateY(360deg) } }`}</style>
              <div className="relative" style={{ width: "340px", height: "420px", transform: "perspective(800px) rotateX(5deg)" }}>
                <div className="absolute inset-0 rounded-[50%] border-2 border-blue-800/50"
                  style={{ background: "radial-gradient(ellipse, rgba(30,58,95,0.3) 0%, rgba(10,25,41,0.6) 100%)", transform: bev ? "rotateX(90deg)" : "none", transition: "transform 0.6s" }} />

                {items.find((s) => s.id === 1)?.visible && (
                  <div className="absolute" style={{ top: "30%", left: "32%", width: "36%", height: "24%", border: "2px solid #FF5252", borderRadius: "50%", background: "rgba(255,82,82,0.12)" }} />
                )}
                {items.find((s) => s.id === 2)?.visible && (
                  <div className="absolute" style={{ top: "25%", left: "25%", width: "50%", height: "35%", border: "2px solid #FFB300", borderRadius: "50%", background: "rgba(255,179,0,0.08)" }} />
                )}
                {items.find((s) => s.id === 3)?.visible && (
                  <div className="absolute" style={{ top: "38%", left: "48%", width: "4%", height: "40%", border: "1.5px solid #448AFF", borderRadius: "8px", background: "rgba(68,138,255,0.15)" }} />
                )}
                {items.find((s) => s.id === 4)?.visible && (
                  <div className="absolute" style={{ top: "45%", left: "30%", width: "22%", height: "18%", border: "1.5px solid #69F0AE", borderRadius: "50%", background: "rgba(105,240,174,0.1)" }} />
                )}
                {items.find((s) => s.id === 5)?.visible && (
                  <div className="absolute" style={{ top: "20%", left: "16%", width: "20%", height: "35%", border: "1.5px solid #00E5FF", borderRadius: "50% 30% 50% 50%", background: "rgba(0,229,255,0.06)" }} />
                )}
                {items.find((s) => s.id === 6)?.visible && (
                  <div className="absolute" style={{ top: "20%", left: "64%", width: "20%", height: "35%", border: "1.5px solid #00E5FF", borderRadius: "30% 50% 50% 50%", background: "rgba(0,229,255,0.06)" }} />
                )}
                {items.find((s) => s.id === 7)?.visible && (
                  <div className="absolute" style={{ top: "35%", left: "46%", width: "3%", height: "30%", border: "1.5px solid #FFEE58", borderRadius: "4px", background: "rgba(255,238,88,0.1)" }} />
                )}
              </div>
            </div>

            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <Crosshair className="w-6 h-6 text-med-cyan/20" />
            </div>

            <div className="absolute top-3 left-4 text-[10px] text-med-cyan/40 font-display">X</div>
            <div className="absolute top-3 right-4 text-[10px] text-med-cyan/40 font-display">Y</div>
            <div className="absolute bottom-3 left-4 text-[10px] text-med-cyan/40 font-display">Z</div>

            <button
              onClick={() => setBev(!bev)}
              className={`absolute top-3 right-14 px-2 py-1 text-[10px] rounded border transition-colors ${
                bev ? "bg-med-cyan/20 border-med-cyan/40 text-med-cyan" : "bg-med-card/60 border-med-border text-med-text2"
              }`}
            >
              BEV
            </button>
          </div>

          <div className="flex items-center gap-2">
            {[
              { icon: RotateCcw, label: "重置", action: () => setRotating(false) },
              { icon: Box, label: rotating ? "停止旋转" : "旋转", action: () => setRotating(!rotating) },
              { icon: Camera, label: "截图", action: () => {} },
              { icon: Download, label: "导出STL", action: () => {} },
            ].map(({ icon: Icon, label, action }) => (
              <button key={label} onClick={action}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-med-card border border-med-border rounded-lg text-xs text-med-text2 hover:text-med-cyan hover:border-med-cyan/30 transition-colors">
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="w-52 flex-shrink-0 bg-med-card border border-med-border rounded-lg overflow-y-auto">
          <div className="p-3 border-b border-med-border">
            <h3 className="font-display text-sm font-semibold text-med-text">属性信息</h3>
          </div>
          <div className="p-3 space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: selected.color }} />
              <span className="text-sm text-med-text font-semibold">{selected.name}</span>
            </div>
            <div className="space-y-1.5">
              {[
                ["类型", selected.type],
                ["体积", `${selected.volume} cc`],
                ["Dmean", `${selected.Dmean} Gy`],
                ["Dmax", `${selected.Dmax} Gy`],
                ["D2%", `${selected.D2} Gy`],
                ["电子密度比", selected.density.toFixed(2)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between text-xs">
                  <span className="text-med-text2">{k}</span>
                  <span className="text-med-text">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
