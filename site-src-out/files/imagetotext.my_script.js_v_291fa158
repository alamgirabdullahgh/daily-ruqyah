// Dynamic script loader helper
const loadedScripts = {};
function loadScript(src) {
  if (loadedScripts[src]) return loadedScripts[src];

  const promise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing && existing.dataset.loaded === '1') {
      resolve();
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.onload = () => {
      script.dataset.loaded = '1';
      resolve();
    };
    script.onerror = () => {
      delete loadedScripts[src];
      reject(new Error(`Failed to load: ${src}`));
    };
    document.head.appendChild(script);
  });

  loadedScripts[src] = promise;
  return promise;
}

if (typeof pdfjsLib !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/js/pdf.worker.min.js';
}

//
document.addEventListener('DOMContentLoaded', function() {

//
let files = [];
let isProcessing = false;

// i18n: HOME_ACTIONS injected by the PHP template; fall back to English defaults
const ACT = window.HOME_ACTIONS || {};
const t = (k, fb) => ACT[k] || fb;

// polling by server-side file_id
const pollingTimers = new Map();
const POLL_INTERVAL_MS = 2000;
const POLL_TIMEOUT_MS = 5 * 60 * 1000; // 5 min
let abortProcessing = false;

// Stop one polling task and settle its pending promise.
function cancelPolling(fileId) {
  const key = String(fileId);
  const entry = pollingTimers.get(key);
  if (!entry) return;
  pollingTimers.delete(key);
  if (typeof entry.cancel === 'function') {
    entry.cancel();
  } else {
    clearInterval(entry);
  }
}

// Stop every polling task; pending promises resolve as cancelled.
function cancelAllPolling() {
  pollingTimers.forEach((entry) => {
    if (typeof entry.cancel === 'function') {
      entry.cancel();
    } else {
      clearInterval(entry);
    }
  });
  pollingTimers.clear();
}
//
// upload and status polling both go through /api/ocr.php
const UPLOAD_API = '/api/ocr.php';

//
const uploadSection = document.getElementById('uploadSection');
const fileInput = document.getElementById('fileInput');
const resultsGrid = document.getElementById('resultsGrid');
const startBtn = document.getElementById('startBtn');
const copyAllBtn = document.getElementById('copyAllBtn');
const downloadAllBtn = document.getElementById('downloadAllBtn');
const startBtnTip = document.getElementById('startBtnTip');
const copyAllBtnTip = document.getElementById('copyAllBtnTip');
const downloadAllBtnTip = document.getElementById('downloadAllBtnTip');
const clearBtn = document.getElementById('clearBtn');
const actionBar = document.getElementById('actionBar');
const featuresSection = document.querySelector('.features-section');
const howtoSection = document.querySelector('.howto-section');
const faqSection = document.querySelector('.faq-section');
const footer = document.querySelector('.footer');
const techSection = document.querySelector('.tech-section');
const usecasesSection = document.querySelector('.usecases-section');
const heroSection = document.querySelector('.hero-section');
const themeBtn = document.getElementById('themeBtn');
const themeIcon = document.getElementById('themeIcon');
const toast = document.getElementById('toast');
const imageModal = document.getElementById('imageModal');
const modalImg = document.getElementById('modalImg');
const modalClose = document.getElementById('modalClose');
const maskModal = document.getElementById('maskModal');
const maskCanvas = document.getElementById('maskCanvas');
const maskSizeInput = document.getElementById('maskSize');
const maskUndoBtn = document.getElementById('maskUndo');
const maskResetBtn = document.getElementById('maskReset');
const maskApplyBtn = document.getElementById('maskApply');
const maskCloseBtn = document.getElementById('maskClose');
const globalProgress = document.getElementById('globalProgress');
const startOverBtnBefore = document.getElementById('startOverBtnBefore');
const startOverAfter = document.getElementById('startOverAfter');
const startOverBtnAfter = document.getElementById('startOverBtnAfter');
const globalProgressFill = document.getElementById('globalProgressFill');
const globalProgressText = document.getElementById('globalProgressText');
const globalProgressCount = document.getElementById('globalProgressCount');
const resultsSummary = document.getElementById('resultsSummary');
const summaryText = document.getElementById('summaryText');
const expandAllBtn = document.getElementById('expandAllBtn');

//
resultsGrid.addEventListener('input', e => {
  if (!e.target.classList.contains('card-textarea')) return;
  const id = e.target.dataset.fileId;
  const f = files.find(x => x.id == id);
  if (f) f.text = e.target.value;
});

//
const savedTheme = localStorage.getItem('ocr-theme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);
applyThemeIcon(savedTheme);

themeBtn.addEventListener('click', () => {
  const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('ocr-theme', next);
  applyThemeIcon(next);
});

function applyThemeIcon(theme) {
  // dark mode: show sun; light mode: show moon
  themeIcon.innerHTML = theme === 'dark'
    ? '<path stroke-linecap="round" stroke-linejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />'
    : '<path stroke-linecap="round" stroke-linejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />';
}

//
function openModal(id) {
  const f = files.find(x => x.id == id);
  if (!f || !f.preview) return;
  modalImg.src = f.preview;
  imageModal.classList.add('visible');
}
function closeModal() {
  imageModal.classList.remove('visible');
  modalImg.src = '';
}
modalClose.addEventListener('click', closeModal);
imageModal.addEventListener('click', e => { if (e.target === imageModal) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

//
// ── Mask Editor (Brush / Rectangle) ──
// dual-canvas: maskBase holds the original image, maskOverlay holds mask strokes,
// the visible maskCanvas composites both on each render.
const maskCtx = maskCanvas.getContext('2d');
const maskBase = document.createElement('canvas');
const maskOverlay = document.createElement('canvas');
maskOverlay.getContext('2d');
const maskState = {
  id: null,
  tool: 'brush',
  size: 36,
  color: '#111111',
  drawing: false,
  startX: 0, startY: 0,
  lastX: 0, lastY: 0,
  rect: null,
  frame: 0,
  dirty: null,
  preview: null,
  strokes: [],
  current: null
};

let maskOpenToken = 0;

// Decode the source off the main thread and drop stale results when the
// dialog closes or another card is opened meanwhile.
async function openMaskEditor(id) {
  const f = files.find(x => x.id == id);
  if (!f || !f.preview) return;
  const token = ++maskOpenToken;
  const useFile = !!(f.file && /^image\/(png|jpe?g|webp|gif|bmp)$/i.test(f.file.type || ''));
  const MAX_EDGE = 2560;
  let srcUrl = null;
  const dropSrc = () => { if (srcUrl) URL.revokeObjectURL(srcUrl); };
  let source = null;
  try {
    if (useFile && typeof createImageBitmap === 'function') {
      const full = await createImageBitmap(f.file);
      const longest = Math.max(full.width, full.height);
      if (longest > MAX_EDGE) {
        const k = MAX_EDGE / longest;
        const rw = Math.round(full.width * k);
        const rh = Math.round(full.height * k);
        try {
          source = await createImageBitmap(full, { resizeWidth: rw, resizeHeight: rh, resizeQuality: 'low' });
          full.close();
        } catch (resizeErr) {
          source = full;
        }
      } else {
        source = full;
      }
    } else {
      srcUrl = useFile ? URL.createObjectURL(f.file) : f.preview;
      source = await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = srcUrl;
      });
    }
  } catch (err) {
    dropSrc();
    if (token === maskOpenToken) showToast('Failed to load image', 'error');
    return;
  }
  if (token !== maskOpenToken) {
    dropSrc();
    if (source && source.close) source.close();
    return;
  }
  let w = source.width || source.naturalWidth;
  let h = source.height || source.naturalHeight;
  const longest = Math.max(w, h);
  if (longest > MAX_EDGE) {
    const k = MAX_EDGE / longest;
    w = Math.round(w * k);
    h = Math.round(h * k);
  }
  maskBase.width = w; maskBase.height = h;
  maskBase.getContext('2d').drawImage(source, 0, 0, w, h);
  dropSrc();
  if (source.close) source.close();
  maskOverlay.width = w; maskOverlay.height = h;
  maskCanvas.width = w; maskCanvas.height = h;
  maskState.id = id;
  if (maskState.frame) {
    cancelAnimationFrame(maskState.frame);
    maskState.frame = 0;
  }
  maskState.strokes = [];
  maskState.current = null;
  maskState.preview = null;
  maskState.dirty = null;
  // Fresh canvases are blank; a single base copy is enough for the first paint.
  maskCtx.drawImage(maskBase, 0, 0);
  maskModal.classList.add('visible');
}

function closeMaskEditor() {
  maskOpenToken++;
  if (maskState.frame) {
    cancelAnimationFrame(maskState.frame);
    maskState.frame = 0;
  }
  maskState.drawing = false;
  maskState.current = null;
  maskState.preview = null;
  maskState.dirty = null;
  maskState.rect = null;
  maskModal.classList.remove('visible');
  maskState.id = null;
}

function maskRender() {
  maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
  maskCtx.drawImage(maskBase, 0, 0);
  maskCtx.drawImage(maskOverlay, 0, 0);
}

function maskRenderRegion(x0, y0, x1, y1) {
  const pad = maskState.size + 4;
  const left = Math.max(0, Math.floor(Math.min(x0, x1) - pad));
  const top = Math.max(0, Math.floor(Math.min(y0, y1) - pad));
  const right = Math.min(maskCanvas.width, Math.ceil(Math.max(x0, x1) + pad));
  const bottom = Math.min(maskCanvas.height, Math.ceil(Math.max(y0, y1) + pad));
  const w = right - left;
  const h = bottom - top;
  if (w <= 0 || h <= 0) return;
  maskCtx.clearRect(left, top, w, h);
  maskCtx.drawImage(maskBase, left, top, w, h, left, top, w, h);
  maskCtx.drawImage(maskOverlay, left, top, w, h, left, top, w, h);
}

function maskGrowDirty(x0, y0, x1, y1) {
  const d = maskState.dirty;
  if (!d) {
    maskState.dirty = { x0, y0, x1, y1 };
    return;
  }
  d.x0 = Math.min(d.x0, x0); d.y0 = Math.min(d.y0, y0);
  d.x1 = Math.max(d.x1, x1); d.y1 = Math.max(d.y1, y1);
}

function maskScheduleRender() {
  if (maskState.frame) return;
  maskState.frame = requestAnimationFrame(() => {
    maskState.frame = 0;
    if (maskState.tool === 'rect' && maskState.preview) {
      maskRender();
      const p = maskState.preview;
      maskCtx.save();
      maskCtx.strokeStyle = '#ff5252';
      maskCtx.lineWidth = 1.5;
      maskCtx.setLineDash([6, 4]);
      maskCtx.strokeRect(
        Math.min(maskState.startX, p.x),
        Math.min(maskState.startY, p.y),
        Math.abs(p.x - maskState.startX),
        Math.abs(p.y - maskState.startY)
      );
      maskCtx.restore();
      return;
    }
    const d = maskState.dirty;
    maskState.dirty = null;
    if (d) maskRenderRegion(d.x0, d.y0, d.x1, d.y1);
  });
}

function maskFlushRender() {
  if (maskState.frame) {
    cancelAnimationFrame(maskState.frame);
    maskState.frame = 0;
  }
  const d = maskState.dirty;
  maskState.dirty = null;
  if (d && maskState.tool !== 'rect') maskRenderRegion(d.x0, d.y0, d.x1, d.y1);
}

function maskDrawStroke(stroke) {
  const o = maskOverlay.getContext('2d');
  o.globalCompositeOperation = 'source-over';
  if (stroke.rect) {
    o.fillStyle = stroke.color;
    o.fillRect(stroke.rect[0], stroke.rect[1], stroke.rect[2], stroke.rect[3]);
  } else if (stroke.pts.length === 1) {
    o.fillStyle = stroke.color;
    o.beginPath();
    o.arc(stroke.pts[0][0], stroke.pts[0][1], stroke.size / 2, 0, Math.PI * 2);
    o.fill();
  } else {
    o.lineWidth = stroke.size;
    o.lineCap = 'round';
    o.lineJoin = 'round';
    o.strokeStyle = stroke.color;
    o.beginPath();
    stroke.pts.forEach((p, i) => {
      if (i === 0) o.moveTo(p[0], p[1]);
      else o.lineTo(p[0], p[1]);
    });
    o.stroke();
  }
  o.globalCompositeOperation = 'source-over';
}

function maskUndo() {
  if (!maskState.strokes.length) {
    showToast('Nothing to undo', 'error');
    return;
  }
  maskState.strokes.pop();
  const o = maskOverlay.getContext('2d');
  o.clearRect(0, 0, maskOverlay.width, maskOverlay.height);
  maskState.strokes.forEach(maskDrawStroke);
  maskRender();
}

function maskReset() {
  if (maskState.frame) {
    cancelAnimationFrame(maskState.frame);
    maskState.frame = 0;
  }
  maskState.strokes = [];
  maskState.current = null;
  maskState.preview = null;
  maskState.dirty = null;
  maskOverlay.getContext('2d').clearRect(0, 0, maskOverlay.width, maskOverlay.height);
  maskRender();
}

function maskToCanvas(e) {
  const rect = maskState.rect || maskCanvas.getBoundingClientRect();
  const sx = maskCanvas.width / rect.width;
  const sy = maskCanvas.height / rect.height;
  return {
    x: (e.clientX - rect.left) * sx,
    y: (e.clientY - rect.top) * sy
  };
}

document.querySelectorAll('.mask-tool').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mask-tool').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    maskState.tool = btn.dataset.tool;
  });
});

