import numpy as np
import sys
import json
from pathlib import Path
import time

sys.path.insert(0, str(Path(__file__).parent.parent))
from utils.helpers import save_json, get_patient_dir, get_output_dir, print_progress, load_image, generate_phantom_ct, generate_phantom_mri

try:
    import SimpleITK as sitk
    HAS_SIMPLEITK = True
except ImportError:
    HAS_SIMPLEITK = False
    print("Warning: SimpleITK not available, using numpy-based registration fallback")


def load_patient_images(patient_id, fixed_modality='ct', moving_modality='mri'):
    patient_dir = get_patient_dir(patient_id)
    
    fixed_path = None
    moving_path = None
    
    for ext in ['nii.gz', 'nii', 'dcm', 'npy']:
        candidate = patient_dir / f'{fixed_modality}.{ext}'
        if candidate.exists():
            fixed_path = candidate
            break
    
    for ext in ['nii.gz', 'nii', 'dcm', 'npy']:
        candidate = patient_dir / f'{moving_modality}.{ext}'
        if candidate.exists():
            moving_path = candidate
            break
    
    if not fixed_path:
        for p in sorted(patient_dir.iterdir()):
            if p.is_dir() and fixed_modality.upper() in p.name.upper():
                fixed_path = p
                break
            if p.suffix in ('.nii',) or p.name.endswith('.nii.gz'):
                if fixed_modality.upper() in p.name.upper():
                    fixed_path = p
                    break
    
    if not moving_path:
        for p in sorted(patient_dir.iterdir()):
            if p.is_dir() and moving_modality.upper() in p.name.upper():
                moving_path = p
                break
            if p.suffix in ('.nii',) or p.name.endswith('.nii.gz'):
                if moving_modality.upper() in p.name.upper():
                    moving_path = p
                    break
    
    fixed_spacing = None
    moving_spacing = None
    
    if fixed_path:
        print(f"Loading fixed image from: {fixed_path}")
        fixed, fixed_spacing, fixed_origin, fixed_dir = load_image(fixed_path)
    else:
        ct_npy = patient_dir / 'ct.npy'
        if ct_npy.exists():
            print(f"Loading CT from numpy: {ct_npy}")
            fixed = np.load(ct_npy).astype(np.float32)
            fixed_spacing = (1.0, 1.0, 3.0)
        else:
            print("No DICOM/NIfTI/numpy found, generating anatomically realistic phantom CT")
            fixed = generate_phantom_ct()
            fixed_spacing = (1.0, 1.0, 3.0)
            np.save(patient_dir / 'ct.npy', fixed)
    
    if moving_path:
        print(f"Loading moving image from: {moving_path}")
        moving, moving_spacing, moving_origin, moving_dir = load_image(moving_path)
    else:
        mri_npy = patient_dir / 'mri.npy'
        if mri_npy.exists():
            print(f"Loading MRI from numpy: {mri_npy}")
            moving = np.load(mri_npy).astype(np.float32)
            moving_spacing = (1.0, 1.0, 3.0)
        else:
            print("No DICOM/NIfTI/numpy found, generating anatomically realistic phantom MRI")
            moving = generate_phantom_mri(fixed.shape)
            moving_spacing = fixed_spacing or (1.0, 1.0, 3.0)
            np.save(patient_dir / 'mri.npy', moving)
    
    if fixed.shape != moving.shape:
        print(f"Shape mismatch: fixed={fixed.shape}, moving={moving.shape}. Resampling moving to fixed space.")
        moving = _resample_to_shape(moving, fixed.shape)
    
    return fixed, moving, fixed_spacing, moving_spacing


def _resample_to_shape(array, target_shape):
    from scipy.ndimage import zoom
    factors = [t / s for t, s in zip(target_shape, array.shape)]
    return zoom(array, factors, order=1).astype(np.float32)


def rigid_registration(fixed_array, moving_array, fixed_spacing=None, moving_spacing=None):
    if HAS_SIMPLEITK:
        return _sitk_rigid_registration(fixed_array, moving_array, fixed_spacing, moving_spacing)
    else:
        return _numpy_rigid_registration(fixed_array, moving_array)


