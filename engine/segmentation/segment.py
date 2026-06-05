import numpy as np
import sys
import json
from pathlib import Path
import time

sys.path.insert(0, str(Path(__file__).parent.parent))
from utils.helpers import save_json, get_patient_dir, get_output_dir, print_progress, load_image, generate_phantom_ct

try:
    import torch
    import torch.nn as nn
    HAS_TORCH = True
except ImportError:
    HAS_TORCH = False
    print("Warning: PyTorch not available, using classical segmentation")

ORGAN_NAMES = {
    0: 'Background',
    1: 'PTV 7000',
    2: 'PTV 6000',
    3: 'Spinal Cord',
    4: 'Heart',
    5: 'Lung L',
    6: 'Lung R',
    7: 'Esophagus',
}

NNUNET_ORGAN_MAP = {
    1: 'Liver',
    2: 'Lung R',
    3: 'Lung L',
    4: 'Heart',
    5: 'Spinal Cord',
    6: 'Esophagus',
    7: 'PTV 7000',
    8: 'PTV 6000',
}


class UNet3D(nn.Module):
    def __init__(self, in_channels=1, n_classes=8, base_filters=16):
        super().__init__()
        
        def conv3d_block(in_c, out_c):
            return nn.Sequential(
                nn.Conv3d(in_c, out_c, 3, padding=1),
                nn.BatchNorm3d(out_c),
                nn.ReLU(inplace=True),
                nn.Conv3d(out_c, out_c, 3, padding=1),
                nn.BatchNorm3d(out_c),
                nn.ReLU(inplace=True)
            )
        
        self.enc1 = conv3d_block(in_channels, base_filters)
        self.enc2 = conv3d_block(base_filters, base_filters * 2)
        self.enc3 = conv3d_block(base_filters * 2, base_filters * 4)
        
        self.pool = nn.MaxPool3d(2)
        
        self.up2 = nn.ConvTranspose3d(base_filters * 4, base_filters * 2, 2, stride=2)
        self.dec2 = conv3d_block(base_filters * 4, base_filters * 2)
        self.up1 = nn.ConvTranspose3d(base_filters * 2, base_filters, 2, stride=2)
        self.dec1 = conv3d_block(base_filters * 2, base_filters)
        
        self.out_conv = nn.Conv3d(base_filters, n_classes, 1)
    
    def forward(self, x):
        e1 = self.enc1(x)
        e2 = self.enc2(self.pool(e1))
        e3 = self.enc3(self.pool(e2))
        
        d2 = self.up2(e3)
        d2 = torch.cat([d2[:, :, :e2.shape[2], :e2.shape[3], :e2.shape[4]], e2], dim=1)
        d2 = self.dec2(d2)
        
        d1 = self.up1(d2)
        d1 = torch.cat([d1[:, :, :e1.shape[2], :e1.shape[3], :e1.shape[4]], e1], dim=1)
        d1 = self.dec1(d1)
        
        return self.out_conv(d1)


def _try_load_nnunet(ct_array, patient_dir):
    model_dir = patient_dir / 'nnunet_model'
    if not model_dir.exists():
        model_dir = Path('data/nnunet_model')
    
    checkpoint = None
    for ckpt_name in ['model_best.pth', 'model_final.pth', 'checkpoint.pth']:
        ckpt_path = model_dir / ckpt_name
        if ckpt_path.exists():
            checkpoint = ckpt_path
            break
    
    if checkpoint is None:
        try:
            from nnunetv2.inference.predict_from_raw_data import nnUNetPredictor
            return _run_nnunet_v2(ct_array, patient_dir)
        except ImportError:
            pass
        return None
    
    print(f"Loading pretrained segmentation model from: {checkpoint}")
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    
    model = UNet3D(in_channels=1, n_classes=len(ORGAN_NAMES), base_filters=16)
    state_dict = torch.load(checkpoint, map_location=device, weights_only=True)
    model.load_state_dict(state_dict)
    model.to(device)
    model.eval()
    
    return _run_model_inference(model, ct_array, device)


def _run_nnunet_v2(ct_array, patient_dir):
    try:
        import nnunetv2
        print("Found nnUNetv2, attempting inference...")
        
        input_dir = patient_dir / 'nnunet_input'
        input_dir.mkdir(parents=True, exist_ok=True)
        output_dir = patient_dir / 'nnunet_output'
        output_dir.mkdir(parents=True, exist_ok=True)
        
        import SimpleITK as sitk
        img = sitk.GetImageFromArray(ct_array.transpose(2, 1, 0))
        img.SetSpacing((1.0, 1.0, 3.0))
        sitk.WriteImage(img, str(input_dir / 'ct_0000.nii.gz'))
        
        from nnunetv2.inference.predict_from_raw_data import nnUNetPredictor
        predictor = nnUNetPredictor(
            tile_step_size=0.5,
            use_gaussian=True,
            use_mirroring=True,
            perform_everything_on_device=True,
            device=torch.device('cuda' if torch.cuda.is_available() else 'cpu'),
            verbose=False,
            allow_tqdm=False
        )
        predictor.initialize_from_trained_model_folder(
            'data/nnunet_model/Dataset001_ThoracicOAR/nnUNetTrainer__nnUNetPlans__3d_fullres',
            use_folds=('all',),
            checkpoint_name='checkpoint_final.pth',
        )
        predictor.predict_from_files_to_files(
            list(input_dir.glob('*.nii.gz')),
            output_dir
        )
        
        result = sitk.ReadImage(str(output_dir / 'ct.nii.gz'))
        seg_array = sitk.GetArrayFromImage(result).transpose(2, 1, 0)
        return seg_array.astype(np.uint8)
    except Exception as e:
        print(f"nnUNet inference failed: {e}")
        return None