document.querySelectorAll('.mask-color').forEach(sw => {
  sw.addEventListener('click', () => {
    document.querySelectorAll('.mask-color').forEach(s => s.classList.remove('active'));
    sw.classList.add('active');
    maskState.color = sw.dataset.color;
  });
});

maskSizeInput.addEventListener('input', () => {
  maskState.size = parseInt(maskSizeInput.value, 10) || 36;
});

maskUndoBtn.addEventListener('click', maskUndo);
maskResetBtn.addEventListener('click', maskReset);
maskCloseBtn.addEventListener('click', closeMaskEditor);
maskModal.addEventListener('click', e => { if (e.target === maskModal) closeMaskEditor(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && maskModal.classList.contains('visible')) closeMaskEditor(); });

maskCanvas.addEventListener('pointerdown', e => {
  if (!maskState.id) return;
  e.preventDefault();
  maskCanvas.setPointerCapture(e.pointerId);
  maskState.rect = maskCanvas.getBoundingClientRect();
  const p = maskToCanvas(e);
  maskState.drawing = true;
  maskState.startX = p.x; maskState.startY = p.y;
  maskState.lastX = p.x; maskState.lastY = p.y;
  if (maskState.tool === 'rect') {
    maskState.current = { tool: 'rect', color: maskState.color, size: maskState.size, rect: null };
    maskState.preview = { x: p.x, y: p.y };
    return;
  }
  const stroke = { tool: maskState.tool, color: maskState.color, size: maskState.size, pts: [[p.x, p.y]] };
  maskState.current = stroke;
  maskState.strokes.push(stroke);
  maskDrawStroke(stroke);
  maskGrowDirty(p.x, p.y, p.x, p.y);
  maskScheduleRender();
});

maskCanvas.addEventListener('pointermove', e => {
  if (!maskState.drawing) return;
  e.preventDefault();
  const p = maskToCanvas(e);
  if (maskState.tool === 'rect') {
    maskState.preview = { x: p.x, y: p.y };
    maskScheduleRender();
    return;
  }
  const stroke = maskState.current;
  if (!stroke) return;
  stroke.pts.push([p.x, p.y]);
  maskDrawStroke({
    tool: stroke.tool,
    color: stroke.color,
    size: stroke.size,
    pts: [[maskState.lastX, maskState.lastY], [p.x, p.y]]
  });
  maskGrowDirty(maskState.lastX, maskState.lastY, p.x, p.y);
  maskState.lastX = p.x; maskState.lastY = p.y;
  maskScheduleRender();
});

