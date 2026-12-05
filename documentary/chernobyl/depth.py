# Depth maps for the realistic shots (Depth-Anything-V2-Small, Apache-2.0). python depth.py MODEL_DIR img1.jpg img2.jpg ...  -> img_depth.png (white = near)
import sys, numpy as np, torch
from PIL import Image
from transformers import pipeline
torch.set_num_threads(2)
p = pipeline('depth-estimation', model=sys.argv[1], device='cpu')
for f in sys.argv[2:]:
    d = np.asarray(p(Image.open(f).convert('RGB'))['predicted_depth'].squeeze().float().numpy())
    d = (d - d.min()) / (d.max() - d.min() + 1e-6)
    Image.fromarray((d * 255).astype('uint8')).resize(Image.open(f).size, Image.BICUBIC).save(f.rsplit('.', 1)[0] + '_depth.png')
    print('depth', f, flush=True)