def _run_model_inference(model, ct_array, device):
    target_shape = ct_array.shape
    
    d, h, w = target_shape[2], target_shape[0], target_shape[1]
    d_pad = (16 - d % 16) % 16
    h_pad = (16 - h % 16) % 16
    w_pad = (16 - w % 16) % 16
    
    ct_padded = np.pad(ct_array, ((0, h_pad), (0, w_pad), (0, d_pad)), mode='constant', constant_values=-1024)
    
    tensor = torch.tensor(ct_padded, dtype=torch.float32, device=device)
    tensor = (tensor - tensor.mean()) / (tensor.std() + 1e-8)
    tensor = tensor.unsqueeze(0).unsqueeze(0)
    
    print("Running 3D U-Net inference...")
    with torch.no_grad():
        output = model(tensor)
        pred = output.argmax(dim=1).squeeze().cpu().numpy()
    
    seg = pred[:h, :w, :d]
    return seg.astype(np.uint8)


def _train_lightweight_model(ct_array, seg_array, patient_dir):
    if not HAS_TORCH:
        return None
    
    print("Training lightweight 3D U-Net on CT data...")
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    
    model = UNet3D(in_channels=1, n_classes=len(ORGAN_NAMES), base_filters=8).to(device)
    
    gt = _hu_based_segmentation(ct_array)
    
    d, h, w = ct_array.shape[2], ct_array.shape[0], ct_array.shape[1]
    d_pad = (16 - d % 16) % 16
    h_pad = (16 - h % 16) % 16
    w_pad = (16 - w % 16) % 16
    
    ct_padded = np.pad(ct_array, ((0, h_pad), (0, w_pad), (0, d_pad)), mode='constant', constant_values=-1024)
    gt_padded = np.pad(gt, ((0, h_pad), (0, w_pad), (0, d_pad)), mode='constant', constant_values=0)
    
    ct_tensor = torch.tensor(ct_padded, dtype=torch.float32, device=device)
    ct_tensor = (ct_tensor - ct_tensor.mean()) / (ct_tensor.std() + 1e-8)
    ct_tensor = ct_tensor.unsqueeze(0).unsqueeze(0)
    
    gt_tensor = torch.tensor(gt_padded, dtype=torch.long, device=device).unsqueeze(0)
    
    optimizer = torch.optim.Adam(model.parameters(), lr=1e-3)
    criterion = nn.CrossEntropyLoss()
    
    model.train()
    for epoch in range(20):
        optimizer.zero_grad()
        output = model(ct_tensor)
        loss = criterion(output, gt_tensor)
        loss.backward()
        optimizer.step()
        if (epoch + 1) % 5 == 0:
            print(f"  Epoch {epoch+1}/20, loss={loss.item():.4f}")
    
    model.eval()
    model_dir = patient_dir / 'nnunet_model'
    model_dir.mkdir(parents=True, exist_ok=True)
    torch.save(model.state_dict(), model_dir / 'model_best.pth')
    print(f"Model saved to {model_dir / 'model_best.pth'}")
    
    return model