maskCanvas.addEventListener('pointerup', e => {
  if (!maskState.drawing) return;
  maskState.drawing = false;
  const p = maskToCanvas(e);
  if (maskState.tool === 'rect') {
    const stroke = maskState.current;
    const w = Math.abs(p.x - maskState.startX);
    const h = Math.abs(p.y - maskState.startY);
    if (stroke && w > 0 && h > 0) {
      stroke.rect = [Math.min(maskState.startX, p.x), Math.min(maskState.startY, p.y), w, h];
      maskState.strokes.push(stroke);
      maskDrawStroke(stroke);
    }
    maskState.current = null;
    maskState.preview = null;
    if (maskState.frame) {
      cancelAnimationFrame(maskState.frame);
      maskState.frame = 0;
    }
    maskRender();
  } else {
    maskFlushRender();
    maskState.current = null;
  }
  maskState.rect = null;
});

maskCanvas.addEventListener('pointercancel', () => {
  maskState.drawing = false;
  maskState.current = null;
  maskState.preview = null;
  maskState.rect = null;
  maskFlushRender();
});

maskApplyBtn.addEventListener('click', async () => {
  const f = files.find(x => x.id == maskState.id);
  if (!f) return;
  maskRender();
  // Keep PNG only for PNG sources (may contain transparency); everything else is exported as JPEG.
  const keepPng = (f.file?.type || '').toLowerCase() === 'image/png';
  const mime = keepPng ? 'image/png' : 'image/jpeg';
  const name = (f.name || 'image').replace(/\.[^.]+$/, '') + (keepPng ? '.png' : '.jpg');
  try {
    const blob = await canvasToBlob(maskCanvas, mime);
    releaseFilePreview(f);
    f.file = new File([blob], name, { type: mime });
    f.name = name;
    f.preview = URL.createObjectURL(blob);
    if (f.status === 'done') {
      f.status = 'pending';
      f.text = '';
      f.remoteKey = null;
      f.remoteFileId = null;
    }
    closeMaskEditor();
  } catch (err) {
    console.error('Mask apply failed', err);
    showToast('Failed to process mask', 'error');
    return;
  }
  updateSingleCard(f);
  updateResultsSummary();
  updateUI();
  showToast('Sensitive info hidden — image updated', 'success');

  // Re-encode a smaller preview in the background; the card should not hold the full canvas.
  const fullPreview = f.preview;
  makeCardPreview(f.file).then(url => {
    if (files.indexOf(f) === -1 || f.preview !== fullPreview) {
      releaseUrl(url);
      return;
    }
    releaseUrl(f.preview);
    f.preview = url;
    updateSingleCard(f);
  }).catch(() => {});
});

function releaseUrl(url) {
  if (url && url.indexOf('blob:') === 0) URL.revokeObjectURL(url);
}

function releaseFilePreview(f) {
  releaseUrl(f.preview);
  f.preview = null;
}

const CARD_PREVIEW_EDGE = 1600;

// Build the card preview within a bounded size; decoding runs off the main thread.
function makeCardPreview(file) {
  const original = URL.createObjectURL(file);
  if (typeof createImageBitmap !== 'function') return Promise.resolve(original);
  return createImageBitmap(file).then(async bmp => {
    const longest = Math.max(bmp.width, bmp.height);
    if (longest <= CARD_PREVIEW_EDGE) {
      bmp.close();
      return original;
    }
    const scale = CARD_PREVIEW_EDGE / longest;
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    let scaled = bmp;
    try {
      scaled = await createImageBitmap(bmp, { resizeWidth: w, resizeHeight: h, resizeQuality: 'low' });
      bmp.close();
    } catch (err) {
      scaled = bmp;
    }
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    // Previews are display-only; JPEG keeps them small and fast to produce.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(scaled, 0, 0, w, h);
    if (scaled.close) scaled.close();
    return canvasToBlob(canvas, 'image/jpeg', 0.85)
      .then(blob => {
        URL.revokeObjectURL(original);
        return URL.createObjectURL(blob);
      })
      .catch(() => original);
  }).catch(() => original);
}

function canvasToBlob(canvas, type = 'image/jpeg', quality = 0.9) {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('toBlob returned null')), type, quality);
    } catch (err) { reject(err); }
  });
}

//
document.addEventListener('paste', e => {
  const items = e.clipboardData?.items;
  if (!items) return;
  const imgs = Array.from(items).filter(i => i.type.startsWith('image/'));
  if (!imgs.length) return;
  e.preventDefault();
  handleFiles(imgs.map(i => i.getAsFile()).filter(Boolean), true);
});

//
uploadSection.addEventListener('click', () => fileInput.click());

// whole-page drag & drop upload: files dropped anywhere on the page are accepted
// dataTransfer.types tells whether the drag carries files; text/link drags keep browser default behavior
function isFileDrag(e) {
  return e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
}
// fullscreen drop hint: shown while dragging files in, hidden when leaving the window / dropping
// dragenter/dragleave depth counting avoids flicker while the pointer crosses child elements
let dropOverlay = null;
let dragDepth = 0;
function ensureDropOverlay() {
  if (dropOverlay) return dropOverlay;
  dropOverlay = document.createElement('div');
  dropOverlay.id = 'dropOverlay';
  dropOverlay.innerHTML =
    '<div class="drop-overlay-inner">' +
    '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">' +
    '<path stroke-linecap="round" stroke-linejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>' +
    '</svg>' +
    '<div class="drop-overlay-title">Release to add files</div>' +
    '<div class="drop-overlay-sub">Images or PDFs — up to 10 files, 10 MB each</div>' +
    '</div>';
  document.body.appendChild(dropOverlay);
  return dropOverlay;
}
function showDropOverlay() { ensureDropOverlay().classList.add('show'); }
function hideDropOverlay() { if (dropOverlay) dropOverlay.classList.remove('show'); }
document.addEventListener('dragenter', e => {
  if (!isFileDrag(e)) return;
  e.preventDefault();
  dragDepth++;
  showDropOverlay();
  uploadSection.classList.add('dragover');
});
document.addEventListener('dragover', e => {
  if (!isFileDrag(e)) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = 'copy';
});
document.addEventListener('dragleave', e => {
  if (!isFileDrag(e)) return;
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) {
    hideDropOverlay();
    uploadSection.classList.remove('dragover');
  }
});
document.addEventListener('drop', e => {
  if (!isFileDrag(e)) return;
  dragDepth = 0;
  hideDropOverlay();
  uploadSection.classList.remove('dragover');
  e.preventDefault();
  if (e.dataTransfer.files && e.dataTransfer.files.length) {
    handleFiles(e.dataTransfer.files);
  }
});
fileInput.addEventListener('change', e => { handleFiles(e.target.files); fileInput.value = ''; });

//
async function handleFiles(newFiles, isPaste = false) {
  const maxFiles = 10;
  const maxFileSize = 10 * 1024 * 1024; // 10 MB
  if (files.length >= maxFiles) { 
    showToast(`Max ${maxFiles} files allowed`, 'error');
    return;
  }

  for (const file of Array.from(newFiles)) {
    if (files.length >= maxFiles) break;

    if (file.size > maxFileSize) {
      const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
      showToast(`File too large: ${file.name} (${sizeMB} MB, max 10 MB)`, 'error');
      continue;
    }
    
    if (file.type === 'application/pdf' || file.name?.toLowerCase().endsWith('.pdf')) {
      addPdfFile(file);
    } else if (file.type.startsWith('image/')) {
      addImageFile(file, isPaste ? `screenshot_${Date.now()}.png` : null);
    } else {
      showToast(`Unsupported file type: ${file.type}`, 'error');
    }
  }
  updateUI();
}

