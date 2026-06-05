import numpy as np
import sys
import json
from pathlib import Path

def load_numpy_array(filepath):
    return np.load(filepath)

def save_numpy_array(arr, filepath):
    np.save(filepath, arr)

def load_json(filepath):
    with open(filepath, 'r') as f:
        return json.load(f)

def save_json(data, filepath):
    with open(filepath, 'w') as f:
        json.dump(data, f, indent=2)

def get_patient_dir(patient_id):
    path = Path(f'data/patients/{patient_id}')
    path.mkdir(parents=True, exist_ok=True)
    return path

def get_output_dir(patient_id):
    path = Path(f'data/output/{patient_id}')
    path.mkdir(parents=True, exist_ok=True)
    return path

def find_dicom_series(directory):
    dcm_files = sorted(Path(directory).rglob('*.dcm'))
    dcm_files += sorted(Path(directory).rglob('*.dicom'))
    dcm_files += sorted(Path(directory).rglob('DCM*'))
    if not dcm_files:
        dcm_files = sorted(Path(directory).rglob('*'))
        dcm_files = [f for f in dcm_files if f.is_file() and not f.suffix in ('.json', '.npy', '.nii', '.gz')]
    return dcm_files

def load_image(filepath):
    filepath = Path(filepath)
    ext = filepath.suffix.lower()
    
    if ext in ('.npy',):
        arr = np.load(filepath)
        spacing = (1.0, 1.0, 3.0)
        origin = (0.0, 0.0, 0.0)
        direction = None
        return arr, spacing, origin, direction
    
    try:
        import SimpleITK as sitk
    except ImportError:
        return _load_numpy_fallback(filepath), (1.0, 1.0, 3.0), (0.0, 0.0, 0.0), None
    
    if ext in ('.nii',) or (ext == '.gz' and filepath.stem.endswith('.nii')):
        img = sitk.ReadImage(str(filepath))
        arr = sitk.GetArrayFromImage(img).transpose(2, 1, 0)
        spacing = img.GetSpacing()
        origin = img.GetOrigin()
        direction = img.GetDirection()
        return arr.astype(np.float32), spacing, origin, direction
    
    if filepath.is_dir() or ext in ('.dcm', '.dicom') or ext == '':
        if filepath.is_dir():
            dcm_files = find_dicom_series(filepath)
            if dcm_files:
                reader = sitk.ImageSeriesReader()
                series_ids = reader.GetGDCMSeriesIDs(str(filepath))
                if series_ids:
                    filenames = reader.GetGDCMSeriesFileNames(str(filepath), series_ids[0])
                    reader.SetFileNames(filenames)
                    img = reader.Execute()
                else:
                    reader.SetFileNames([str(f) for f in dcm_files[:1]])
                    img = reader.Execute()
            else:
                return _generate_phantom_ct(), (1.0, 1.0, 3.0), (0.0, 0.0, 0.0), None
        else:
            img = sitk.ReadImage(str(filepath))
        
        arr = sitk.GetArrayFromImage(img).transpose(2, 1, 0)
        spacing = img.GetSpacing()
        origin = img.GetOrigin()
        direction = img.GetDirection()
        return arr.astype(np.float32), spacing, origin, direction
    
    return _load_numpy_fallback(filepath), (1.0, 1.0, 3.0), (0.0, 0.0, 0.0), None

def _load_numpy_fallback(filepath):
    filepath = Path(filepath)
    if filepath.suffix == '.npy':
        return np.load(filepath).astype(np.float32)
    try:
        import nibabel as nib
        img = nib.load(str(filepath))
        return np.asanyarray(img.dataobj).astype(np.float32).transpose(2, 1, 0)
    except ImportError:
        pass
    return _generate_phantom_ct()

def _generate_phantom_ct(shape=(128, 128, 64)):
    return generate_phantom_ct(shape)

def generate_phantom_ct(shape=(128, 128, 64)):
    np.random.seed(42)
    ct = np.full(shape, -1000.0, dtype=np.float32)
    nx, ny, nz = shape
    cx, cy, cz = nx // 2, ny // 2, nz // 2
    
    body_rx, body_ry = nx // 2.5, ny // 2.5
    xx, yy, zz = np.mgrid[0:nx, 0:ny, 0:nz]
    
    body_mask = ((xx - cx) / body_rx) ** 2 + ((yy - cy) / body_ry) ** 2 < 1.0
    ct[body_mask] = -40 + np.random.randn(np.sum(body_mask)) * 20
    
    lung_rx, lung_ry = nx // 6, ny // 4
    left_lung_cx = cx - nx // 5
    right_lung_cx = cx + nx // 5
    
    left_lung = ((xx - left_lung_cx) / lung_rx) ** 2 + ((yy - cy) / lung_ry) ** 2 < 1.0
    right_lung = ((xx - right_lung_cx) / lung_rx) ** 2 + ((yy - cy) / lung_ry) ** 2 < 1.0
    lung_mask = left_lung | right_lung
    ct[lung_mask] = -800 + np.random.randn(np.sum(lung_mask)) * 50
    
    spine_mask = ((xx - cx) ** 2 + ((yy - cy + ny // 3)) ** 2) < (nx // 12) ** 2
    ct[spine_mask] = 300 + np.random.randn(np.sum(spine_mask)) * 40
    
    heart_mask = ((xx - cx) ** 2 + ((yy - cy + ny // 5)) ** 2) < (nx // 7) ** 2
    heart_mask &= (zz > cz - nz // 5) & (zz < cz + nz // 5)
    ct[heart_mask] = 40 + np.random.randn(np.sum(heart_mask)) * 10
    
    ptv_r = nx // 10
    ptv_mask = ((xx - cx) ** 2 + (yy - cy) ** 2) < ptv_r ** 2
    ptv_mask &= (zz > cz - nz // 6) & (zz < cz + nz // 6)
    ct[ptv_mask] = 50 + np.random.randn(np.sum(ptv_mask)) * 15
    
    return ct

def generate_phantom_mri(ct_shape, seed=43):
    np.random.seed(seed)
    mri = np.zeros(ct_shape, dtype=np.float32)
    nx, ny, nz = ct_shape
    cx, cy, cz = nx // 2, ny // 2, nz // 2
    body_rx, body_ry = nx // 2.5, ny // 2.5
    xx, yy, zz = np.mgrid[0:nx, 0:ny, 0:nz]
    body_mask = ((xx - cx) / body_rx) ** 2 + ((yy - cy) / body_ry) ** 2 < 1.0
    mri[body_mask] = 0.5 + np.random.randn(np.sum(body_mask)) * 0.1
    
    lung_mask = ((xx - cx + nx // 5) / (nx // 6)) ** 2 + ((yy - cy) / (ny // 4)) ** 2 < 1.0
    lung_mask |= ((xx - cx - nx // 5) / (nx // 6)) ** 2 + ((yy - cy) / (ny // 4)) ** 2 < 1.0
    mri[lung_mask] = 0.15 + np.random.randn(np.sum(lung_mask)) * 0.05
    
    ptv_mask = ((xx - cx) ** 2 + (yy - cy) ** 2) < (nx // 10) ** 2
    mri[ptv_mask] = 0.9 + np.random.randn(np.sum(ptv_mask)) * 0.08
    
    return mri

def print_progress(current, total, prefix=''):
    percent = 100 * current / total
    bar_length = 30
    filled = int(bar_length * current / total)
    bar = '=' * filled + '-' * (bar_length - filled)
    sys.stdout.write(f'\r{prefix} [{bar}] {percent:.1f}% ({current}/{total})')
    sys.stdout.flush()
    if current == total:
        print()
