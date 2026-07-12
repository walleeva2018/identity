<template>
  <div class="fp-capture">
    <div class="capture-area" :class="{ 'has-image': hasImage }">
      <div v-if="!hasImage && !cameraOn" class="placeholder">
        <svg width="60" height="60" viewBox="0 0 120 120" fill="none">
          <circle cx="60" cy="60" r="55" stroke="#6366f1" stroke-width="1.5" stroke-dasharray="6 4"/>
          <path v-for="r in ridges" :key="r.d" :d="r.d" stroke="#6366f1" :stroke-width="r.w ?? 1.5" stroke-linecap="round" fill="none"/>
          <circle cx="60" cy="60" r="4" fill="#6366f1"/>
        </svg>
        <p>Place fingerprint here</p>
        <p class="sub">Use camera or upload a photo</p>
      </div>
      <video v-if="cameraOn" ref="videoRef" autoplay playsinline class="video-feed" />
      <img
        v-if="hasImage"
        :src="showEnhanced && enhancedSrc ? enhancedSrc : previewSrc"
        class="preview-img"
        alt="Fingerprint preview"
      />
    </div>

    <!-- Before / After toggle -->
    <div v-if="hasImage" class="enhance-bar">
      <div class="enhance-status">
        <span v-if="enhancing" class="badge badge-pending">
          <svg class="spin" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10" stroke-opacity=".3"/><path d="M12 2a10 10 0 0 1 10 10"/></svg>
          Enhancing…
        </span>
        <span v-else-if="enhancedSrc" class="badge badge-done">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          Enhanced
        </span>
      </div>
      <div v-if="enhancedSrc" class="view-toggle">
        <button :class="['tog', !showEnhanced && 'tog-active']" @click="showEnhanced = false">Original</button>
        <button :class="['tog', showEnhanced && 'tog-active']" @click="showEnhanced = true">Enhanced</button>
      </div>
    </div>

    <div class="capture-btns">
      <button class="btn btn-secondary btn-sm" @click="toggleCamera">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
        {{ cameraOn ? 'Stop' : 'Camera' }}
      </button>
      <button v-if="cameraOn" class="btn btn-primary btn-sm" @click="snap">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>
        Capture
      </button>
      <label class="btn btn-secondary btn-sm upload-lbl">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
        Upload
        <input type="file" accept="image/*" @change="handleUpload" />
      </label>
      <button v-if="hasImage" class="btn btn-danger btn-sm" @click="clear">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
        Clear
      </button>
    </div>

    <!-- Hidden canvases for processing -->
    <canvas ref="canvasRef"    style="display:none" />
    <canvas ref="enhanceCanvas" style="display:none" />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';

const emit = defineEmits(['captured', 'cleared']);

const videoRef      = ref(null);
const canvasRef     = ref(null);
const enhanceCanvas = ref(null);
const stream        = ref(null);
const cameraOn      = ref(false);
const previewSrc    = ref('');
const enhancedSrc   = ref('');
const enhancing     = ref(false);
const showEnhanced  = ref(true);

const hasImage = computed(() => !!previewSrc.value);

const ridges = [
  { d: 'M60 18C36 18 18 36 18 60' },
  { d: 'M60 25C40 25 25 40 25 60' },
  { d: 'M60 32C43 32 32 44 32 60' },
  { d: 'M60 18C84 18 102 36 102 60' },
  { d: 'M60 25C80 25 95 40 95 60' },
  { d: 'M60 32C77 32 88 44 88 60' },
];

// ── Image Enhancement Pipeline ────────────────────────────────────────────────

function processImageData(src) {
  const { data, width, height } = src;

  // 1. Grayscale (luminosity weights)
  const gray = new Float32Array(width * height);
  for (let i = 0; i < data.length; i += 4) {
    gray[i >> 2] = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
  }

  // 2. Histogram stretch — map [min,max] → [0,255]
  let lo = 255, hi = 0;
  for (let v of gray) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const range = hi - lo || 1;
  for (let i = 0; i < gray.length; i++) {
    gray[i] = ((gray[i] - lo) / range) * 255;
  }

  // 3. Unsharp mask: output = original + amount * (original − blurred)
  //    We approximate blur with a 3×3 box blur, then add the difference.
  const amount = 1.2;
  const sharpened = new Float32Array(gray.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let blurSum = 0, count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const ny = y + dy, nx = x + dx;
          if (ny >= 0 && ny < height && nx >= 0 && nx < width) {
            blurSum += gray[ny * width + nx];
            count++;
          }
        }
      }
      const blur = blurSum / count;
      const idx  = y * width + x;
      sharpened[idx] = Math.min(255, Math.max(0, gray[idx] + amount * (gray[idx] - blur)));
    }
  }

  // 4. Write back into RGBA
  const out = new Uint8ClampedArray(data.length);
  for (let i = 0; i < sharpened.length; i++) {
    const v = sharpened[i];
    out[i * 4]     = v;
    out[i * 4 + 1] = v;
    out[i * 4 + 2] = v;
    out[i * 4 + 3] = 255;
  }
  return new ImageData(out, width, height);
}

