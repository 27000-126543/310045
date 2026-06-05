## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层"
        A["React + TypeScript + Vite"]
        A1["Tailwind CSS"]
        A2["Three.js / React Three Fiber"]
        A3["Recharts 数据可视化"]
        A4["Zustand 状态管理"]
    end
    subgraph "后端层"
        B["Express + TypeScript"]
        B1["RESTful API"]
        B2["WebSocket 实时通知"]
        B3["PDF生成 (jsPDF)"]
    end
    subgraph "数据层"
        C["SQLite 数据库"]
        C1["患者数据"]
        C2["计划数据"]
        C3["审批记录"]
        C4["优化日志"]
    end
    A --> B
    B --> C
    A2 --> "3D体模渲染"
    A3 --> "DVH/趋势图"
```

## 2. 技术说明

- **前端**：React@18 + TypeScript + Tailwind CSS@3 + Vite
- **初始化工具**：vite-init (react-express-ts模板)
- **3D渲染**：Three.js + @react-three/fiber + @react-three/drei + @react-three/postprocessing
- **数据可视化**：Recharts
- **后端**：Express@4 + TypeScript (ESM)
- **数据库**：SQLite (better-sqlite3)，Mock模拟数据
- **PDF生成**：jsPDF + html2canvas
- **状态管理**：Zustand
- **路由**：react-router-dom
- **图标**：lucide-react

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 性能看板页 - 计划完成率、调优次数、剂量偏差分布 |
| `/patients` | 患者管理页 - 患者列表、搜索筛选、影像序列 |
| `/imaging/:patientId` | 影像处理页 - 上传、配准、分割、密度赋值 |
| `/phantom/:patientId` | 三维体模页 - 3D数字体模展示 |
| `/planning/:planId` | 治疗计划页 - 射野配置、剂量计算、优化、工作流 |
| `/approval` | 审批管理页 - 三级审批流程 |
| `/reports` | 报告中心页 - DVH、等剂量线、BEV、PDF、对比 |
| `/recommendations` | 智能推荐页 - 射野推荐、质量评分 |
| `/search` | 搜索导出页 - 高级搜索、数据导出 |

## 4. API定义

### 4.1 患者相关

```typescript
interface Patient {
  id: string;
  name: string;
  age: number;
  gender: "male" | "female";
  diagnosis: string;
  treatmentSite: string;
  createdAt: string;
}

// GET /api/patients - 获取患者列表
// GET /api/patients/:id - 获取患者详情
// POST /api/patients - 创建患者
// GET /api/patients/:id/images - 获取影像序列
// POST /api/patients/:id/images - 上传影像
```

### 4.2 计划相关

```typescript
type PlanStatus = "pending" | "segmenting" | "modeled" | "calculating" | "optimizing" | "reviewing";
type ParticleType = "photon" | "electron" | "proton";

interface Beam {
  id: string;
  energy: number;
  angle: number;
  weight: number;
  particleType: ParticleType;
}

interface TreatmentPlan {
  id: string;
  patientId: string;
  name: string;
  status: PlanStatus;
  beams: Beam[];
  targetCoverage: number;
  oarMaxDose: number;
  optimizationCount: number;
  isFrozen: boolean;
  qualityScore: number;
  conformityIndex: number;
  homogeneityIndex: number;
  optimizationLogs: OptimizationLog[];
  createdAt: string;
  updatedAt: string;
}

interface OptimizationLog {
  id: string;
  planId: string;
  timestamp: string;
  previousWeights: number[];
  newWeights: number[];
  reason: string;
  result: "improved" | "no_change" | "worsened";
}

// GET /api/plans - 获取计划列表
// GET /api/plans/:id - 获取计划详情
// POST /api/plans - 创建计划
// PUT /api/plans/:id/beams - 更新射野参数
// POST /api/plans/:id/calculate - 触发剂量计算
// POST /api/plans/:id/optimize - 触发优化
// POST /api/plans/:id/freeze - 冻结方案
// GET /api/plans/:id/optimization-logs - 获取调参日志
```

### 4.3 审批相关

```typescript
type ApprovalLevel = "physicist" | "physician" | "ethics";
type ApprovalStatus = "pending" | "approved" | "rejected";

interface Approval {
  id: string;
  planId: string;
  level: ApprovalLevel;
  status: ApprovalStatus;
  reviewer: string;
  comment: string;
  timestamp: string;
}

// GET /api/approvals - 获取审批列表
// POST /api/plans/:id/approve - 提交审批
// PUT /api/approvals/:id - 更新审批状态
// POST /api/plans/:id/push-to-rt - 推送至治疗记录系统
```

### 4.4 报告相关

```typescript
interface DoseVolumeHistogram {
  structureName: string;
  data: { dose: number; volume: number }[];
}

interface PlanComparison {
  planA: { id: string; name: string; ci: number; hi: number };
  planB: { id: string; name: string; ci: number; hi: number };
}

// GET /api/plans/:id/dvh - 获取DVH数据
// GET /api/plans/:id/isodose - 获取等剂量线数据
// GET /api/plans/:id/bev - 获取射野方向图数据
// POST /api/plans/:id/report-pdf - 生成PDF报告
// POST /api/plans/compare - 计划对比
```

### 4.5 智能推荐

```typescript
interface Recommendation {
  id: string;
  treatmentSite: string;
  recommendedBeamCount: number;
  recommendedAngles: number[];
  confidence: number;
  basedOnCases: number;
}