def _hu_based_segmentation(ct_image):
    h, w, d = ct_image.shape
    seg = np.zeros_like(ct_image, dtype=np.uint8)
    
    cx, cy, cz = h // 2, w // 2, d // 2
    
    body_mask = ct_image > -500
    seg[body_mask] = 3
    
    lung_mask = (ct_image < -500) & (ct_image > -950)
    seg[lung_mask] = 0
    
    mid_col = w // 2
    left_lung_mask = lung_mask.copy()
    left_lung_mask[:, mid_col:, :] = False
    seg[left_lung_mask] = 5
    
    right_lung_mask = lung_mask.copy()
    right_lung_mask[:, :mid_col, :] = False
    seg[right_lung_mask] = 6
    
    spine_col = cy
    for z in range(d):
        col = body_mask[:, spine_col, z]
        if np.any(col):
            bone_region = (ct_image[:, spine_col, z] > 150) & col
            seg[:, spine_col, z][bone_region] = 0
    
    heart_region = (ct_image > 20) & (ct_image < 80) & body_mask
    z_mid = d // 2
    for z in range(max(0, z_mid - d // 5), min(d, z_mid + d // 5)):
        col = heart_region[:, :, z]
        if np.sum(col) > 100:
            from scipy.ndimage import label, binary_fill_holes
            filled = binary_fill_holes(col)
            seg[:, :, z][filled] = 4
    
    ptv_region = (ct_image > 30) & (ct_image < 80) & body_mask
    z_lo = max(0, cz - d // 6)
    z_hi = min(d, cz + d // 6)
    ptv_subvol = ptv_region[:, :, z_lo:z_hi]
    
    from scipy.ndimage import label, binary_dilation
    if np.any(ptv_subvol):
        labeled, n_features = label(ptv_subvol)
        if n_features > 0:
            sizes = np.bincount(labeled.ravel())[1:]
            if len(sizes) > 0:
                largest = np.argmax(sizes) + 1
                ptv_final = labeled == largest
                seg[:, :, z_lo:z_hi][ptv_final] = 1
                
                dilated = binary_dilation(ptv_final, iterations=3)
                outer_shell = dilated & ~ptv_final
                seg[:, :, z_lo:z_hi][outer_shell] = 2
    
    esophagus_region = (ct_image > -50) & (ct_image < 50) & body_mask & ~lung_mask
    for z in range(d):
        col = esophagus_region[:, :, z]
        if np.sum(col) > 10:
            coords = np.argwhere(col)
            for c in coords:
                dist = np.sqrt((c[0] - cx) ** 2 + (c[1] - cy) ** 2)
                if dist < h // 4:
                    seg[c[0], c[1], z] = 7
    
    return seg


def segment_organs(ct_image, patient_dir=None, use_nnunet=True):
    if patient_dir is None:
        patient_dir = Path('data/patients/demo')
    
    segmentations = {}
    
    if use_nnunet and HAS_TORCH:
        seg_array = _try_load_nnunet(ct_image, patient_dir)
        
        if seg_array is None:
            print("No pretrained model found, training lightweight 3D U-Net...")
            model = _train_lightweight_model(ct_image, None, patient_dir)
            if model is not None:
                device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
                seg_array = _run_model_inference(model, ct_image, device)
            else:
                seg_array = _hu_based_segmentation(ct_image)
        
        for organ_id, organ_name in ORGAN_NAMES.items():
            if organ_id == 0:
                continue
            mask = (seg_array == organ_id).astype(np.uint8)
            if np.sum(mask) > 0:
                segmentations[organ_name] = mask
    else:
        seg_array = _hu_based_segmentation(ct_image)
        for organ_id, organ_name in ORGAN_NAMES.items():
            if organ_id == 0:
                continue
            mask = (seg_array == organ_id).astype(np.uint8)
            if np.sum(mask) > 0:
                segmentations[organ_name] = mask
    
    return segmentations


def calculate_volumes(segmentations, spacing=(1.0, 1.0, 3.0)):
    voxel_volume = spacing[0] * spacing[1] * spacing[2]
    
    volumes = {}
    for name, mask in segmentations.items():
        volumes[name] = {
            'voxels': int(np.sum(mask)),
            'volume_cc': float(np.sum(mask) * voxel_volume / 1000.0)
        }
    
    return volumes


if __name__ == '__main__':
    patient_id = sys.argv[1] if len(sys.argv) > 1 else 'demo'
    
    print(f"Running organ segmentation for patient {patient_id}")
    
    patient_dir = get_patient_dir(patient_id)
    output_dir = get_output_dir(patient_id)
    
    ct_path = patient_dir / 'ct.npy'
    ct_nii = patient_dir / 'ct.nii.gz'
    ct_nii2 = patient_dir / 'ct.nii'
    
    if ct_nii.exists() or ct_nii2.exists():
        ct, spacing, origin, direction = load_image(ct_nii if ct_nii.exists() else ct_nii2)
        print(f"Loaded CT from NIfTI, shape={ct.shape}, spacing={spacing}")
    elif ct_path.exists():
        ct = np.load(ct_path).astype(np.float32)
        spacing = (1.0, 1.0, 3.0)
        print(f"Loaded CT from numpy, shape={ct.shape}")
    else:
        from utils.helpers import generate_phantom_ct
        ct = generate_phantom_ct()
        spacing = (1.0, 1.0, 3.0)
        np.save(ct_path, ct)
        print(f"Generated phantom CT, shape={ct.shape}")
    
    start_time = time.time()
    
    segmentations = segment_organs(ct, patient_dir, use_nnunet=True)
    volumes = calculate_volumes(segmentations, spacing)
    
    elapsed = time.time() - start_time
    print(f"\nSegmentation completed in {elapsed:.2f}s")
    print("\nOrgan volumes:")
    for name, vol in volumes.items():
        print(f"  {name}: {vol['volume_cc']:.1f} cc ({vol['voxels']} voxels)")
    
    seg_dir = output_dir / 'segmentations'
    seg_dir.mkdir(exist_ok=True)
    
    for name, mask in segmentations.items():
        np.save(seg_dir / f"{name.replace(' ', '_')}.npy", mask)
    
    metadata = {
        'patient_id': patient_id,
        'elapsed_time': elapsed,
        'organs': list(segmentations.keys()),
        'volumes': volumes,
        'shape': list(ct.shape),
        'spacing': list(spacing),
        'status': 'completed'
    }
    save_json(metadata, output_dir / 'segmentation_result.json')
    print(json.dumps(metadata, indent=2))