def deformable_registration(fixed_array, moving_array, fixed_spacing=None, moving_spacing=None):
    if HAS_SIMPLEITK:
        return _sitk_bspline_registration(fixed_array, moving_array, fixed_spacing, moving_spacing)
    else:
        return _numpy_deformable_registration(fixed_array, moving_array)


def _sitk_rigid_registration(fixed_array, moving_array, fixed_spacing, moving_spacing):
    fixed = sitk.GetImageFromArray(fixed_array.transpose(2, 1, 0))
    moving = sitk.GetImageFromArray(moving_array.transpose(2, 1, 0))
    
    if fixed_spacing:
        fixed.SetSpacing(fixed_spacing[:3])
    else:
        fixed.SetSpacing((1.0, 1.0, 3.0))
    if moving_spacing:
        moving.SetSpacing(moving_spacing[:3])
    else:
        moving.SetSpacing((1.0, 1.0, 3.0))
    
    fixed = sitk.Cast(fixed, sitk.sitkFloat32)
    moving = sitk.Cast(moving, sitk.sitkFloat32)
    
    registration_method = sitk.ImageRegistrationMethod()
    registration_method.SetMetricAsMattesMutualInformation(numberOfHistogramBins=50)
    registration_method.SetMetricSamplingStrategy(registration_method.RANDOM)
    registration_method.SetMetricSamplingPercentage(0.01)
    registration_method.SetInterpolator(sitk.sitkLinear)
    
    registration_method.SetOptimizerAsGradientDescent(
        learningRate=1.0,
        numberOfIterations=200,
        convergenceMinimumValue=1e-6,
        convergenceWindowSize=10
    )
    registration_method.SetOptimizerScalesFromPhysicalShift()
    
    initial_transform = sitk.CenteredTransformInitializer(
        fixed, moving,
        sitk.Euler3DTransform(),
        sitk.CenteredTransformInitializerFilter.GEOMETRY
    )
    
    registration_method.SetInitialTransform(initial_transform, inPlace=False)
    registration_method.SetShrinkFactorsPerLevel(shrinkFactors=[4, 2, 1])
    registration_method.SetSmoothingSigmasPerLevel(smoothingSigmas=[2, 1, 0])
    registration_method.SmoothingSigmasAreSpecifiedInPhysicalUnitsOn()
    
    final_transform = registration_method.Execute(fixed, moving)
    
    resampler = sitk.ResampleImageFilter()
    resampler.SetReferenceImage(fixed)
    resampler.SetTransform(final_transform)
    resampler.SetInterpolator(sitk.sitkLinear)
    resampler.SetDefaultPixelValue(0)
    resampler.SetOutputPixelType(sitk.sitkFloat32)
    
    registered = resampler.Execute(moving)
    registered_array = sitk.GetArrayFromImage(registered).transpose(2, 1, 0)
    
    params = list(final_transform.GetParameters())
    return {
        'registered': registered_array,
        'transform_params': params,
        'final_metric': registration_method.GetMetricValue(),
        'optimization_iterations': registration_method.GetOptimizerIteration(),
        'converged': registration_method.GetOptimizerConvergenceValue() < 1e-6,
        'method': 'SimpleITK_Rigid'
    }