function addImageFile(file, nameOverride) {
  const id = Date.now() + Math.random();
  const fileName = file.name.toLowerCase();
  const isTif = fileName.endsWith('.tif') || fileName.endsWith('.tiff');
  
  files.push({
    id,
    file,
    name: nameOverride || file.name,
    status: 'pending',
    text: '',
    preview: null,
    progress: 0,
    remoteKey: null,
    remoteFileId: null,
    collapsed: true
  });

  if (isTif) {
    //
    loadScript('/js/utif.min.js').then(() => {
      if (typeof UTIF !== 'undefined') {
        processTifFile(file, id);
      } else {
        showToast('Failed to load TIF library', 'error');
      }
    }).catch(err => {
      showToast('Failed to load TIF library', 'error');
    });
    return;
  }
  
  const f = files.find(x => x.id === id);
  if (!f) return;
  appendCard(f);
  makeCardPreview(file).then(url => {
    if (files.indexOf(f) === -1) {
      releaseUrl(url);
      return;
    }
    releaseUrl(f.preview);
    f.preview = url;
    updateSingleCard(f);
  }).catch(() => {});
}

function processTifFile(file, id) {
  const reader = new FileReader();
  reader.onload = async e => {
    const f = files.find(x => x.id === id);
    if (!f) return;
    
    try {
      const ifds = UTIF.decode(e.target.result);
      if (ifds && ifds.length > 0) {
        UTIF.decodeImage(e.target.result, ifds[0]);
        const rgba = UTIF.toRGBA8(ifds[0]);
        const full = document.createElement('canvas');
        full.width = ifds[0].width;
        full.height = ifds[0].height;
        const fctx = full.getContext('2d');
        const imgData = fctx.createImageData(full.width, full.height);
        imgData.data.set(new Uint8ClampedArray(rgba));
        fctx.putImageData(imgData, 0, 0);
        const k = Math.min(1, CARD_PREVIEW_EDGE / Math.max(full.width, full.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(full.width * k));
        canvas.height = Math.max(1, Math.round(full.height * k));
        canvas.getContext('2d').drawImage(full, 0, 0, canvas.width, canvas.height);
        const blob = await canvasToBlob(canvas, 'image/jpeg', 0.8);
        f.preview = URL.createObjectURL(blob);
      }
    } catch (err) {
      // TIF processing error
    }
    updateSingleCard(f);
  };
  reader.readAsArrayBuffer(file);
}

function addPdfFile(file) {
  //
  const loadPdfJs = async () => {
    await loadScript('/js/pdf.min.js');
    pdfjsLib.GlobalWorkerOptions.workerSrc = '/js/pdf.worker.min.js';
    return true;
  };
  
  //
  if (typeof pdfjsLib === 'undefined') { 
    loadPdfJs().then(() => {
      processPdfFile(file);
    }).catch(err => {
      showToast('Failed to load PDF library', 'error');
    });
    return; 
  }
  
  processPdfFile(file);
}

async function processPdfFile(file) {
  const id = Date.now() + Math.random();

  files.push({
    id,
    file,
    name: file.name,
    status: 'pending',
    text: '',
    preview: null,
    progress: 0,
    isPdf: true,
    numPages: null,
    remoteKey: null,
    remoteFileId: null,
    collapsed: true
  });

  // Critical: show actionBar as soon as PDF is in the list (handleFiles may have run updateUI before this when PDF.js loaded async)
  appendCard(files[files.length - 1]);
  updateUI();

  file.arrayBuffer().then(buf => pdfjsLib.getDocument({ data: buf }).promise)
    .then(async pdf => {
      const f = files.find(x => x.id === id);
      if (!f) return;
      f.numPages = pdf.numPages;
      
      const page = await pdf.getPage(1);
      const vp = page.getViewport({ scale: 0.4 });
      const canvas = document.createElement('canvas');
      canvas.width = vp.width; canvas.height = vp.height;
      await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
      const blob = await canvasToBlob(canvas, 'image/jpeg', 0.75);
      f.preview = URL.createObjectURL(blob);
      updateSingleCard(f);
    }).catch(err => {
      const f = files.find(x => x.id === id);
      if (f) {
        f.status = 'error';
        updateSingleCard(f);
        updateUI();
      }
      showToast('Failed to read PDF', 'error');
    });
}

//
//
let allExpanded = false;
function formatSize(bytes) {
  if (!bytes || bytes < 0) return '';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

function updateResultsSummary() {
  if (!resultsSummary) return;
  if (!files.length) {
    resultsSummary.style.display = 'none';
    return;
  }
  const doneCount = files.filter(f => f.status === 'done').length;
  const errCount = files.filter(f => f.status === 'error').length;
  const parts = [`${doneCount} of ${files.length} files converted`];
  if (errCount > 0) parts.push(`${errCount} failed`);
  if (summaryText) summaryText.textContent = parts.join(' · ');
  resultsSummary.style.display = 'flex';
  if (expandAllBtn) expandAllBtn.textContent = allExpanded ? 'Collapse all' : 'Expand all';
}

//
if (expandAllBtn) {
  expandAllBtn.addEventListener('click', () => {
    allExpanded = !allExpanded;
    files.forEach(f => f.collapsed = !allExpanded);
    resultsGrid.querySelectorAll('.result-card').forEach(card => {
      card.classList.toggle('collapsed', !allExpanded);
    });
    updateResultsSummary();
  });
}

//
function renderResults() {
  updateResultsSummary();

  if (files.length === 0) {
    resultsGrid.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🖼️</div>
        <p>Your files will appear here</p>
        <p class="empty-hint">Drop images or PDFs above, or press Ctrl+V to paste a screenshot</p>
      </div>`;
    return;
  }

  resultsGrid.innerHTML = files.map(cardHtml).join('');
  syncTextareas();
}

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function syncTextareas() {
  files.forEach(f => {
    const ta = document.getElementById('text-' + f.id);
    if (ta) ta.value = f.text || '';
  });
}

function appendCard(f) {
  const idx = files.indexOf(f);
  if (idx < 0) return;
  if (resultsGrid.querySelector('.empty-state')) resultsGrid.innerHTML = '';
  const holder = document.createElement('div');
  holder.innerHTML = cardHtml(f, idx);
  const next = holder.firstElementChild;
  if (!next) return;
  resultsGrid.appendChild(next);
  syncTextareas();
  updateResultsSummary();
}

function updateSingleCard(f) {
  updateResultsSummary();
  const idx = files.indexOf(f);
  const card = resultsGrid.querySelector(`.result-card[data-id="${f.id}"]`);
  if (!card || idx < 0) {
    renderResults();
    return;
  }
  const holder = document.createElement('div');
  holder.innerHTML = cardHtml(f, idx);
  const next = holder.firstElementChild;
  if (!next) {
    renderResults();
    return;
  }
  card.replaceWith(next);
  syncTextareas();
}

function cardHtml(f, idx) {
  const isCollapsed = f.collapsed !== false;

    const charCount = f.text ? f.text.replace(/\s/g, '').length : 0;
    const fileSize = f.file && f.file.size ? formatSize(f.file.size) : '';

    const statusLabel =
      f.status === 'pending' ? 'Ready to convert' :
      f.status === 'uploading' ? `Uploading ${f.progress || 0}%` :
      f.status === 'processing' ? `Reading text… ${f.progress || 0}%` :
      f.status === 'done' ? (charCount > 0 ? `✓ ${charCount.toLocaleString()} chars` : 'Converted') :
      'Failed';

    const progressWidth =
      f.status === 'processing' || f.status === 'uploading' ? `${f.progress || 0}%` :
      f.status === 'done' ? '100%' :
      '0%';

    return `
      <div class="result-card ${f.status === 'processing' ? 'processing' : ''} ${isCollapsed ? 'collapsed' : ''}" data-id="${f.id}">
        <div class="progress-bar">
          <div class="progress-fill" id="prog-${f.id}" style="width:${progressWidth}"></div>
        </div>

        <div class="card-header" onclick="toggleCard('${f.id}', event)">
          <div class="card-title">
            ${f.preview ? `<img src="${f.preview}" class="card-thumb" alt="" decoding="async" loading="lazy">` : '<div class="card-thumb"></div>'}
            <span class="card-name" title="${escapeHtml(f.name)}">${escapeHtml(f.name)}</span>
            ${fileSize ? `<span class="card-size">${fileSize}</span>` : ''}
            ${f.isPdf && f.numPages ? `<span class="card-size">${f.numPages}p</span>` : ''}
          </div>
          <div class="card-meta">
            ${f.preview && f.status !== 'uploading' && f.status !== 'processing' ? `<button type="button" class="card-hide" onclick="event.stopPropagation(); openMaskEditor('${f.id}')" title="Hide sensitive info" aria-label="Hide sensitive info">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" width="14" height="14">
                <path stroke-linecap="round" stroke-linejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
              </svg>
              <span class="card-hide-text">${t('hide_info', 'Hide info')}</span>
            </button>` : ''}
            ${f.status === 'processing' || f.status === 'uploading' ? '<div class="spinner" style="width:13px;height:13px;border-width:1.5px;"></div>' : ''}
            <span class="card-status ${f.status === 'done' ? 'done' : f.status === 'error' ? 'error' : ''}" id="status-${f.id}">${statusLabel}</span>
            ${f.status === 'error' ? `<button type="button" class="btn-retry" onclick="event.stopPropagation(); retryFile('${f.id}')" title="Try again">↻ Retry</button>` : ''}
            <span class="card-toggle">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" width="11" height="11">
                <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </span>
            <button class="card-remove" onclick="removeFile('${f.id}', event)" title="Remove">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" width="13" height="13">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div class="card-body-outer">
          <div class="card-body">
            <div class="card-image" onclick="openModal('${f.id}')">
              ${f.preview ? `<img src="${f.preview}" alt="" decoding="async" loading="lazy">` : '<div class="spinner"></div>'}
            </div>

            <div class="card-text">
              <textarea class="card-textarea"
                id="text-${f.id}"
                data-file-id="${f.id}"
                placeholder="Your text will appear here"
                ${f.status !== 'done' ? 'disabled' : ''}></textarea>

              <div class="card-footer">
                <div class="card-actions">
                  <span class="disable-tip" title="${f.text ? '' : 'OCR not finished yet'}">
                    <button class="btn" onclick="copyText('${f.id}')" ${!f.text ? 'disabled' : ''}>
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      Copy
                    </button>
                  </span>
                  <div class="download-dropdown">
                    <span class="disable-tip" title="${f.text ? '' : 'OCR not finished yet'}">
                      <button class="btn" onclick="toggleDownloadMenu('${f.id}', event)" ${!f.text ? 'disabled' : ''}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                        Download
                        <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/></svg>
                      </button>
                    </span>
                    <div class="download-menu" id="downloadMenu-${f.id}">
                      <div class="download-menu-item" onclick="downloadAs('${f.id}', 'txt')">
                        <span class="format-icon"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg></span> TXT <small>Plain text</small>
                      </div>
                      <div class="download-menu-item" onclick="downloadAs('${f.id}', 'md')">
                        <span class="format-icon"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 12.5 8 15l2 2.5"/><path d="m14 12.5 2 2.5-2 2.5"/></svg></span> MD <small>Markdown</small>
                      </div>
                      <div class="download-menu-item" onclick="downloadAs('${f.id}', 'html')">
                        <span class="format-icon"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/></svg></span> HTML <small>Web page</small>
                      </div>
                      <div class="download-menu-divider"></div>
                      <div class="download-menu-item" onclick="downloadAs('${f.id}', 'docx')">
                        <span class="format-icon"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M11 18h2"/><path d="M12 12v6"/><path d="M9 13v-.5a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 .5.5v.5"/></svg></span> DOCX <small>Word document</small>
                      </div>
                      <div class="download-menu-item" onclick="downloadAs('${f.id}', 'pdf')">
                        <span class="format-icon"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10V8a2.4 2.4 0 0 0-.706-1.704l-3.588-3.588A2.4 2.4 0 0 0 14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h4.35"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M16 14a2 2 0 0 0-2 2"/><path d="M16 22a2 2 0 0 1-2-2"/><path d="M20 14a2 2 0 0 1 2 2"/><path d="M20 22a2 2 0 0 0 2-2"/></svg></span> PDF <small>Document</small>
                      </div>
                      <div class="download-menu-item" onclick="downloadAs('${f.id}', 'epub')">
                        <span class="format-icon"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20"/></svg></span> EPUB <small>E-book</small>
                      </div>
                      <div class="download-menu-item" onclick="downloadAs('${f.id}', 'mobi')">
                        <span class="format-icon"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v16"/><path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z"/></svg></span> MOBI <small>Kindle book</small>
                      </div>
                    </div>
                  </div>
                </div>
                <div class="card-actions-right">
                  <span class="char-count">${f.status === 'error' && f.error ? escapeHtml(f.error) : (charCount > 0 ? charCount + ' chars' : '')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>`;
}

//
function toggleCard(id) {
  const card = document.querySelector(`.result-card[data-id="${id}"]`);
  if (!card) return;
  const isExpanding = card.classList.contains('collapsed');
  if (isExpanding) {
    document.querySelectorAll('.result-card:not(.collapsed)').forEach(c => c.classList.add('collapsed'));
  }
  card.classList.toggle('collapsed');

  const f = files.find(x => x.id == id);
  if (f) f.collapsed = card.classList.contains('collapsed');
}

//
function removeFile(id, event) {
  if (event) event.stopPropagation();
  const idx = files.findIndex(f => String(f.id) === String(id));
  if (idx < 0) return;
  const f = files[idx];

  if (f?.remoteFileId) {
    cancelPolling(f.remoteFileId);
  }
  releaseFilePreview(f);
  files.splice(idx, 1);

  const card = resultsGrid.querySelector(`.result-card[data-id="${f.id}"]`);
  if (card) card.remove();
  if (!files.length) {
    renderResults();
  } else {
    syncTextareas();
    updateResultsSummary();
  }
  updateUI();
}

//
function updateUI() {
  const hasPending = files.some(f => f.status === 'pending');
  const hasDone = files.some(f => f.status === 'done' && f.text);
  const hasFiles = files.length > 0;

  // Check if all files are PDFs
  const allFilesArePdf = hasFiles && files.every(f => f.isPdf);

  startBtn.disabled = !hasPending || isProcessing;
  copyAllBtn.disabled = !hasDone;
  downloadAllBtn.disabled = !hasDone;
  // Disabled buttons don't fire hover/title natively — carry the hint on the wrapper span
  if (startBtnTip) startBtnTip.title = startBtn.disabled ? (isProcessing ? t('processing', 'Processing...') : t('add_files_first', 'Add files first')) : '';
  if (copyAllBtnTip) copyAllBtnTip.title = copyAllBtn.disabled ? t('ocr_not_finished', 'OCR not finished yet') : '';
  if (downloadAllBtnTip) downloadAllBtnTip.title = downloadAllBtn.disabled ? t('ocr_not_finished', 'OCR not finished yet') : '';
  // Show actionBar whenever there are files selected
  actionBar.classList.toggle('visible', hasFiles);

  // Show Start Over button in actionBar only when there are results
  if (startOverBtnBefore) {
    startOverBtnBefore.style.display = hasDone ? 'inline-flex' : 'none';
  }
  // Only show Start Over in action bar (right side); hide duplicate below to avoid two stacked buttons
  if (startOverAfter) startOverAfter.style.display = 'none';

  startBtn.innerHTML = isProcessing
    ? `<div class="spinner" style="width:13px;height:13px;border-width:1.5px;"></div> ${t('processing', 'Processing...')}`
    : `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
         <path stroke-linecap="round" stroke-linejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
         <path stroke-linecap="round" stroke-linejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
       </svg> ${t('run_ocr', 'Run OCR')}`;
}

//
function updateProgressInline(localId, pct, statusText) {
  const fill = document.getElementById(`prog-${localId}`);
  const status = document.getElementById(`status-${localId}`);
  if (fill) fill.style.width = pct + '%';
  if (status && statusText) status.textContent = statusText;
}

//
startBtn.addEventListener('click', () => processPending());

async function processPending(onlyId) {
  if (isProcessing) {
    return;
  }
  
  const isId = typeof onlyId === 'string' || typeof onlyId === 'number';
  const pending = isId
    ? files.filter(f => f.id == onlyId && f.status === 'pending')
    : files.filter(f => f.status === 'pending');
  const total = pending.length;

  if (!pending.length) { 
    showToast(t('no_pending', 'No pending files to process'), 'error'); 
    return; 
  }

  isProcessing = true;
  abortProcessing = false;
  updateUI();

  globalProgress.classList.add('visible');
  globalProgressFill.style.width = '0%';
  globalProgressText.textContent = '0%';

  //
  const processFile = async (f) => {
    f.status = 'uploading';
    f.progress = 1;
    f.collapsed = false;
    updateSingleCard(f);

    try {
      const uploaded = await uploadViaBackend(f);
      f.remoteKey = uploaded.key;
      f.remoteFileId = uploaded.file_id;
      // The card may have been removed while the upload was in flight.
      if (!files.includes(f)) {
        return false;
      }
    } catch (e) {
      f.status = 'error';
      f.progress = 0;
      f.text = '';
      f.error = (e && e.message) ? e.message : 'Upload failed';
      if (f.error.indexOf('Failed to fetch') !== -1) f.error = 'Network error — please try again';
      if (f.error.indexOf('timed out') !== -1) f.error = 'Upload timed out — please try again';
      updateSingleCard(f);
      return false;
    }

    f.status = 'processing';
    f.progress = 10;
    updateSingleCard(f);

    try {
      // 文件已直传 R2，任务也已创建；接下来只剩状态轮询。
      await pollTaskUntilDone(f);
    } catch (e) {
      f.status = 'error';
      f.progress = 100;
      f.text = '';
      f.error = (e && e.message) ? e.message : 'OCR failed';
    }

    updateSingleCard(f);
    return f.status === 'done';
  };

  //
  const CONCURRENCY = 5;
  let done = 0;
  let running = 0;
  let index = 0;

  const pendingFiles = files.filter(f => f.status === 'pending');

  try {
    while (index < pendingFiles.length || running > 0) {
      //
      while (!abortProcessing && index < pendingFiles.length && running < CONCURRENCY) {
        const f = pendingFiles[index++];
        running++;
        
        processFile(f).then(() => {
          done++;
          running--;
          updateGlobal();
          updateUI();
        }).catch(() => {
          done++;
          running--;
          updateGlobal();
          updateUI();
        });
      }

      //
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    showToast(t('all_done', 'All files converted ✓'), 'success');
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  } finally {
    isProcessing = false;
    updateUI();
    setTimeout(() => globalProgress.classList.remove('visible'), 2000);
  }

  function updateGlobal() {
    const pct = Math.round((done / total) * 100);
    globalProgressFill.style.width = pct + '%';
    globalProgressText.textContent = pct + '%';
    globalProgressCount.textContent = `(${done}/${total})`;
  }
}

function retryFile(id) {
  const f = files.find(x => x.id == id);
  if (!f || f.status === 'uploading' || f.status === 'processing') return;
  f.status = 'pending';
  f.progress = 0;
  f.text = '';
  f.remoteKey = null;
  f.remoteFileId = null;
  f.collapsed = false;
  updateSingleCard(f);
  updateUI();
  processPending(f.id);
}

// 向本站接口发一次表单请求并解析 JSON（预签名与创建任务共用）。
function apiPostForm(path, params, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  return fetch(path, {
    method: 'POST',
    body: new URLSearchParams(params),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    credentials: 'same-origin',
    signal: ctrl.signal
  }).then(res => Promise.all([Promise.resolve(res), res.text()]).then(([r, text]) => {
    let json;
    try { json = JSON.parse(text); } catch (e) { json = null; }
    if (!r.ok || !json || !json.success) {
      const msg = (json && (json.message || json.error)) || ('HTTP ' + r.status + ' ' + r.statusText);
      const err = new Error(msg);
      err.code = (json && json.error) || '';
      err.status = r.status;
      throw err;
    }
    return json;
  })).finally(() => clearTimeout(timer));
}

// 文件直传 R2（预签名 PUT），字节不经过服务器；通过上传进度回调更新卡片百分比。
function putToR2(uploadUrl, file, contentType, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', contentType);
    if (xhr.upload) {
      xhr.upload.addEventListener('progress', e => {
        if (e.lengthComputable && onProgress) onProgress(Math.round(e.loaded / e.total * 100));
      });
    }
    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error('Storage rejected the upload (HTTP ' + xhr.status + ')'));
    });
    xhr.addEventListener('error', () => reject(new Error('Upload to storage failed — check your connection and try again')));
    xhr.addEventListener('abort', () => reject(new Error('Upload to storage timed out')));
    xhr.send(file);
  });
}

async function uploadViaBackend(f) {
  const file = f.file;
  if (!file) {
    throw new Error('No file to upload');
  }

  // Step 1: ask the server for a storage key and a presigned PUT URL.
  const presign = await apiPostForm(UPLOAD_API + '?op=upload', {
    file_name: f.name || file.name || 'file'
  }, 15000);
  const uploadUrl = presign.upload_url || presign.presigned_url;
  const key = presign.file_key || presign.key;
  if (!uploadUrl || !key) {
    throw new Error('Invalid upload response: missing upload url');
  }
  const contentType = presign.content_type || file.type || 'application/octet-stream';

  // Step 2: upload the file straight to storage with real progress.
  await putToR2(uploadUrl, file, contentType, pct => {
    if (files.includes(f)) {
      f.progress = Math.max(1, Math.min(99, pct));
      const bar = resultsGrid.querySelector('.result-card[data-id="' + f.id + '"] .progress-fill');
      if (bar) bar.style.width = f.progress + '%';
      const status = document.getElementById('status-' + f.id);
      if (status) status.textContent = 'Uploading ' + f.progress + '%';
    }
  });

  // Step 3: create the OCR task; the server verifies the stored object first.
  const task = await apiPostForm(UPLOAD_API + '?op=create-task', { file_key: key }, 45000);
  const fileId = task.file_id != null && task.file_id !== '' ? String(task.file_id) : key;

  return { key, file_id: fileId };
}

async function pollTaskUntilDone(f) {
  const start = Date.now();
  const fileId = String(f.remoteFileId || '');

  if (!fileId) {
    throw new Error('Missing file_id');
  }

  if (pollingTimers.has(fileId)) {
    cancelPolling(fileId);
  }

  return await new Promise((resolve, reject) => {
    let settled = false;
    let timer = null;

    const finish = (value) => {
      if (settled) return;
      settled = true;
      if (timer) clearInterval(timer);
      pollingTimers.delete(fileId);
      resolve(value);
    };
    const fail = (err) => {
      if (settled) return;
      settled = true;
      if (timer) clearInterval(timer);
      pollingTimers.delete(fileId);
      reject(err);
    };

    timer = setInterval(async () => {
      if (settled) return;
      const elapsed = Date.now() - start;
      
      try {
        if (elapsed > POLL_TIMEOUT_MS) {
          fail(new Error('Timeout after ' + elapsed + 'ms'));
          return;
        }

        const params = new URLSearchParams({
          action: 'check_task_status',
          file_id: fileId,
          filename: String(f.remoteKey || '')
        });

        const requestUrl = `${UPLOAD_API}?op=status&${params.toString()}`;

        const res = await fetch(requestUrl, { method: 'GET' });

        if (!res.ok) {
          // Continue trying, don't fail directly
        } else {
          try {
            const responseText = await res.text();
            let json;
            try {
              json = JSON.parse(responseText);
            } catch (e) {
              json = null;
            }

            if (json) {
              const data = json?.data || json || {};
              const status = (data.status || data.state || '').toString().toLowerCase();

              if (status === 'completed') {
                f.status = 'done';
                f.progress = 100;
                // prefer the full data from the result object, fall back to the text field
                f._taskResult = data.result || data || {};
                f.text = f._taskResult.ocr_text || f._taskResult.text || f._taskResult.content || '';
                finish();
                return;
              }

              if (status.includes('fail') || status.includes('error')) {
                f.status = 'error';
                f.progress = 100;
                f.text = '';
                f._taskResult = data.result || data || {};
                finish();
                return;
              }

              const pct = Math.min(95, 10 + Math.round((elapsed / POLL_TIMEOUT_MS) * 85));
              f.progress = pct;
              updateProgressInline(f.id, pct);
            }
          } catch (e) {
            // Continue polling
          }
        }
      } catch (e) {
        // Continue polling
      }
    }, POLL_INTERVAL_MS);

    pollingTimers.set(fileId, { timer, cancel: () => finish({ cancelled: true }) });
  });
}

//
function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  }
  return new Promise((resolve, reject) => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      resolve();
    } catch (e) {
      reject(e);
    } finally {
      document.body.removeChild(ta);
    }
  });
}

//
function copyText(id) {
  const f = files.find(x => x.id == id);
  if (!f?.text) return;
  copyToClipboard(f.text).then(() => showToast(t('copied', 'Copied'), 'success')).catch(() => showToast(t('copy_failed', 'Copy failed'), 'error'));
}

//
copyAllBtn.addEventListener('click', () => {
  const all = files
    .filter(f => f.status === 'done' && f.text)
    .map(f => `--- ${f.name} ---\n${f.text}`)
    .join('\n\n');
  if (!all) return;
  copyToClipboard(all).then(() => showToast(t('all_copied', 'All results copied'), 'success')).catch(() => showToast(t('copy_failed', 'Copy failed'), 'error'));
});

//
async function downloadAll(format) {
  const done = files.filter(f => f.status === 'done' && f.text);
  if (!done.length) return;

  // Close any open dropdown menus
  document.querySelectorAll('.download-menu').forEach(menu => {
    menu.classList.remove('visible');
    menu.removeAttribute('style');
  });

  const stamp = new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-');
  try {
    if (format === 'zip') {
      await loadScript('/js/jszip.min.js');
      const zip = new JSZip();
      done.forEach(f => zip.file(sanitizeFileName(f.name) + '.txt', f.text));
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      localDownload(blob, `imagetotext.my.all_results_${stamp}.zip`);
    } else {
      const all = done
        .map(f => `--------------------${f.name}--------------------\n${f.text}`)
        .join('\n\n');
      localDownload(new Blob([all], { type: 'text/plain;charset=utf-8' }), `imagetotext.my.all_results_${stamp}.txt`);
    }
    showToast(t('all_downloaded', 'All results downloaded'), 'success');
  } catch (error) {
    console.error('[downloadAll]', error);
    showToast(t('download_failed', 'Download failed'), 'error');
  }
}

// Sanitize file name for cross-platform safety (Windows illegal chars)
function sanitizeFileName(name) {
  return String(name || 'result').replace(/[\\/:*?"<>|]/g, '_').trim() || 'result';
}

//
function downloadText(id) {
  downloadAs(id, 'txt');
}

// ── result cache (in-memory) ─────────────────────────────────────────────────
const _resultCache = new Map(); // fileId → taskResult object

// ── local (Blob) download helpers ────────────────────────────────────────────
function localDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// ── server-side download (docx / pdf / epub / mobi) ──────────────────────────
async function serverDownload(f, format) {
  const ocrText = f.text || '';

  // prefer metadata from _taskResult, otherwise build from f itself
  const taskResult = f._taskResult || {};
  const originalName = taskResult.original_name || f.name || 'document';

  const res = await fetch('/act-download.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      text: ocrText,
      original_name: originalName,
      format,
    })
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Server download failed (${res.status}): ${text}`);
  }
  return await res.blob();
}

// ── main download dispatcher ──────────────────────────────────────────────────
async function downloadAs(id, format) {
  const f = files.find(x => x.id == id);
  if (!f) return;

  const text = f.text || '';
  const baseName = (f.name || 'document').replace(/\.[^.]+$/, '');

  // Close any open dropdown menus
  document.querySelectorAll('.download-menu').forEach(menu => {
    menu.classList.remove('visible');
    menu.removeAttribute('style');
  });

  let extension = format;
  let blob;

  try {
    switch (format) {
      // ── Pure front-end Blob (no server request) ───────────────────────────────
      case 'txt':
        blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        break;

      case 'md':
        blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
        break;

      case 'html': {
        const htmlContent = `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>${escapeHtml(baseName)}</title></head>
<body><pre>${escapeHtml(text)}</pre></body>
</html>`;
        blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
        break;
      }

      // ── Server-side format conversion (needs PhpWord / mPDF) ────────────────────
      case 'docx':
      case 'pdf':
      case 'epub':
      case 'mobi':
        blob = await serverDownload(f, format);
        if (format === 'mobi') {
          showToast('MOBI not supported, downloading as EPUB', 'info');
          extension = 'epub';
        }
        break;

      default:
        blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        extension = 'txt';
    }

    localDownload(blob, `${baseName}.${extension}`);
    showToast(`Downloaded as ${extension.toUpperCase()}`, 'success');

  } catch (error) {
    console.error('[downloadAs]', error);
    showToast(`Failed to generate ${format.toUpperCase()}, downloading as TXT`, 'error');
    const fallbackBlob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    localDownload(fallbackBlob, `${baseName}.txt`);
  }
}

// Generate real DOCX file
async function generateDocx(textContent, fileName) {
  // Try to get docx from different possible namespaces
  const docxLib = docx || window.docx || window.docxModule;
  if (!docxLib) {
    throw new Error('docx library not loaded');
  }

  const { Document, Packer, Paragraph, TextRun } = docxLib;

  // Split text into paragraphs
  const paragraphs = textContent.split('\n').filter(line => line.trim()).map(line => {
    return new Paragraph({
      children: [
        new TextRun({
          text: line,
          font: 'Calibri',
          size: 22, // 11pt
        })
      ],
      spacing: {
        after: 200,
      },
    });
  });

  // If no paragraphs, add empty one
  if (paragraphs.length === 0) {
    paragraphs.push(new Paragraph({
      children: [new TextRun({ text: '' })],
    }));
  }

  const doc = new Document({
    sections: [{
      properties: {},
      children: paragraphs,
    }],
  });

  // docx v8.x uses Packer.toBlob instead of Packer.toArrayBuffer
  const blob = await Packer.toBlob(doc);

  return blob;
}

// Generate real PDF file
async function generatePdf(textContent, fileName) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Configure font
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);

  // Split text into lines that fit the page width
  const pageWidth = 190; // A4 width minus margins
  const pageHeight = 280; // A4 height minus margins
  const lineHeight = 6;
  const marginLeft = 10;
  const marginTop = 10;

  // Split text by newlines and wrap each line
  const lines = textContent.split('\n');
  let currentY = marginTop;

  for (const line of lines) {
    if (!line.trim()) {
      currentY += lineHeight;
      continue;
    }

    const wrappedLines = doc.splitTextToSize(line, pageWidth);

    for (const wrappedLine of wrappedLines) {
      if (currentY + lineHeight > pageHeight) {
        doc.addPage();
        currentY = marginTop;
      }

      doc.text(wrappedLine, marginLeft, currentY);
      currentY += lineHeight;
    }
  }

  const arrayBuffer = doc.output('arraybuffer');
  return new Blob([arrayBuffer], { type: 'application/pdf' });
}

