import numpy as np
import sys
import json
from pathlib import Path
import time

sys.path.insert(0, str(Path(__file__).parent.parent))
from utils.helpers import save_json, get_patient_dir, get_output_dir, load_image, generate_phantom_ct

HU_TO_DENSITY_TABLE = [
    (-1024, 0.001),
    (-1000, 0.001),
    (-900, 0.033),
    (-800, 0.093),
    (-700, 0.170),
    (-600, 0.261),
    (-500, 0.362),
    (-400, 0.470),
    (-300, 0.582),
    (-200, 0.697),
    (-100, 0.813),
    (-50, 0.873),
    (0, 0.933),
    (10, 0.944),
    (20, 0.954),
    (30, 0.965),
    (40, 0.976),
    (50, 0.986),
    (60, 0.997),
    (70, 1.008),
    (80, 1.018),
    (90, 1.029),
    (100, 1.040),
    (150, 1.074),
    (200, 1.101),
    (250, 1.127),
    (300, 1.146),
    (400, 1.188),
    (500, 1.210),
    (600, 1.229),
    (700, 1.247),
    (800, 1.263),
    (900, 1.278),
    (1000, 1.291),
    (1200, 1.316),
    (1400, 1.337),
    (1600, 1.357),
    (1800, 1.374),
    (2000, 1.389),
    (2500, 1.421),
    (3000, 1.445),
]

HU_VALUES = np.array([p[0] for p in HU_TO_DENSITY_TABLE])
DENSITY_VALUES = np.array([p[1] for p in HU_TO_DENSITY_TABLE])

ELECTRON_DENSITY_TABLE = [
    (-1024, 0.0),
    (-1000, 3.3e20),
    (-800, 3.0e21),
    (-600, 8.5e21),
    (-400, 1.5e22),
    (-200, 2.3e22),
    (0, 3.1e22),
    (20, 3.2e22),
    (40, 3.3e22),
    (100, 3.5e22),
    (300, 3.7e22),
    (600, 4.0e22),
    (1000, 4.3e22),
    (1500, 4.5e22),
    (3000, 4.8e22),
]

ED_HU = np.array([p[0] for p in ELECTRON_DENSITY_TABLE])
ED_VALUES = np.array([p[1] for p in ELECTRON_DENSITY_TABLE])

STOPPING_POWER_RATIO_TABLE = [
    (-1024, 0.0),
    (-1000, 0.265),
    (-800, 0.650),
    (-600, 0.914),
    (-400, 1.018),
    (-200, 1.078),
    (0, 1.117),
    (20, 1.123),
    (40, 1.128),
    (100, 1.141),
    (300, 1.171),
    (600, 1.205),
    (1000, 1.240),
    (1500, 1.265),
    (3000, 1.303),
]

SPR_HU = np.array([p[0] for p in STOPPING_POWER_RATIO_TABLE])
SPR_VALUES = np.array([p[1] for p in STOPPING_POWER_RATIO_TABLE])


def hu_to_density(hu_array):
    density_array = np.interp(hu_array, HU_VALUES, DENSITY_VALUES)
    return density_array.astype(np.float32)


def hu_to_electron_density(hu_array):
    ed_array = np.interp(hu_array, ED_HU, ED_VALUES)
    return ed_array.astype(np.float64)


def hu_to_stopping_power_ratio(hu_array):
    spr_array = np.interp(hu_array, SPR_HU, SPR_VALUES)
    return spr_array.astype(np.float32)


def classify_tissue(hu_array):
    tissue = np.zeros_like(hu_array, dtype=np.uint8)
    tissue[hu_array < -700] = 1
    tissue[(hu_array >= -700) & (hu_array < -200)] = 2
    tissue[(hu_array >= -200) & (hu_array < 50)] = 3
    tissue[(hu_array >= 50) & (hu_array < 100)] = 4
    tissue[hu_array >= 100] = 5
    return tissue


TISSUE_NAMES = {
    0: 'Unknown',
    1: 'Air',
    2: 'Lung',
    3: 'Soft tissue',
    4: 'Muscle',
    5: 'Bone',
}

