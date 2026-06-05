import numpy as np
import sys
import json
from pathlib import Path
import time

sys.path.insert(0, str(Path(__file__).parent.parent))
from utils.helpers import save_json, get_patient_dir, get_output_dir, print_progress

try:
    import pyopencl as cl
    HAS_OPENCL = True
except ImportError:
    HAS_OPENCL = False
    print("Warning: pyopencl not available, using NumPy-based MC")

try:
    import torch
    HAS_TORCH = True
except ImportError:
    HAS_TORCH = False

MC_OPENCL_KERNEL = """
__kernel void mc_photon_transport(
    __global const float *density,
    __global const float *spr,
    __global float *dose,
    const int nx, const int ny, const int nz,
    const float sx, const float sy, const float sz,
    const float dx, const float dy, const float dz,
    const float spacing_x, const float spacing_y, const float spacing_z,
    const float energy,
    const int max_steps,
    const uint seed
) {
    int gid = get_global_id(0);
    
    uint rng_state = seed + gid * 7919 + 104729;
    
    float x = sx;
    float y = sy;
    float z = sz;
    float dir_x = dx;
    float dir_y = dy;
    float dir_z = dz;
    float e = energy;
    
    float3 perturb = {
        (float)(rng_state % 100) / 100.0f * 10.0f - 5.0f,
        (float)((rng_state / 100) % 100) / 100.0f * 10.0f - 5.0f,
        (float)((rng_state / 10000) % 100) / 100.0f * 10.0f - 5.0f
    };
    x += perturb.x;
    y += perturb.y;
    z += perturb.z;
    
    int entered_once = 0;
    
    for (int step = 0; step < max_steps; step++) {
        if (e < 0.01f) break;
        
        rng_state = rng_state * 1103515245 + 12345;
        float u1 = (float)(rng_state >> 16) / 65536.0f;
        
        float step_length = -log(max(u1, 1e-10f));
        
        x += dir_x * step_length * spacing_x;
        y += dir_y * step_length * spacing_y;
        z += dir_z * step_length * spacing_z;
        
        int ix = (int)(x / spacing_x + 0.5f);
        int iy = (int)(y / spacing_y + 0.5f);
        int iz = (int)(z / spacing_z + 0.5f);
        
        int inside = (ix >= 0) && (ix < nx) && (iy >= 0) && (iy < ny) && (iz >= 0) && (iz < nz);
        
        if (inside) {
            entered_once = 1;
            int idx = ix * ny * nz + iy * nz + iz;
            float rho = density[idx];
            float stopping = spr[idx];
            
            float energy_loss = 0.2f * rho * step_length * stopping;
            energy_loss = min(energy_loss, e);
            
            __global float *addr = &dose[idx];
            __global int *addr_i = (__global int *)addr;
            int old = *addr_i;
            int assumed;
            float sum;
            do {
                assumed = old;
                sum = as_float(assumed) + energy_loss;
                old = atomic_cmpxchg(addr_i, assumed, as_int(sum));
            } while (assumed != old);
            
            e -= energy_loss;
            
            rng_state = rng_state * 1103515245 + 12345;
            float u3 = (float)(rng_state >> 16) / 65536.0f;
            rng_state = rng_state * 1103515245 + 12345;
            float u4 = (float)(rng_state >> 16) / 65536.0f;
            
            float scatter_angle = 0.02f / (e + 0.1f);
            float3 rnd = (float3)(u3 - 0.5f, u4 - 0.5f, u3 * u4 - 0.25f) * scatter_angle * 2.0f;
            dir_x += rnd.x;
            dir_y += rnd.y;
            dir_z += rnd.z;
            
            float norm = sqrt(dir_x*dir_x + dir_y*dir_y + dir_z*dir_z);
            if (norm > 0.0f) {
                dir_x /= norm;
                dir_y /= norm;
                dir_z /= norm;
            }
        } else {
            if (entered_once) break;
            
            float max_y = ny * spacing_y;
            float max_x = nx * spacing_x;
            float max_z = nz * spacing_z;
            
            if (y >= max_y || x >= max_x || z >= max_z) break;
        }
    }
}
"""


