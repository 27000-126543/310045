import sys
import json
import subprocess
from pathlib import Path
from typing import Optional

ENGINE_DIR = Path(__file__).parent.resolve()
ROOT_DIR = ENGINE_DIR.parent

PYTHON_EXEC = sys.executable if 'python' in sys.executable else 'python3'


def run_command(script_path, *args):
    cmd = [PYTHON_EXEC, str(script_path), *args]
    result = subprocess.run(
        cmd,
        capture_output=True,
        text=True,
        cwd=str(ENGINE_DIR.parent),
        timeout=600
    )
    return result.returncode, result.stdout, result.stderr


def run_registration(patient_id: str, reg_type: str = 'rigid') -> dict:
    script = ENGINE_DIR / 'registration' / 'register.py'
    rc, stdout, stderr = run_command(script, patient_id, reg_type)
    
    if rc != 0:
        return {
            'success': False,
            'error': stderr,
            'stdout': stdout
        }
    
    try:
        result = json.loads(stdout.split('\n')[-1])
        return {
            'success': True,
            'data': result,
            'stdout': stdout
        }
    except json.JSONDecodeError:
        return {
            'success': True,
            'message': 'Registration completed',
            'stdout': stdout
        }


def run_segmentation(patient_id: str) -> dict:
    script = ENGINE_DIR / 'segmentation' / 'segment.py'
    rc, stdout, stderr = run_command(script, patient_id)
    
    if rc != 0:
        return {
            'success': False,
            'error': stderr,
            'stdout': stdout
        }
    
    try:
        result = json.loads(stdout.split('\n')[-1])
        return {
            'success': True,
            'data': result,
            'stdout': stdout
        }
    except json.JSONDecodeError:
        return {
            'success': True,
            'message': 'Segmentation completed',
            'stdout': stdout
        }


def run_density_assignment(patient_id: str) -> dict:
    script = ENGINE_DIR / 'density' / 'assign.py'
    rc, stdout, stderr = run_command(script, patient_id)
    
    if rc != 0:
        return {
            'success': False,
            'error': stderr,
            'stdout': stdout
        }
    
    try:
        result = json.loads(stdout.split('\n')[-1])
        return {
            'success': True,
            'data': result,
            'stdout': stdout
        }
    except json.JSONDecodeError:
        return {
            'success': True,
            'message': 'Density assignment completed',
            'stdout': stdout
        }


def run_dose_calculation(patient_id: str, n_particles: int = 50000) -> dict:
    script = ENGINE_DIR / 'dose' / 'monte_carlo.py'
    rc, stdout, stderr = run_command(script, patient_id, str(n_particles))
    
    if rc != 0:
        return {
            'success': False,
            'error': stderr,
            'stdout': stdout
        }
    
    try:
        result = json.loads(stdout.split('\n')[-1])
        return {
            'success': True,
            'data': result,
            'stdout': stdout
        }
    except json.JSONDecodeError:
        return {
            'success': True,
            'message': 'Dose calculation completed',
            'stdout': stdout
        }


def run_optimization(patient_id: str, method: str = 'gradient') -> dict:
    script = ENGINE_DIR / 'optimization' / 'beam_optimizer.py'
    rc, stdout, stderr = run_command(script, patient_id, method)
    
    if rc != 0:
        return {
            'success': False,
            'error': stderr,
            'stdout': stdout
        }
    
    try:
        result = json.loads(stdout.split('\n')[-1])
        return {
            'success': True,
            'data': result,
            'stdout': stdout
        }
    except json.JSONDecodeError:
        return {
            'success': True,
            'message': 'Optimization completed',
            'stdout': stdout
        }


def run_full_pipeline(patient_id: str) -> dict:
    results = {}
    
    print(f"Starting full pipeline for patient {patient_id}")
    
    print("\n=== Step 1: Registration ===")
    results['registration'] = run_registration(patient_id, 'deformable')
    if not results['registration']['success']:
        print("Registration failed")
        results['status'] = 'failed'
        return results
    
    print("\n=== Step 2: Segmentation ===")
    results['segmentation'] = run_segmentation(patient_id)
    if not results['segmentation']['success']:
        print("Segmentation failed")
        results['status'] = 'failed'
        return results
    
    print("\n=== Step 3: Density Assignment ===")
    results['density'] = run_density_assignment(patient_id)
    if not results['density']['success']:
        print("Density assignment failed")
        results['status'] = 'failed'
        return results
    
    print("\n=== Step 4: Dose Calculation ===")
    results['dose'] = run_dose_calculation(patient_id, n_particles=20000)
    if not results['dose']['success']:
        print("Dose calculation failed")
        results['status'] = 'failed'
        return results
    
    print("\n=== Step 5: Beam Optimization ===")
    results['optimization'] = run_optimization(patient_id, 'gradient')
    if not results['optimization']['success']:
        print("Optimization failed")
        results['status'] = 'failed'
        return results
    
    results['status'] = 'completed'
    print("\n=== Pipeline completed successfully ===")
    
    return results


if __name__ == '__main__':
    patient_id = sys.argv[1] if len(sys.argv) > 1 else 'demo'
    action = sys.argv[2] if len(sys.argv) > 2 else 'pipeline'
    
    actions = {
        'pipeline': run_full_pipeline,
        'register': run_registration,
        'segment': run_segmentation,
        'density': run_density_assignment,
        'dose': run_dose_calculation,
        'optimize': run_optimization,
    }
    
    if action in actions:
        result = actions[action](patient_id)
        print(json.dumps(result, indent=2, default=str))
    else:
        print(f"Unknown action: {action}")
        print(f"Available actions: {', '.join(actions.keys())}")