def _sitk_bspline_registration(fixed_array, moving_array, fixed_spacing, moving_spacing):
    fixed = sitk.GetImageFromArray(fixed_array.transpose(2, 1, 0))
    moving = sitk.GetImageFromArray(moving_array.transpose(2, 1, 0))
    
    if fixed_spacing:
        fixed.SetSpacing(fixed_spacing[:3])
    else:
        fixed.SetSpacing((1.0, 1.0, 3.0))
    if moving_spacing:
        moving.SetSpacing(moving_spacing[:3])
    else:
        moving.SetSpacing((1.0, 1.0, 3.0))
    
    fixed = sitk.Cast(fixed, sitk.sitkFloat32)
    moving = sitk.Cast(moving, sitk.sitkFloat32)
    
    rigid_result = _sitk_rigid_registration(fixed_array, moving_array, fixed_spacing, moving_spacing)
    print(f"Initial rigid alignment metric: {rigid_result['final_metric']:.4f}")
    
    registered_rigid = sitk.GetImageFromArray(rigid_result['registered'].transpose(2, 1, 0))
    registered_rigid.SetSpacing(fixed.GetSpacing())
    registered_rigid.SetOrigin(fixed.GetOrigin())
    registered_rigid = sitk.Cast(registered_rigid, sitk.sitkFloat32)
    
    registration_method = sitk.ImageRegistrationMethod()
    registration_method.SetMetricAsMattesMutualInformation(numberOfHistogramBins=50)
    registration_method.SetMetricSamplingStrategy(registration_method.RANDOM)
    registration_method.SetMetricSamplingPercentage(0.02)
    registration_method.SetInterpolator(sitk.sitkLinear)
    
    registration_method.SetOptimizerAsLBFGSB(
        gradientConvergenceTolerance=1e-5,
        numberOfIterations=150,
        maximumNumberOfCorrections=5,
        maximumNumberOfFunctionEvaluations=2000,
        costFunctionConvergenceFactor=1e7
    )
    
    transform_domain_mesh_size = [8] * fixed.GetDimension()
    initial_transform = sitk.BSplineTransformInitializer(
        fixed,
        transform_domain_mesh_size
    )
    
    registration_method.SetInitialTransform(initial_transform, inPlace=False)
    registration_method.SetShrinkFactorsPerLevel(shrinkFactors=[4, 2, 1])
    registration_method.SetSmoothingSigmasPerLevel(smoothingSigmas=[2, 1, 0])
    
    final_transform = registration_method.Execute(fixed, registered_rigid)
    
    resampler = sitk.ResampleImageFilter()
    resampler.SetReferenceImage(fixed)
    resampler.SetTransform(final_transform)
    resampler.SetInterpolator(sitk.sitkLinear)
    resampler.SetDefaultPixelValue(0)
    resampler.SetOutputPixelType(sitk.sitkFloat32)
    
    registered = resampler.Execute(registered_rigid)
    registered_array = sitk.GetArrayFromImage(registered).transpose(2, 1, 0)
    
    return {
        'registered': registered_array,
        'final_metric': registration_method.GetMetricValue(),
        'optimization_iterations': registration_method.GetOptimizerIteration(),
        'rigid_metric': rigid_result['final_metric'],
        'method': 'SimpleITK_BSpline'
    }


def _numpy_rigid_registration(fixed, moving):
    print("Running numpy-based rigid registration (fallback)...")
    best_corr = -np.inf
    best_dx, best_dy, best_dz = 0, 0, 0
    
    search_range = 5
    total = (2 * search_range + 1) ** 3
    count = 0
    
    for dz in range(-search_range, search_range + 1):
        for dy in range(-search_range, search_range + 1):
            for dx in range(-search_range, search_range + 1):
                moved = np.roll(moving, (dx, dy, dz), axis=(0, 1, 2))
                corr = np.corrcoef(fixed.flatten(), moved.flatten())[0, 1]
                if corr > best_corr:
                    best_corr = corr
                    best_dx, best_dy, best_dz = dx, dy, dz
                count += 1
                if count % 50 == 0:
                    print_progress(count, total, 'Rigid registration')
    
    registered = np.roll(moving, (best_dx, best_dy, best_dz), axis=(0, 1, 2))
    
    return {
        'registered': registered,
        'transform_params': [float(best_dx), float(best_dy), float(best_dz)],
        'final_metric': float(best_corr),
        'optimization_iterations': total,
        'method': 'Numpy_Rigid'
    }