// GET /api/recommendations/:treatmentSite - 获取推荐
// GET /api/plans/:id/quality-score - 获取质量评分
// POST /api/alerts/discussion - 生成病例讨论邀请
```

### 4.6 搜索与统计

```typescript
interface SearchParams {
  diagnosis?: string;
  treatmentSite?: string;
  dateFrom?: string;
  dateTo?: string;
}

interface DailyStats {
  date: string;
  completionRate: number;
  optimizationCount: number;
  doseDeviation: { mean: number; std: number };
}

// GET /api/search - 搜索计划
// GET /api/stats/daily - 每日统计
// POST /api/export/dose-matrix - 导出剂量矩阵
// POST /api/export/plan-stats - 导出计划统计表
```

## 5. 服务器架构图

```mermaid
graph LR
    "Controller" --> "Service"
    "Service" --> "Repository"
    "Repository" --> "SQLite"
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    "Patient" ||--o{ "ImageSeries" : "has"
    "Patient" ||--o{ "TreatmentPlan" : "has"
    "ImageSeries" {
        string id PK
        string patientId FK
        string modality "CT_MRI_PET"
        string filePath
        string uploadedAt
    }
    "TreatmentPlan" ||--o{ "Beam" : "contains"
    "TreatmentPlan" ||--o{ "Approval" : "requires"
    "TreatmentPlan" ||--o{ "OptimizationLog" : "records"
    "TreatmentPlan" {
        string id PK
        string patientId FK
        string name
        string status
        number targetCoverage
        number oarMaxDose
        number optimizationCount
        boolean isFrozen
        number qualityScore
        number conformityIndex
        number homogeneityIndex
    }
    "Beam" {
        string id PK
        string planId FK
        number energy
        number angle
        number weight
        string particleType
    }
    "Approval" {
        string id PK
        string planId FK
        string level
        string status
        string reviewer
        string comment
    }
    "OptimizationLog" {
        string id PK
        string planId FK
        string timestamp
        string reason
        string result
    }
    "Patient" {
        string id PK
        string name
        number age
        string gender
        string diagnosis
        string treatmentSite
    }
    "DailyStats" {
        string date PK
        number completionRate
        number optimizationCount
        number doseDeviationMean
        number doseDeviationStd
    }
    "Recommendation" {
        string id PK
        string treatmentSite
        number beamCount
        number confidence
        number basedOnCases
    }
```

### 6.2 数据定义语言

```sql
CREATE TABLE patients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  age INTEGER NOT NULL,
  gender TEXT NOT NULL CHECK(gender IN ('male', 'female')),
  diagnosis TEXT NOT NULL,
  treatment_site TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE image_series (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id),
  modality TEXT NOT NULL CHECK(modality IN ('CT', 'MRI', 'PET')),
  file_path TEXT NOT NULL,
  uploaded_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE treatment_plans (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id),
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','segmenting','modeled','calculating','optimizing','reviewing')),
  target_coverage REAL DEFAULT 0,
  oar_max_dose REAL DEFAULT 0,
  optimization_count INTEGER DEFAULT 0,
  is_frozen INTEGER DEFAULT 0,
  quality_score REAL DEFAULT 0,
  conformity_index REAL DEFAULT 0,
  homogeneity_index REAL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE beams (
  id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL REFERENCES treatment_plans(id),
  energy REAL NOT NULL,
  angle REAL NOT NULL,
  weight REAL NOT NULL,
  particle_type TEXT NOT NULL CHECK(particle_type IN ('photon','electron','proton'))
);

CREATE TABLE approvals (
  id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL REFERENCES treatment_plans(id),
  level TEXT NOT NULL CHECK(level IN ('physicist','physician','ethics')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
  reviewer TEXT,
  comment TEXT,
  timestamp TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE optimization_logs (
  id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL REFERENCES treatment_plans(id),
  previous_weights TEXT NOT NULL,
  new_weights TEXT NOT NULL,
  reason TEXT NOT NULL,
  result TEXT NOT NULL CHECK(result IN ('improved','no_change','worsened')),
  timestamp TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE daily_stats (
  date TEXT PRIMARY KEY,
  completion_rate REAL NOT NULL,
  optimization_count INTEGER NOT NULL,
  dose_deviation_mean REAL NOT NULL,
  dose_deviation_std REAL NOT NULL
);

CREATE TABLE recommendations (
  id TEXT PRIMARY KEY,
  treatment_site TEXT NOT NULL,
  beam_count INTEGER NOT NULL,
  recommended_angles TEXT NOT NULL,
  confidence REAL NOT NULL,
  based_on_cases INTEGER NOT NULL
);

CREATE INDEX idx_plans_patient ON treatment_plans(patient_id);
CREATE INDEX idx_plans_status ON treatment_plans(status);
CREATE INDEX idx_approvals_plan ON approvals(plan_id);
CREATE INDEX idx_optimization_logs_plan ON optimization_logs(plan_id);
CREATE INDEX idx_daily_stats_date ON daily_stats(date);
```