// Generate real EPUB file
async function generateEpub(textContent, fileName) {
  const zip = new JSZip();

  const title = fileName.replace(/\.[^.]+$/, '');
  const author = 'ImageToText';
  const uuid = 'urn:uuid:' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
  const now = new Date().toISOString();

  // Escape XML special characters
  const escapeXml = (str) => {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  };

  // mimetype (must be first and uncompressed)
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });

  // container.xml
  zip.file('META-INF/container.xml', `<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`);

  // content.opf
  zip.file('OEBPS/content.opf', `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="bookid" version="2.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:opf="http://www.idpf.org/2007/opf">
    <dc:title>${escapeXml(title)}</dc:title>
    <dc:creator>${escapeXml(author)}</dc:creator>
    <dc:language>en</dc:language>
    <dc:identifier id="bookid" opf:scheme="UUID">${uuid}</dc:identifier>
    <dc:date>${now}</dc:date>
  </metadata>
  <manifest>
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
    <item id="content" href="content.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine toc="ncx">
    <itemref idref="content"/>
  </spine>
</package>`);

  // toc.ncx
  zip.file('OEBPS/toc.ncx', `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE ncx PUBLIC "-//NISO//DTD ncx 2005-1//EN" "http://www.daisy.org/z3986/2005/ncx-2005-1.dtd">
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="${uuid}"/>
    <meta name="dtb:depth" content="1"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle>
    <text>${escapeXml(title)}</text>
  </docTitle>
  <navMap>
    <navPoint id="navpoint-1" playOrder="1">
      <navLabel>
        <text>${escapeXml(title)}</text>
      </navLabel>
      <content src="content.xhtml"/>
    </navPoint>
  </navMap>
</ncx>`);

  // content.xhtml
  const escapedContent = escapeXml(textContent);
  zip.file('OEBPS/content.xhtml', `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN" "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <title>${escapeXml(title)}</title>
  <style>
    body { font-family: Georgia, serif; margin: 5%; line-height: 1.6; }
    p { text-indent: 1.5em; margin: 0.5em 0; }
  </style>
</head>
<body>
  <h1>${escapeXml(title)}</h1>
  <pre style="white-space: pre-wrap; word-wrap: break-word;">${escapedContent}</pre>
</body>
</html>`);

  // Generate the zip file
  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 }
  });

  return zipBlob;
}