def _numpy_deformable_registration(fixed, moving):
    print("Running numpy-based deformable registration (fallback)...")
    
    rigid_result = _numpy_rigid_registration(fixed, moving)
    registered = rigid_result['registered'].copy()
    
    block_size = 16
    nx = fixed.shape[0] // block_size
    ny = fixed.shape[1] // block_size
    nz = fixed.shape[2] // block_size
    
    total_blocks = nx * ny * nz
    count = 0
    
    for bz in range(nz):
        for by in range(ny):
            for bx in range(nx):
                x0, x1 = bx * block_size, (bx + 1) * block_size
                y0, y1 = by * block_size, (by + 1) * block_size
                z0, z1 = bz * block_size, (bz + 1) * block_size
                
                fixed_block = fixed[x0:x1, y0:y1, z0:z1]
                moving_block = registered[x0:x1, y0:y1, z0:z1]
                
                best_corr = np.corrcoef(fixed_block.flatten(), moving_block.flatten())[0, 1]
                best_dx, best_dy, best_dz = 0, 0, 0
                
                for dx in [-1, 0, 1]:
                    for dy in [-1, 0, 1]:
                        for dz in [-1, 0, 1]:
                            if dx == 0 and dy == 0 and dz == 0:
                                continue
                            moved = np.roll(moving_block, (dx, dy, dz), axis=(0, 1, 2))
                            corr = np.corrcoef(fixed_block.flatten(), moved.flatten())[0, 1]
                            if corr > best_corr:
                                best_corr = corr
                                best_dx, best_dy, best_dz = dx, dy, dz
                
                if best_dx != 0 or best_dy != 0 or best_dz != 0:
                    registered[x0:x1, y0:y1, z0:z1] = np.roll(
                        moving_block, (best_dx, best_dy, best_dz), axis=(0, 1, 2)
                    )
                
                count += 1
                if count % 50 == 0:
                    print_progress(count, total_blocks, 'Deformable registration')
    
    print_progress(total_blocks, total_blocks, 'Deformable registration')
    
    return {
        'registered': registered,
        'transform_params': rigid_result['transform_params'],
        'final_metric': float(np.corrcoef(fixed.flatten(), registered.flatten())[0, 1]),
        'optimization_iterations': total_blocks,
        'method': 'Numpy_Deformable'
    }


if __name__ == '__main__':
    patient_id = sys.argv[1] if len(sys.argv) > 1 else 'demo'
    reg_type = sys.argv[2] if len(sys.argv) > 2 else 'rigid'
    
    print(f"Running {reg_type} registration for patient {patient_id}")
    
    output_dir = get_output_dir(patient_id)
    
    fixed, moving, fixed_spacing, moving_spacing = load_patient_images(patient_id)
    
    print(f"Fixed image shape: {fixed.shape}, spacing: {fixed_spacing}")
    print(f"Moving image shape: {moving.shape}, spacing: {moving_spacing}")
    print(f"Fixed HU range: [{fixed.min():.1f}, {fixed.max():.1f}]")
    print(f"Moving value range: [{moving.min():.1f}, {moving.max():.1f}]")
    
    start_time = time.time()
    
    if reg_type == 'deformable':
        result = deformable_registration(fixed, moving, fixed_spacing, moving_spacing)
    else:
        result = rigid_registration(fixed, moving, fixed_spacing, moving_spacing)
    
    elapsed = time.time() - start_time
    print(f"\nRegistration completed in {elapsed:.2f}s")
    print(f"Final metric: {result['final_metric']:.4f}")
    print(f"Method: {result.get('method', 'unknown')}")
    
    np.save(output_dir / 'registered.npy', result['registered'])
    
    metadata = {
        'type': reg_type,
        'patient_id': patient_id,
        'elapsed_time': elapsed,
        'final_metric': result['final_metric'],
        'iterations': result['optimization_iterations'],
        'shape': list(result['registered'].shape),
        'method': result.get('method', 'unknown'),
        'fixed_spacing': list(fixed_spacing) if fixed_spacing else None,
        'moving_spacing': list(moving_spacing) if moving_spacing else None,
        'status': 'completed'
    }
    save_json(metadata, output_dir / 'registration_result.json')
    print(json.dumps(metadata, indent=2))
