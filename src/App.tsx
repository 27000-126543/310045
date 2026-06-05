import { BrowserRouter as Router, Routes, Route } from "react-router-dom"
import Layout from "@/components/Layout"
import Dashboard from "@/pages/Dashboard"
import Patients from "@/pages/Patients"
import Imaging from "@/pages/Imaging"
import Phantom from "@/pages/Phantom"
import Planning from "@/pages/Planning"
import Approval from "@/pages/Approval"
import Reports from "@/pages/Reports"
import Recommendations from "@/pages/Recommendations"
import Search from "@/pages/Search"

export default function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/patients" element={<Patients />} />
          <Route path="/imaging/:patientId" element={<Imaging />} />
          <Route path="/phantom/:patientId" element={<Phantom />} />
          <Route path="/planning/:planId" element={<Planning />} />
          <Route path="/approval" element={<Approval />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/recommendations" element={<Recommendations />} />
          <Route path="/search" element={<Search />} />
        </Routes>
      </Layout>
    </Router>
  )
}