async function enhance(dataUrl, mime) {
  enhancing.value = true;
  enhancedSrc.value = '';

  const img = new Image();
  img.src = dataUrl;
  await new Promise(r => { img.onload = r; });

  const canvas = enhanceCanvas.value;
  canvas.width  = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);

  const raw = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const processed = processImageData(raw);
  ctx.putImageData(processed, 0, 0);

  const enhancedDataUrl = canvas.toDataURL('image/jpeg', 0.95);
  enhancedSrc.value = enhancedDataUrl;
  enhancing.value   = false;

  // Emit the enhanced image to the parent
  const b64 = enhancedDataUrl.split(',')[1];
  emit('captured', { imageB64: b64, imageMime: 'image/jpeg' });
}

// ── Camera / Capture ──────────────────────────────────────────────────────────

async function toggleCamera() {
  if (cameraOn.value) { stopCamera(); return; }
  try {
    stream.value = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 960 } },
    });
    cameraOn.value = true;
    await new Promise(r => setTimeout(r, 50));
    if (videoRef.value) videoRef.value.srcObject = stream.value;
  } catch (e) {
    alert(`Camera error: ${e.message}`);
  }
}

function stopCamera() {
  stream.value?.getTracks().forEach(t => t.stop());
  stream.value  = null;
  cameraOn.value = false;
  if (videoRef.value) videoRef.value.srcObject = null;
}

function snap() {
  const video  = videoRef.value;
  const canvas = canvasRef.value;
  canvas.width  = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext('2d').drawImage(video, 0, 0);
  stopCamera();
  canvas.toBlob(blob => readBlob(blob, 'image/jpeg'), 'image/jpeg', 0.92);
}

function handleUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  stopCamera();
  readBlob(file, file.type || 'image/jpeg');
  e.target.value = '';
}

function readBlob(blob, mime) {
  const reader = new FileReader();
  reader.onload = (ev) => {
    previewSrc.value  = ev.target.result;
    enhancedSrc.value = '';
    showEnhanced.value = true;
    enhance(ev.target.result, mime);
  };
  reader.readAsDataURL(blob);
}

function clear() {
  stopCamera();
  previewSrc.value  = '';
  enhancedSrc.value = '';
  emit('cleared');
}
</script>

<style scoped>
.fp-capture { display: flex; flex-direction: column; gap: 12px; }

.capture-area {
  width: 100%;
  aspect-ratio: 4/3;
  max-height: 320px;
  background: var(--surface2);
  border: 2px dashed var(--border);
  border-radius: var(--radius);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: border-color .25s;
}
.capture-area.has-image { border-style: solid; border-color: var(--primary); }

.placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: var(--text-dim);
  user-select: none;
}
.placeholder p   { font-size: 14px; }
.placeholder .sub { font-size: 12px; }

.video-feed, .preview-img { width: 100%; height: 100%; object-fit: cover; }
.preview-img { object-fit: contain; background: #000; }

/* Enhancement bar */
.enhance-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px;
  background: var(--surface2);
  border-radius: var(--radius);
  font-size: 12px;
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 600;
}
.badge-pending { background: rgba(234,179,8,.15); color: #eab308; }
.badge-done    { background: rgba(0,168,107,.15);  color: var(--primary); }

.view-toggle { display: flex; gap: 0; }
.tog {
  padding: 3px 12px;
  font-size: 11px;
  font-weight: 600;
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text-dim);
  cursor: pointer;
  transition: background .15s, color .15s;
}
.tog:first-child { border-radius: 20px 0 0 20px; }
.tog:last-child  { border-radius: 0 20px 20px 0; border-left: none; }
.tog-active { background: var(--primary); color: #fff; border-color: var(--primary); }

.capture-btns { display: flex; gap: 8px; flex-wrap: wrap; }
.upload-lbl { cursor: pointer; }
.upload-lbl input { display: none; }

@keyframes spin { to { transform: rotate(360deg); } }
.spin { animation: spin .8s linear infinite; }
</style>
