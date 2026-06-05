import { useState } from "react"
import { Link, useLocation } from "react-router-dom"
import {
  LayoutDashboard,
  Users,
  ScanLine,
  Box,
  Target,
  ShieldCheck,
  FileBarChart,
  Lightbulb,
  Search,
  Bell,
  ChevronLeft,
  ChevronRight,
  Activity,
} from "lucide-react"

const navItems = [
  { path: "/", label: "性能看板", icon: LayoutDashboard },
  { path: "/patients", label: "患者管理", icon: Users },
  { path: "/imaging/demo", label: "影像处理", icon: ScanLine },
  { path: "/phantom/demo", label: "三维体模", icon: Box },
  { path: "/planning/demo", label: "治疗计划", icon: Target },
  { path: "/approval", label: "审批管理", icon: ShieldCheck },
  { path: "/reports", label: "报告中心", icon: FileBarChart },
  { path: "/recommendations", label: "智能推荐", icon: Lightbulb },
  { path: "/search", label: "搜索导出", icon: Search },
]

export default function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden bg-med-bg font-body">
      <aside
        className={`flex flex-col border-r border-med-border bg-med-bg2 transition-all duration-300 ${
          collapsed ? "w-16" : "w-56"
        }`}
      >
        <div className="flex items-center gap-2 px-4 py-4 border-b border-med-border">
          <Activity className="w-7 h-7 text-med-cyan flex-shrink-0" />
          {!collapsed && (
            <div className="overflow-hidden">
              <h1 className="font-display text-base font-bold text-med-cyan leading-tight whitespace-nowrap">
                RadOptima
              </h1>
              <p className="text-[10px] text-med-text2 leading-tight">放疗智能优化平台</p>
            </div>
          )}
        </div>

        <nav className="flex-1 py-2 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 mx-2 my-0.5 px-3 py-2.5 rounded-lg text-sm transition-all duration-200 ${
                  isActive
                    ? "bg-med-cyan/10 text-med-cyan border border-med-cyan/20"
                    : "text-med-text2 hover:bg-med-card hover:text-med-text"
                }`}
              >
                <item.icon className={`w-4.5 h-4.5 flex-shrink-0 ${isActive ? "text-med-cyan" : ""}`} />
                {!collapsed && <span className="whitespace-nowrap">{item.label}</span>}
              </Link>
            )
          })}
        </nav>

        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center justify-center py-3 border-t border-med-border text-med-text2 hover:text-med-cyan transition-colors"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="flex items-center justify-between px-6 py-3 border-b border-med-border bg-med-bg2/50">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-lg font-semibold text-med-text">
              {navItems.find((i) => i.path === location.pathname)?.label || "多模态放疗优化平台"}
            </h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-xs text-med-text2">
              {new Date().toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric", weekday: "long" })}
            </div>
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 rounded-lg hover:bg-med-card transition-colors"
              >
                <Bell className="w-4.5 h-4.5 text-med-text2" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-med-red rounded-full pulse-dot" />
              </button>
              {showNotifications && (
                <div className="absolute right-0 top-10 w-80 bg-med-card border border-med-border rounded-lg shadow-xl z-50">
                  <div className="p-3 border-b border-med-border">
                    <h3 className="font-display font-semibold text-sm text-med-text">系统通知</h3>
                  </div>
                  <div className="max-h-60 overflow-y-auto">
                    <div className="p-3 border-b border-med-border/50 hover:bg-med-card-hover transition-colors">
                      <div className="flex items-start gap-2">
                        <span className="w-2 h-2 mt-1.5 bg-med-amber rounded-full flex-shrink-0" />
                        <div>
                          <p className="text-xs text-med-text">计划 P-2024-006 连续3次优化未达标，已冻结</p>
                          <p className="text-[10px] text-med-text2 mt-1">2024-12-18 14:30</p>
                        </div>
                      </div>
                    </div>
                    <div className="p-3 border-b border-med-border/50 hover:bg-med-card-hover transition-colors">
                      <div className="flex items-start gap-2">
                        <span className="w-2 h-2 mt-1.5 bg-med-red rounded-full flex-shrink-0" />
                        <div>
                          <p className="text-xs text-med-text">患者王建国连续两次计划质量评分低于阈值</p>
                          <p className="text-[10px] text-med-text2 mt-1">2024-12-18 11:20</p>
                        </div>
                      </div>
                    </div>
                    <div className="p-3 hover:bg-med-card-hover transition-colors">
                      <div className="flex items-start gap-2">
                        <span className="w-2 h-2 mt-1.5 bg-med-cyan rounded-full flex-shrink-0" />
                        <div>
                          <p className="text-xs text-med-text">计划 P-2024-003 等待放疗医师确认审批</p>
                          <p className="text-[10px] text-med-text2 mt-1">2024-12-17 16:45</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-med-card rounded-lg">
              <div className="w-6 h-6 rounded-full bg-med-cyan/20 flex items-center justify-center">
                <span className="text-[10px] font-bold text-med-cyan">陈</span>
              </div>
              <span className="text-xs text-med-text">陈物理师</span>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6 grid-bg">{children}</main>
      </div>
    </div>
  )
}
