# Photoreal stills for the realistic documentary version: RealVisXL V4.0 Lightning (openrail++), bf16 on CPU, ~90 s per 1344x768 image.
# python gen_real.py jobs.json   (jobs: [{"out", "prompt", "seed"}]; run from the folder holding hf/realvis)
import torch, time, sys, json, os
from diffusers import StableDiffusionXLPipeline, DPMSolverMultistepScheduler
torch.set_num_threads(4)
p = StableDiffusionXLPipeline.from_pretrained("hf/realvis", torch_dtype=torch.bfloat16, variant="fp16")
p.scheduler = DPMSolverMultistepScheduler.from_config(p.scheduler.config, use_karras_sigmas=True, algorithm_type="sde-dpmsolver++")
neg = "cartoon, illustration, painting, anime, 3d render, modern buildings, balcony, metal railing, glass windows, electric wires, cars, plastic, text, watermark, logo, deformed, extra limbs, blurry"
jobs = json.load(open(sys.argv[1]))
for j in jobs:
    if os.path.exists(j['out']): continue
    t = time.time()
    im = p(j["prompt"], negative_prompt=j.get("neg", neg), width=1344, height=768, num_inference_steps=j.get('steps', 6), guidance_scale=1.8,
           generator=torch.Generator().manual_seed(j.get('seed', 1))).images[0]
    im.save(j['out'], quality=95); print(j['out'], round(time.time() - t), flush=True)