TISSUE_DENSITY_RANGE = {
    'Air': (-1024, -700),
    'Lung': (-700, -200),
    'Soft tissue': (-200, 50),
    'Muscle': (50, 100),
    'Bone': (100, 3071),
}


def analyze_density_distribution(density_array, hu_array):
    stats = {
        'mean': float(np.mean(density_array)),
        'std': float(np.std(density_array)),
        'min': float(np.min(density_array)),
        'max': float(np.max(density_array)),
        'median': float(np.median(density_array)),
        'hu_mean': float(np.mean(hu_array)),
        'hu_std': float(np.std(hu_array)),
        'hu_min': float(np.min(hu_array)),
        'hu_max': float(np.max(hu_array)),
    }
    
    tissue_counts = {}
    tissue = classify_tissue(hu_array)
    for t in np.unique(tissue):
        tissue_counts[TISSUE_NAMES[t]] = int(np.sum(tissue == t))
    
    return stats, tissue_counts


def load_ct_image(patient_id):
    patient_dir = get_patient_dir(patient_id)
    
    for name in ['ct.nii.gz', 'ct.nii', 'CT.nii.gz', 'CT.nii']:
        p = patient_dir / name
        if p.exists():
            print(f"Loading CT from NIfTI: {p}")
            arr, spacing, origin, direction = load_image(p)
            return arr, spacing
    
    for dcm_dir in [patient_dir / 'CT', patient_dir / 'DICOM']:
        if dcm_dir.exists() and dcm_dir.is_dir():
            print(f"Loading CT from DICOM series: {dcm_dir}")
            arr, spacing, origin, direction = load_image(dcm_dir)
            return arr, spacing
    
    ct_npy = patient_dir / 'ct.npy'
    if ct_npy.exists():
        print(f"Loading CT from numpy: {ct_npy}")
        ct = np.load(ct_npy).astype(np.float32)
        return ct, (1.0, 1.0, 3.0)
    
    print("No real CT image found, generating anatomically realistic phantom")
    ct = generate_phantom_ct()
    np.save(ct_npy, ct)
    return ct, (1.0, 1.0, 3.0)


if __name__ == '__main__':
    patient_id = sys.argv[1] if len(sys.argv) > 1 else 'demo'
    
    print(f"Running density assignment for patient {patient_id}")
    
    output_dir = get_output_dir(patient_id)
    
    ct, spacing = load_ct_image(patient_id)
    print(f"CT image shape: {ct.shape}, spacing: {spacing}")
    print(f"HU value range: [{ct.min():.1f}, {ct.max():.1f}]")
    print(f"HU mean: {ct.mean():.1f}, std: {ct.std():.1f}")
    
    start_time = time.time()
    
    density = hu_to_density(ct)
    electron_density = hu_to_electron_density(ct)
    spr = hu_to_stopping_power_ratio(ct)
    tissue = classify_tissue(ct)
    stats, tissue_counts = analyze_density_distribution(density, ct)
    
    elapsed = time.time() - start_time
    print(f"\nDensity assignment completed in {elapsed:.2f}s")
    print(f"Density range: {stats['min']:.3f} - {stats['max']:.3f} g/cm3")
    print(f"Mean density: {stats['mean']:.3f} g/cm3")
    print(f"Electron density range: [{electron_density.min():.2e}, {electron_density.max():.2e}]")
    print(f"Stopping power ratio range: [{spr.min():.3f}, {spr.max():.3f}]")
    print("\nTissue distribution:")
    for name, count in tissue_counts.items():
        percent = 100 * count / density.size
        print(f"  {name}: {count} voxels ({percent:.1f}%)")
    
    np.save(output_dir / 'density.npy', density)
    np.save(output_dir / 'tissue.npy', tissue)
    np.save(output_dir / 'electron_density.npy', electron_density)
    np.save(output_dir / 'stopping_power_ratio.npy', spr)
    
    metadata = {
        'patient_id': patient_id,
        'elapsed_time': elapsed,
        'density_stats': stats,
        'tissue_counts': tissue_counts,
        'shape': list(density.shape),
        'spacing': list(spacing),
        'hu_range': [float(ct.min()), float(ct.max())],
        'status': 'completed'
    }
    save_json(metadata, output_dir / 'density_result.json')
    print(json.dumps(metadata, indent=2))