// Helper function to escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Toggle download dropdown menu
function toggleDownloadMenu(id, event) {
  const menu = document.getElementById(`downloadMenu-${id}`);
  if (!menu) return;
  if (event) event.stopPropagation();

  // Close all other menus first
  document.querySelectorAll('.download-menu').forEach(m => {
    if (m !== menu) {
      m.classList.remove('visible');
      m.removeAttribute('style');
    }
  });

  const willShow = !menu.classList.contains('visible');
  menu.classList.toggle('visible', willShow);
  if (!willShow) {
    menu.removeAttribute('style');
    return;
  }

  // Position as a fixed popup so card overflow:hidden cannot clip it
  const btn = menu.closest('.download-dropdown')?.querySelector('.btn');
  if (!btn) return;
  const rect = btn.getBoundingClientRect();
  menu.style.position = 'fixed';
  menu.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - menu.offsetWidth - 8)) + 'px';
  const menuHeight = menu.offsetHeight;
  const spaceBelow = window.innerHeight - rect.bottom - 8;
  const spaceAbove = rect.top - 8;
  if (spaceBelow >= menuHeight || spaceBelow >= spaceAbove) {
    menu.style.top = (rect.bottom + 4) + 'px';
  } else {
    menu.style.top = Math.max(8, rect.top - menuHeight - 4) + 'px';
  }
}

