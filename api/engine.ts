import { spawn } from 'child_process'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ENGINE_DIR = path.resolve(__dirname, '../engine')

export function runPythonScript(scriptPath: string, args: string[] = []): Promise<{
  success: boolean
  stdout: string
  stderr: string
  data?: any
}> {
  return new Promise((resolve) => {
    const python = spawn('python3', [scriptPath, ...args], {
      cwd: ENGINE_DIR,
      env: { ...process.env, PYTHONPATH: ENGINE_DIR }
    })

    let stdout = ''
    let stderr = ''

    python.stdout.on('data', (data) => {
      stdout += data.toString()
    })

    python.stderr.on('data', (data) => {
      stderr += data.toString()
    })

    python.on('close', (code) => {
      let data: any = null
      try {
        const lines = stdout.trim().split('\n')
        for (let i = lines.length - 1; i >= Math.max(0, lines.length - 10); i--) {
          try {
            data = JSON.parse(lines[i])
            break
          } catch { }
        }
      } catch { }

      resolve({
        success: code === 0,
        stdout,
        stderr,
        data
      })
    })

    python.on('error', (err) => {
      resolve({
        success: false,
        stdout,
        stderr: stderr + '\n' + err.message
      })
    })
  })
}

export async function runRegistration(patientId: string, type: 'rigid' | 'deformable' = 'rigid') {
  const script = path.join(ENGINE_DIR, 'registration', 'register.py')
  return runPythonScript(script, [patientId, type])
}

export async function runSegmentation(patientId: string) {
  const script = path.join(ENGINE_DIR, 'segmentation', 'segment.py')
  return runPythonScript(script, [patientId])
}

export async function runDensityAssignment(patientId: string) {
  const script = path.join(ENGINE_DIR, 'density', 'assign.py')
  return runPythonScript(script, [patientId])
}

export async function runDoseCalculation(patientId: string, nParticles: number = 50000) {
  const script = path.join(ENGINE_DIR, 'dose', 'monte_carlo.py')
  return runPythonScript(script, [patientId, nParticles.toString()])
}

export async function runOptimization(patientId: string, method: 'gradient' | 'genetic' = 'gradient') {
  const script = path.join(ENGINE_DIR, 'optimization', 'beam_optimizer.py')
  return runPythonScript(script, [patientId, method])
}

export async function runFullPipeline(patientId: string) {
  const script = path.join(ENGINE_DIR, 'runner.py')
  return runPythonScript(script, [patientId, 'pipeline'])
}
