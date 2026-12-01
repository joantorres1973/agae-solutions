import fs from 'fs';
import path from 'path';

const COMFY_URL = 'http://127.0.0.1:8188';
const OUTPUT_DIR = path.resolve(process.cwd(), 'public', 'comfy');
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

const CLIPS = [
  {
    id: 'agae_launch_intro',
    seed: 1048576,
    prompt:
      'Cinematic macro shot of glowing emerald green and cyan holographic light waves, volumetric gold and teal particles bursting outward in slow motion inside a sleek dark obsidian studio, futuristic glass data rings rotating smoothly, dramatic anamorphic lens flare, ultra sharp 35mm cinema camera, smooth push-in motion'
  },
  {
    id: 'agae_launch_industry',
    seed: 2097152,
    prompt:
      'Cinematic wide tracking shot of a modern high-tech industrial facility, engineering team wearing crisp safety helmets and vests reviewing glowing digital dashboards on a tablet, golden hour sunlight streaming through architectural glass windows, shallow depth of field, anamorphic cinema lens, smooth dolly motion'
  },
  {
    id: 'agae_launch_command',
    seed: 3145728,
    prompt:
      'Cinematic orbit shot around a sleek modern executive command center with dark glass screens showing glowing emerald and teal analytics, confident leadership atmosphere, dramatic rim lighting, shallow depth of field, filmic color grading, smooth camera arc'
  }
];

function buildWorkflow(clip) {
  return {
    '1': {
      class_type: 'UNETLoader',
      inputs: {
        unet_name: 'wan2.2_ti2v_5B_fp16.safetensors',
        weight_dtype: 'default'
      }
    },
    '2': {
      class_type: 'CLIPLoader',
      inputs: {
        clip_name: 'umt5_xxl_fp8_e4m3fn_scaled.safetensors',
        type: 'wan',
        device: 'default'
      }
    },
    '3': {
      class_type: 'VAELoader',
      inputs: {
        vae_name: 'wan2.2_vae.safetensors'
      }
    },
    '4': {
      class_type: 'ModelSamplingSD3',
      inputs: {
        model: ['1', 0],
        shift: 8.0
      }
    },
    '5': {
      class_type: 'CLIPTextEncode',
      inputs: {
        text: clip.prompt,
        clip: ['2', 0]
      }
    },
    '6': {
      class_type: 'CLIPTextEncode',
      inputs: {
        text: 'blurry, low quality, distorted, watermark, text, logo, jerky motion, overexposed, noise, compression artifacts, ugly',
        clip: ['2', 0]
      }
    },
    '7': {
      class_type: 'Wan22ImageToVideoLatent',
      inputs: {
        vae: ['3', 0],
        width: 832,
        height: 480,
        length: 49,
        batch_size: 1
      }
    },
    '8': {
      class_type: 'KSampler',
      inputs: {
        model: ['4', 0],
        positive: ['5', 0],
        negative: ['6', 0],
        latent_image: ['7', 0],
        seed: clip.seed,
        steps: 20,
        cfg: 5.0,
        sampler_name: 'uni_pc',
        scheduler: 'simple',
        denoise: 1.0
      }
    },
    '9': {
      class_type: 'VAEDecode',
      inputs: {
        samples: ['8', 0],
        vae: ['3', 0]
      }
    },
    '10': {
      class_type: 'CreateVideo',
      inputs: {
        images: ['9', 0],
        fps: 24.0
      }
    },
    '11': {
      class_type: 'SaveVideo',
      inputs: {
        video: ['10', 0],
        filename_prefix: `agae/${clip.id}`,
        format: 'mp4',
        codec: 'h264'
      }
    }
  };
}

async function queueAndWait(clip) {
  console.log(`\n>> Encolando escena: ${clip.id}...`);
  const res = await fetch(`${COMFY_URL}/prompt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: buildWorkflow(clip), client_id: 'agae-launch-agent' })
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Error al encolar ${clip.id}: ${res.status} ${errText}`);
  }
  const { prompt_id } = await res.json();
  console.log(`   prompt_id=${prompt_id}. Renderizando en RTX 3060...`);

  const start = Date.now();
  while (true) {
    await new Promise(r => setTimeout(r, 5000));
    const histRes = await fetch(`${COMFY_URL}/history/${prompt_id}`);
    const hist = await histRes.json();
    const entry = hist[prompt_id];
    if (entry) {
      if (entry.status?.status_str === 'error') {
        throw new Error(`ComfyUI error en ${clip.id}: ${JSON.stringify(entry.status)}`);
      }
      const outputs = entry.outputs?.['11'];
      const files = outputs?.images || outputs?.videos || outputs?.gifs || [];
      if (files.length > 0) {
        const file = files[0];
        const elapsed = ((Date.now() - start) / 1000).toFixed(1);
        console.log(`   Render completado en ${elapsed}s: ${file.filename}`);
        const viewUrl = `${COMFY_URL}/view?filename=${encodeURIComponent(file.filename)}&subfolder=${encodeURIComponent(file.subfolder || '')}&type=${encodeURIComponent(file.type || 'output')}`;
        const dlRes = await fetch(viewUrl);
        if (!dlRes.ok) throw new Error(`No se pudo descargar ${file.filename}`);
        const buf = Buffer.from(await dlRes.arrayBuffer());
        const outPath = path.join(OUTPUT_DIR, `${clip.id}.mp4`);
        fs.writeFileSync(outPath, buf);
        console.log(`   Guardado en ${outPath} (${(buf.length / 1024 / 1024).toFixed(2)} MB)`);
        return outPath;
      }
    }
  }
}

async function main() {
  for (const clip of CLIPS) {
    await queueAndWait(clip);
  }
  console.log('\n>> Todas las escenas cinematográficas fueron generadas con éxito.');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