// Toggle Download All dropdown menu (same fixed-position logic as card menus)
function toggleDownloadAllMenu(event) {
  const menu = document.getElementById('downloadAllMenu');
  if (!menu) return;
  if (event) event.stopPropagation();

  // Close all other menus first
  document.querySelectorAll('.download-menu').forEach(m => {
    if (m !== menu) {
      m.classList.remove('visible');
      m.removeAttribute('style');
    }
  });

  const willShow = !menu.classList.contains('visible');
  menu.classList.toggle('visible', willShow);
  if (!willShow) {
    menu.removeAttribute('style');
    return;
  }

  const btn = menu.closest('.download-dropdown')?.querySelector('.btn');
  if (!btn) return;
  const rect = btn.getBoundingClientRect();
  menu.style.position = 'fixed';
  menu.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - menu.offsetWidth - 8)) + 'px';
  const menuHeight = menu.offsetHeight;
  const spaceBelow = window.innerHeight - rect.bottom - 8;
  const spaceAbove = rect.top - 8;
  if (spaceBelow >= menuHeight || spaceBelow >= spaceAbove) {
    menu.style.top = (rect.bottom + 4) + 'px';
  } else {
    menu.style.top = Math.max(8, rect.top - menuHeight - 4) + 'px';
  }
}

