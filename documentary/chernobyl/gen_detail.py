# High-detail stills (owner, Dec 2026: "make more details to the images"): RealVisXL V4 Lightning base at 1344x768,
# then a hires-fix pass: Lanczos upscale to 1792x1024 (samples used 2016x1152) + img2img (strength ~0.4) that redraws fine texture and small details.
#   python gen_detail.py jobs.json   (jobs: [{"out", "prompt", "seed", "neg"}]; run from the folder holding hf/realvis)
import torch, time, sys, json, os
from diffusers import StableDiffusionXLPipeline, StableDiffusionXLImg2ImgPipeline, DPMSolverMultistepScheduler
from PIL import Image
torch.set_num_threads(4)
p = StableDiffusionXLPipeline.from_pretrained("hf/realvis", torch_dtype=torch.bfloat16, variant="fp16")
p.scheduler = DPMSolverMultistepScheduler.from_config(p.scheduler.config, use_karras_sigmas=True, algorithm_type="sde-dpmsolver++")
r = StableDiffusionXLImg2ImgPipeline(**p.components)
p.vae.enable_tiling()   # keeps the 2016x1152 decode within memory while scenes render alongside
DET = ', intricate details, sharp focus, fine texture, rich detailed background, depth of field layers'
jobs = json.load(open(sys.argv[1]))
for j in jobs:
    if os.path.exists(j['out']): continue
    t = time.time(); g = torch.Generator().manual_seed(j.get('seed', 1))
    if j.get('init'): im = Image.open(j['init']).convert('RGB').resize((1344, 768))   # refine an approved v1 still (keeps its composition)
    else: im = p(j['prompt'], negative_prompt=j['neg'], width=1344, height=768, num_inference_steps=j.get('steps', 7), guidance_scale=1.8, generator=g).images[0]
    if j.get('base'): im.save(j['base'], quality=95)
    up = im.resize((1792, 1024), Image.LANCZOS)   # 1.33x: fits memory next to the renderer, ~4 min per still
    im2 = r(j['prompt'] + DET, negative_prompt=j['neg'], image=up, strength=j.get('strength', 0.4), num_inference_steps=10, guidance_scale=1.8,
            generator=torch.Generator().manual_seed(j.get('seed', 1) + 1)).images[0]
    im2.save(j['out'], quality=95); print(j['out'], round(time.time() - t), flush=True)