class MonteCarloDoseEngine:
    def __init__(self, density_array, spr_array=None, spacing=(1.0, 1.0, 3.0), use_gpu=True):
        self.density = density_array.astype(np.float32)
        self.spacing = tuple(float(s) for s in spacing)
        self.shape = tuple(int(s) for s in density_array.shape)
        self.nx, self.ny, self.nz = self.shape
        self.sx, self.sy, self.sz = self.spacing
        self.cx = self.nx * self.sx / 2.0
        self.cy = self.ny * self.sy / 2.0
        self.cz = self.nz * self.sz / 2.0
        self.center = np.array([self.cx, self.cy, self.cz], dtype=np.float64)
        self.use_gpu = use_gpu
        
        if spr_array is not None:
            self.spr = spr_array.astype(np.float32)
        else:
            self.spr = np.ones_like(self.density, dtype=np.float32)
        
        self.cl_context = None
        self.cl_queue = None
        self.cl_program = None
        self.density_gpu = None
        
        if use_gpu and HAS_OPENCL:
            try:
                self._init_opencl()
                self.backend = 'opencl'
                print(f"Using OpenCL GPU acceleration")
            except Exception as e:
                print(f"OpenCL init failed: {e}, falling back")
                self._init_fallback()
        elif use_gpu and HAS_TORCH and torch.cuda.is_available():
            self.density_gpu = torch.tensor(self.density, device='cuda', dtype=torch.float32)
            self.spr_gpu = torch.tensor(self.spr, device='cuda', dtype=torch.float32)
            self.backend = 'torch_cuda'
            print(f"Using PyTorch CUDA: {torch.cuda.get_device_name(0)}")
        else:
            self.backend = 'numpy'
            print("Using NumPy CPU for Monte Carlo simulation")
    
    def _init_opencl(self):
        platforms = cl.get_platforms()
        if not platforms:
            raise RuntimeError("No OpenCL platforms found")
        
        gpu_devices = []
        for platform in platforms:
            for device in platform.get_devices():
                if device.type == cl.device_type.GPU:
                    gpu_devices.append((platform, device))
        
        if gpu_devices:
            platform, device = gpu_devices[0]
            print(f"  OpenCL device: {device.name}")
        else:
            platform = platforms[0]
            device = platform.get_devices()[0]
            print(f"  OpenCL device (CPU fallback): {device.name}")
        
        self.cl_context = cl.Context([device])
        self.cl_queue = cl.CommandQueue(self.cl_context)
        self.cl_program = cl.Program(self.cl_context, MC_OPENCL_KERNEL).build()
        
        mf = cl.mem_flags
        density_flat = self.density.flatten()
        spr_flat = self.spr.flatten()
        
        self.cl_density_buf = cl.Buffer(self.cl_context, mf.READ_ONLY | mf.COPY_HOST_PTR, hostbuf=density_flat)
        self.cl_spr_buf = cl.Buffer(self.cl_context, mf.READ_ONLY | mf.COPY_HOST_PTR, hostbuf=spr_flat)
    
    def _init_fallback(self):
        if HAS_TORCH and torch.cuda.is_available():
            self.density_gpu = torch.tensor(self.density, device='cuda', dtype=torch.float32)
            self.spr_gpu = torch.tensor(self.spr, device='cuda', dtype=torch.float32)
            self.backend = 'torch_cuda'
            print(f"Using PyTorch CUDA: {torch.cuda.get_device_name(0)}")
        else:
            self.backend = 'numpy'
            print("Using NumPy CPU for Monte Carlo simulation")
    
    def pencil_beam(self, gantry_angle, couch_angle=0.0, energy=6.0, n_particles=10000):
        theta = np.deg2rad(gantry_angle)
        phi = np.deg2rad(couch_angle)
        
        direction = np.array([
            np.sin(theta) * np.cos(phi),
            np.cos(theta),
            np.sin(theta) * np.sin(phi)
        ], dtype=np.float32)
        
        direction /= np.linalg.norm(direction)
        
        source_distance = 400.0
        source_pos = self.center - direction * source_distance
        
        dose = np.zeros(self.shape, dtype=np.float32)
        
        if self.backend == 'opencl':
            dose = self._simulate_opencl(source_pos, direction, energy, n_particles)
        elif self.backend == 'torch_cuda':
            dose = self._simulate_torch_cuda(source_pos, direction, energy, n_particles)
        else:
            dose = self._simulate_cpu(source_pos, direction, energy, n_particles)
        
        max_dose = np.max(dose)
        if max_dose > 0:
            dose = dose / max_dose * 100.0
        
        return dose
    
    def _simulate_opencl(self, source_pos, direction, energy, n_particles):
        mf = cl.mem_flags
        dose_flat = np.zeros(self.density.size, dtype=np.float32)
        dose_buf = cl.Buffer(self.cl_context, mf.READ_WRITE | mf.COPY_HOST_PTR, hostbuf=dose_flat)
        
        work_size = min(n_particles, 65536)
        particles_per_work = max(1, n_particles // work_size)
        
        nx, ny, nz = int(self.shape[0]), int(self.shape[1]), int(self.shape[2])
        
        self.cl_program.mc_photon_transport(
            self.cl_queue, (work_size,), None,
            self.cl_density_buf, self.cl_spr_buf, dose_buf,
            np.int32(nx), np.int32(ny), np.int32(nz),
            np.float32(source_pos[0]), np.float32(source_pos[1]), np.float32(source_pos[2]),
            np.float32(direction[0]), np.float32(direction[1]), np.float32(direction[2]),
            np.float32(self.spacing[0]), np.float32(self.spacing[1]), np.float32(self.spacing[2]),
            np.float32(energy),
            np.int32(100 * particles_per_work),
            np.uint32(int(time.time() * 1000) % (2**32))
        )
        
        cl.enqueue_copy(self.cl_queue, dose_flat, dose_buf)
        self.cl_queue.finish()
        
        dose = dose_flat.reshape(self.shape)
        for _ in range(particles_per_work - 1):
            self.cl_program.mc_photon_transport(
                self.cl_queue, (work_size,), None,
                self.cl_density_buf, self.cl_spr_buf, dose_buf,
                np.int32(nx), np.int32(ny), np.int32(nz),
                np.float32(source_pos[0]), np.float32(source_pos[1]), np.float32(source_pos[2]),
                np.float32(direction[0]), np.float32(direction[1]), np.float32(direction[2]),
                np.float32(self.spacing[0]), np.float32(self.spacing[1]), np.float32(self.spacing[2]),
                np.float32(energy),
                np.int32(100),
                np.uint32(int(time.time() * 1000 + 12345) % (2**32))
            )
            cl.enqueue_copy(self.cl_queue, dose_flat, dose_buf)
            self.cl_queue.finish()
            dose += dose_flat.reshape(self.shape)
        
        return dose
    
    def _simulate_torch_cuda(self, source_pos, direction, energy, n_particles):
        batch_size = 10000
        dose_gpu = torch.zeros((self.nx, self.ny, self.nz), device='cuda', dtype=torch.float32)
        
        sx, sy, sz = self.sx, self.sy, self.sz
        nx, ny, nz = self.nx, self.ny, self.nz
        max_y = ny * sy
        max_x = nx * sx
        max_z = nz * sz
        
        source_gpu = torch.tensor(source_pos, device='cuda', dtype=torch.float32)
        dir_gpu = torch.tensor(direction, device='cuda', dtype=torch.float32)
        
        n_batches = (n_particles + batch_size - 1) // batch_size
        
        for batch in range(n_batches):
            actual_batch = min(batch_size, n_particles - batch * batch_size)
            
            pos = source_gpu[None, :].repeat(actual_batch, 1)
            pos += torch.randn_like(pos) * 5.0
            
            e = torch.full((actual_batch,), energy, device='cuda', dtype=torch.float32)
            dirs = dir_gpu[None, :].repeat(actual_batch, 1)
            alive = torch.ones(actual_batch, device='cuda', dtype=torch.bool)
            entered = torch.zeros(actual_batch, device='cuda', dtype=torch.bool)
            
            for step in range(500):
                if not alive.any():
                    break
                
                step_length = torch.empty_like(e).exponential_(1.0)
                
                pos[alive] += dirs[alive] * step_length[alive, None] * torch.tensor([sx, sy, sz], device='cuda', dtype=torch.float32)
                
                ix = (pos[:, 0] / sx + 0.5).long()
                iy = (pos[:, 1] / sy + 0.5).long()
                iz = (pos[:, 2] / sz + 0.5).long()
                
                inside = (ix >= 0) & (ix < nx) & (iy >= 0) & (iy < ny) & (iz >= 0) & (iz < nz) & alive
                
                entered = entered | inside
                
                if inside.any():
                    densities = self.density_gpu[ix[inside], iy[inside], iz[inside]]
                    spr_vals = self.spr_gpu[ix[inside], iy[inside], iz[inside]]
                    energy_loss = 0.2 * densities * step_length[inside] * spr_vals
                    energy_loss = torch.minimum(energy_loss, e[inside])
                    
                    dose_gpu.index_put_(
                        (ix[inside], iy[inside], iz[inside]),
                        energy_loss,
                        accumulate=True
                    )
                    
                    e[inside] -= energy_loss
                    
                    dirs[inside] += torch.randn_like(dirs[inside]) * 0.02
                    norms = torch.norm(dirs[inside], dim=1, keepdim=True)
                    dirs[inside] /= norms
                
                beyond = alive & (~inside) & entered
                alive = alive & (~beyond)
                alive = alive & (e > 0.01)
                
                out_of_bounds_back = alive & (~inside) & (~entered) & (
                    (pos[:, 1] >= max_y) | (pos[:, 0] >= max_x) | (pos[:, 2] >= max_z)
                )
                alive = alive & (~out_of_bounds_back)
            
            print_progress(min((batch + 1) * batch_size, n_particles), n_particles, 'GPU dose simulation')
        
        return dose_gpu.cpu().numpy()
    
    def _simulate_cpu(self, source_pos, direction, energy, n_particles):
        dose = np.zeros(self.shape, dtype=np.float32)
        
        entered_once = False
        
        for i in range(n_particles):
            x, y, z = source_pos.copy()
            e = energy
            dir = direction.copy()
            
            perturb = np.random.randn(3) * 5.0
            x += perturb[0]
            y += perturb[1]
            z += perturb[2]
            
            if i > 0 and i % 500 == 0:
                print_progress(i, n_particles, 'Dose simulation')
            
            for step in range(1000):
                if e < 0.01:
                    break
                
                step_length = np.random.exponential(1.0)
                
                x += dir[0] * step_length * self.sx
                y += dir[1] * step_length * self.sy
                z += dir[2] * step_length * self.sz
                
                ix = int(x / self.sx + 0.5)
                iy = int(y / self.sy + 0.5)
                iz = int(z / self.sz + 0.5)
                
                inside = (0 <= ix < self.nx) and (0 <= iy < self.ny) and (0 <= iz < self.nz)
                
                if inside:
                    entered_once = True
                    density = self.density[ix, iy, iz]
                    spr = self.spr[ix, iy, iz]
                    energy_loss = 0.2 * density * step_length * spr
                    energy_loss = min(energy_loss, e)
                    dose[ix, iy, iz] += energy_loss
                    e -= energy_loss
                    
                    scatter_angle = 0.02 / (e + 0.1)
                    dir = dir + np.random.randn(3) * scatter_angle
                    norm = np.linalg.norm(dir)
                    if norm > 0:
                        dir /= norm
                else:
                    if entered_once:
                        break
                    if y < 0 or z < 0 or x < 0:
                            if dir[1] < 0:
                                break
                    if y >= self.ny * self.sy or x >= self.nx * self.sx or z >= self.nz * self.sz:
                        break
        
        print_progress(n_particles, n_particles, 'Dose simulation')
        return dose


def calculate_dvh(dose_array, structure_mask=None, bins=50):
    if structure_mask is None:
        structure_mask = np.ones_like(dose_array, dtype=bool)
    
    doses_in_mask = dose_array[structure_mask]
    
    if len(doses_in_mask) == 0:
        return np.zeros(bins), np.zeros(bins)
    
    max_dose = np.max(dose_array)
    dose_bins = np.linspace(0, max_dose, bins)
    volume_hist = np.zeros(bins)
    
    for i, d in enumerate(dose_bins):
        volume_hist[i] = np.sum(doses_in_mask >= d) / len(doses_in_mask) * 100
    
    return dose_bins, volume_hist


def calculate_metrics(dose_array, target_mask, oar_masks=None, prescription_dose=70.0):
    target_doses = dose_array[target_mask]
    
    if len(target_doses) == 0:
        return {
            'coverage': 0.0,
            'mean_dose': 0.0,
            'max_dose': 0.0,
            'min_dose': 0.0,
            'homogeneity_index': 0.0,
            'conformity_index': 0.0,
            'oars': {}
        }
    
    coverage = np.sum(target_doses >= prescription_dose * 0.95) / len(target_doses) * 100
    mean_dose = np.mean(target_doses)
    max_dose = np.max(target_doses)
    min_dose = np.min(target_doses)
    
    d95 = np.percentile(target_doses, 5)
    d5 = np.percentile(target_doses, 95)
    homogeneity_index = (d5 - d95) / prescription_dose if prescription_dose > 0 else 0
    
    ptv_vol = np.sum(target_doses >= prescription_dose * 0.95)
    ref_vol = np.sum(dose_array >= prescription_dose * 0.95)
    conformity_index = ptv_vol / ref_vol if ref_vol > 0 else 0
    
    oar_results = {}
    if oar_masks:
        for name, mask in oar_masks.items():
            oar_dose = dose_array[mask]
            if len(oar_dose) > 0:
                oar_results[name] = {
                    'mean': float(np.mean(oar_dose)),
                    'max': float(np.max(oar_dose)),
                    'd2cc': float(np.percentile(oar_dose, 98))
                }
    
    return {
        'coverage': float(coverage),
        'mean_dose': float(mean_dose),
        'max_dose': float(max_dose),
        'min_dose': float(min_dose),
        'homogeneity_index': float(homogeneity_index),
        'conformity_index': float(conformity_index),
        'oars': oar_results
    }


if __name__ == '__main__':
    patient_id = sys.argv[1] if len(sys.argv) > 1 else 'demo'
    n_particles = int(sys.argv[2]) if len(sys.argv) > 2 else 50000
    
    print(f"Running Monte Carlo dose calculation for patient {patient_id}")
    print(f"Particles: {n_particles}")
    
    patient_dir = get_patient_dir(patient_id)
    output_dir = get_output_dir(patient_id)
    
    density_path = output_dir / 'density.npy'
    spr_path = output_dir / 'stopping_power_ratio.npy'
    
    if density_path.exists():
        density = np.load(density_path)
    else:
        from density.assign import hu_to_density, load_ct_image
        ct, spacing = load_ct_image(patient_id)
        density = hu_to_density(ct)
    
    spr = None
    if spr_path.exists():
        spr = np.load(spr_path)
    
    engine = MonteCarloDoseEngine(density, spr, use_gpu=True)
    
    angles = [0, 90, 180, 270]
    weights = [1.0, 0.85, 0.92, 0.78]
    
    all_doses = []
    
    start_time = time.time()
    
    for i, (angle, weight) in enumerate(zip(angles, weights)):
        print(f"\nBeam {i+1}/{len(angles)}: {angle}°")
        beam_dose = engine.pencil_beam(angle, n_particles=n_particles // len(angles))
        all_doses.append(beam_dose * weight)
    
    total_dose = np.sum(all_doses, axis=0)
    
    elapsed = time.time() - start_time
    print(f"\nTotal simulation time: {elapsed:.2f}s")
    print(f"Backend: {engine.backend}")
    
    np.save(output_dir / 'dose.npy', total_dose)
    
    target_mask = np.zeros_like(density, dtype=bool)
    nx, ny, nz = density.shape
    cx, cy, cz = nx // 2, ny // 2, nz // 2
    r = 20
    xx, yy, zz = np.mgrid[0:nx, 0:ny, 0:nz]
    target_mask = ((xx - cx)**2 + (yy - cy)**2) < r*r
    target_mask &= (zz > cz - nz//6) & (zz < cz + nz//6)
    
    oar_masks = {}
    seg_dir = output_dir / 'segmentations'
    if seg_dir.exists():
        for np_file in seg_dir.glob('*.npy'):
            name = np_file.stem.replace('_', ' ')
            mask = np.load(np_file).astype(bool)
            if 'PTV' not in name:
                oar_masks[name] = mask
    
    metrics = calculate_metrics(total_dose, target_mask, oar_masks if oar_masks else None)
    
    dose_bins, dvh = calculate_dvh(total_dose, target_mask)
    
    metadata = {
        'patient_id': patient_id,
        'n_particles': n_particles,
        'elapsed_time': elapsed,
        'backend': engine.backend,
        'shape': list(total_dose.shape),
        'max_dose': float(np.max(total_dose)),
        'mean_dose': float(np.mean(total_dose)),
        'metrics': metrics,
        'dvh': {
            'dose_bins': dose_bins.tolist(),
            'target_volume': dvh.tolist()
        },
        'beams': [
            {'angle': int(a), 'weight': float(w)}
            for a, w in zip(angles, weights)
        ],
        'status': 'completed'
    }
    
    save_json(metadata, output_dir / 'dose_result.json')
    print(json.dumps({k: v for k, v in metrics.items() if k != 'oars'}, indent=2))