// Close download menus when clicking outside
document.addEventListener('click', (e) => {
  if (!e.target.closest('.download-dropdown')) {
    document.querySelectorAll('.download-menu').forEach(menu => {
      menu.classList.remove('visible');
      menu.removeAttribute('style');
    });
  }
});

// Close download menus when scrolling so the fixed popup never drifts
window.addEventListener('scroll', () => {
  document.querySelectorAll('.download-menu.visible').forEach(menu => {
    menu.classList.remove('visible');
    menu.removeAttribute('style');
  });
}, true);

// Start Over button functionality - refresh the page
function startOver() {
  if (!files.length) return;

  abortProcessing = true;
  cancelAllPolling();
  window.location.reload();
}

if (startOverBtnBefore) startOverBtnBefore.addEventListener('click', startOver);
if (startOverBtnAfter) startOverBtnAfter.addEventListener('click', startOver);

//
clearBtn.addEventListener('click', () => {
  if (!files.length) return;
  if (!confirm(t('confirm_clear', 'Clear all files?'))) return;

  abortProcessing = true;
  cancelAllPolling();

  files.forEach(releaseFilePreview);
  files = [];

  renderResults();
  updateUI();
  showToast(t('cleared', 'Cleared'), 'success');
});

//
function showToast(msg, type = '') {
  toast.textContent = msg;
  toast.className = 'toast visible ' + type;
  setTimeout(() => toast.classList.remove('visible'), 2500);
}

//
window.openModal = openModal;
window.closeModal = closeModal;
window.openMaskEditor = openMaskEditor;
window.retryFile = retryFile;
window.toggleCard = toggleCard;
window.removeFile = removeFile;
window.copyText = copyText;
window.downloadAs = downloadAs;
window.toggleDownloadMenu = toggleDownloadMenu;
window.toggleDownloadAllMenu = toggleDownloadAllMenu;
window.downloadAll = downloadAll;

// ── Language Switcher ──
const langSwitchers = document.querySelectorAll('.lang-switcher');
langSwitchers.forEach((switcher) => {
  const btn = switcher.querySelector('.lang-btn');
  const dropdown = switcher.querySelector('.lang-dropdown');
  if (!btn || !dropdown) return;
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = switcher.classList.contains('open');
    document.querySelectorAll('.lang-switcher.open').forEach((s) => {
      s.classList.remove('open');
      const d = s.querySelector('.lang-dropdown');
      if (d) d.classList.remove('show');
    });
    if (!isOpen) {
      switcher.classList.add('open');
      dropdown.classList.add('show');
    }
  });
});
document.addEventListener('click', () => {
  document.querySelectorAll('.lang-switcher.open').forEach((s) => {
    s.classList.remove('open');
    const d = s.querySelector('.lang-dropdown');
    if (d) d.classList.remove('show');
  });
});

}); // DOMContentLoaded end
