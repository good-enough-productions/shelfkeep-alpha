import {
  EXPORT_PRESETS,
  MAX_IMAGES,
  MAX_VIDEO_SAMPLES,
  TEMPLATES,
  applyAiCaptions,
  buildAiCaptionPrompt,
  buildShareWarningText,
  buildViewEntries,
  canUseWebCodecsSampler,
  chooseTemplate,
  compareCropFingerprints,
  countHeicFiles,
  createCropFingerprint,
  detectVideoCodecHint,
  escapeHtml,
  estimateExportBytes,
  estimateFrameSharpness,
  formatBytes,
  formatVideoPreflight,
  friendlyAlbumTitle,
  mapPositionAcrossModes,
  meanFrameDifference,
  normalizeRotation,
  sampleFrameTimes,
  searchItems,
  selectPausePlateaus,
  slugify,
  sortPhotoFiles,
  titleFromFilename,
} from "./album-core.js?v=1.8.0";
import { buildPortableAlbumDocument } from "./portable-export.js?v=1.8.0";
import { cropNormalizedBox, detectPrintBoxes, estimateSkinToneRatio, isBlankAlbumPage, isLikelyTabletopFrame, sampleCoverTheme, sampleCoverThemeFromBox } from "./photo-cropper.js?v=1.8.0";
import { createSampleAlbumBlobs } from "./sample-album.js?v=1.8.0";

const APP_VERSION = "1.8.0";
const DB_NAME = "shelfkeep-public-alpha";
const DB_STORE = "albums";
const MAX_VIDEO_BYTES = 3 * 1024 ** 3;
const MAX_IMAGE_BATCH_BYTES = 2 * 1024 ** 3;
const LARGE_EXPORT_BYTES = 120 * 1024 ** 2;
const EXPORT_NOTE_BYTES = 15 * 1024 ** 2;
const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "avif"]);
const VIDEO_EXTENSIONS = new Set(["mp4", "webm", "mov", "m4v"]);
const TILTS = [-0.7, 0.5, -0.35, 0.8];

const state = {
  source: "photos",
  selection: {
    photos: [],
    video: null,
  },
  album: null,
  mode: "double",
  position: 0,
  turnDirection: null,
  lightboxIndex: 0,
  cropMode: false,
  cropSelection: null,
  exportPreset: "full",
  objectUrls: new Set(),
  remember: true,
  previousRemember: null,
  removedStack: [],
  lastDialogTrigger: null,
  busy: false,
};

const elements = {
  form: document.getElementById("album-form"),
  title: document.getElementById("album-title"),
  template: document.getElementById("template-select"),
  tierInputs: Array.from(document.querySelectorAll('input[name="album-tier"]')),
  twinCoverField: document.getElementById("twin-cover-field"),
  coverFile: document.getElementById("cover-file"),
  photoFiles: document.getElementById("photo-files"),
  folderFiles: document.getElementById("folder-files"),
  videoFile: document.getElementById("video-file"),
  photoDropzone: document.getElementById("photo-dropzone"),
  videoDropzone: document.getElementById("video-dropzone"),
  photoSelectionCopy: document.getElementById("photo-selection-copy"),
  videoSelectionCopy: document.getElementById("video-selection-copy"),
  photoPanel: document.getElementById("photo-source-panel"),
  videoPanel: document.getElementById("video-source-panel"),
  sourceTabs: Array.from(document.querySelectorAll(".source-tab")),
  buildButton: document.getElementById("build-album-button"),
  formError: document.getElementById("form-error"),
  progress: document.getElementById("build-progress"),
  progressLabel: document.getElementById("progress-label"),
  progressPercent: document.getElementById("progress-percent"),
  progressBar: document.getElementById("progress-bar"),
  remember: document.getElementById("remember-album"),
  workspace: document.getElementById("album-workspace"),
  albumEyebrow: document.getElementById("album-eyebrow"),
  albumHeading: document.getElementById("album-heading"),
  editAlbumTitle: document.getElementById("edit-album-title"),
  albumTitleEditor: document.getElementById("album-title-editor"),
  albumTitleInput: document.getElementById("album-title-input"),
  saveAlbumTitle: document.getElementById("save-album-title"),
  cancelAlbumTitle: document.getElementById("cancel-album-title"),
  albumSubheading: document.getElementById("album-subheading"),
  stage: document.getElementById("album-stage"),
  stageShell: document.getElementById("album-stage-shell"),
  pageJump: document.getElementById("page-jump"),
  previousPage: document.getElementById("previous-page"),
  nextPage: document.getElementById("next-page"),
  viewButtons: Array.from(document.querySelectorAll(".view-button")),
  search: document.getElementById("album-search"),
  searchResults: document.getElementById("search-results"),
  indexList: document.getElementById("album-index-list"),
  fullscreen: document.getElementById("fullscreen-button"),
  exportPreset: document.getElementById("export-preset"),
  exportSizeNote: document.getElementById("export-size-note"),
  copyShareNote: document.getElementById("copy-share-note"),
  copyAiPrompt: document.getElementById("copy-ai-prompt"),
  openAiCaptions: document.getElementById("open-ai-captions"),
  aiCaptionsDialog: document.getElementById("ai-captions-dialog"),
  closeAiCaptions: document.getElementById("close-ai-captions"),
  aiCaptionsInput: document.getElementById("ai-captions-input"),
  applyAiCaptions: document.getElementById("apply-ai-captions"),
  copyAiPromptModal: document.getElementById("copy-ai-prompt-modal"),
  rotatePhoto: document.getElementById("rotate-photo"),
  downloadAlbum: document.getElementById("download-album"),
  clearAlbum: document.getElementById("clear-album"),
  dialog: document.getElementById("photo-dialog"),
  dialogImageWrap: document.getElementById("dialog-image-wrap"),
  cropControls: document.getElementById("crop-controls"),
  cropAddNew: document.getElementById("crop-add-new"),
  cropReplaceCurrent: document.getElementById("crop-replace-current"),
  cropCancel: document.getElementById("crop-cancel"),
  cropPhotoToggle: document.getElementById("crop-photo-toggle"),
  replacePhoto: document.getElementById("replace-photo"),
  replacePhotoFile: document.getElementById("replace-photo-file"),
  deletePhoto: document.getElementById("delete-photo"),
  dialogSplitTip: document.getElementById("dialog-split-tip"),
  dialogTitle: document.getElementById("dialog-title"),
  dialogCaption: document.getElementById("dialog-caption"),
  dialogPosition: document.getElementById("dialog-position"),
  dialogSource: document.getElementById("dialog-source"),
  dialogPrevious: document.getElementById("dialog-previous"),
  dialogNext: document.getElementById("dialog-next"),
  downloadPhoto: document.getElementById("download-photo"),
  savePhotoNote: document.getElementById("save-photo-note"),
  closeDialog: document.getElementById("close-photo-dialog"),
  toast: document.getElementById("toast"),
  heroSample: document.getElementById("hero-sample-button"),
  intakeSample: document.getElementById("intake-sample-button"),
  restoreSlider: document.getElementById("restore-slider"),
  restoreCompare: document.getElementById("restore-compare"),
  openInquiry: document.getElementById("open-inquiry-dialog"),
  inquiryDialog: document.getElementById("inquiry-dialog"),
  closeInquiry: document.getElementById("close-inquiry-dialog"),
  inquiryService: document.getElementById("inquiry-service"),
  inquiryCount: document.getElementById("inquiry-count"),
  inquiryNotes: document.getElementById("inquiry-notes"),
  inquiryPreview: document.getElementById("inquiry-preview"),
  copyInquiry: document.getElementById("copy-inquiry"),
  mailtoInquiry: document.getElementById("mailto-inquiry"),
  inquirySource: document.getElementById("inquiry-source"),
  workspaceTemplate: document.getElementById("workspace-template"),
  workspaceCoverStyle: document.getElementById("workspace-cover-style"),
  workspaceLayout: document.getElementById("workspace-layout"),
  photoPreflight: document.getElementById("photo-preflight"),
  videoPreflight: document.getElementById("video-preflight"),
  videoContentType: document.getElementById("video-content-type"),
  videoAutocrop: document.getElementById("video-autocrop"),
  videoAutocropWrap: document.getElementById("video-autocrop-wrap"),
  frameCuration: document.getElementById("frame-curation"),
  curationCount: document.getElementById("curation-count"),
  curationList: document.getElementById("frame-curation-list"),
  undoRemoveFrame: document.getElementById("undo-remove-frame"),
};

function yieldToMain() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function releaseCanvas(canvas) {
  if (canvas) {
    canvas.width = 0;
    canvas.height = 0;
  }
}

function createId(prefix = "item") {
  if (globalThis.crypto?.randomUUID) return `${prefix}-${globalThis.crypto.randomUUID()}`;
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function fileExtension(file) {
  return String(file?.name || "").split(".").pop().toLowerCase();
}

function isSupportedImage(file) {
  return Boolean(file) && (
    String(file.type || "").startsWith("image/")
    && ["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)
    || IMAGE_EXTENSIONS.has(fileExtension(file))
  );
}

function isSupportedVideo(file) {
  return Boolean(file) && (
    String(file.type || "").startsWith("video/")
    && ["video/mp4", "video/webm", "video/quicktime"].includes(file.type)
    || VIDEO_EXTENSIONS.has(fileExtension(file))
  );
}

function showToast(message, duration = 3600) {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => elements.toast.classList.remove("show"), duration);
}

function showFormError(message) {
  elements.formError.textContent = message;
  elements.formError.hidden = !message;
}

function setProgress(label, value, visible = true) {
  const normalized = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
  elements.progress.hidden = !visible;
  elements.progressLabel.textContent = label;
  elements.progressPercent.textContent = `${normalized}%`;
  elements.progressBar.value = normalized;
  elements.progressBar.textContent = `${normalized}%`;
}

function setBusy(busy) {
  state.busy = busy;
  elements.buildButton.disabled = busy;
  elements.downloadAlbum.disabled = busy;
  elements.buildButton.textContent = busy ? "Building locally..." : "Build my digital album";
  if (!busy && state.album) updateExportEstimate();
}

function tierValue() {
  return elements.tierInputs.find((input) => input.checked)?.value || "replica";
}

function selectedTotalBytes(files) {
  return Array.from(files || []).reduce((total, file) => total + Number(file.size || 0), 0);
}

function inferTitle(files) {
  const first = Array.from(files || [])[0];
  const relativePath = first?.webkitRelativePath || "";
  if (relativePath.includes("/")) {
    return friendlyAlbumTitle(relativePath.split("/")[0], "Family Keepsake Album");
  }
  if (!first) return "Family Keepsake Album";
  return friendlyAlbumTitle(first.name, "Family Keepsake Album").replace(/\s+(Img|Image|Photo|Scan)\s+\d+$/i, "");
}

function setSource(source) {
  state.source = source;
  for (const tab of elements.sourceTabs) {
    const active = tab.dataset.source === source;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  }
  elements.photoPanel.hidden = source !== "photos";
  elements.videoPanel.hidden = source !== "video";
  showFormError("");
}

function updatePhotoSelection(files) {
  const accepted = sortPhotoFiles(files).filter(isSupportedImage);
  const rejected = Array.from(files || []).filter((file) => !isSupportedImage(file));
  const heicCount = countHeicFiles(rejected);
  if (heicCount > 0) {
    const otherRejected = rejected.length - heicCount;
    const suffix = otherRejected > 0 ? ` Also skipped ${otherRejected} other unsupported file${otherRejected === 1 ? "" : "s"}.` : "";
    showFormError(`Skipped ${heicCount} iPhone HEIC/HEIF photo${heicCount === 1 ? "" : "s"} — export or share as JPG, PNG, WebP, or AVIF so this browser can process them locally.${suffix}`);
  } else if (rejected.length) {
    showFormError(`Skipped ${rejected.length} unsupported file${rejected.length === 1 ? "" : "s"}. Choose JPG, PNG, WebP, or AVIF images.`);
  } else {
    showFormError("");
  }
  const clearPhotoPreflight = () => {
    if (!elements.photoPreflight) return;
    elements.photoPreflight.textContent = "";
    elements.photoPreflight.classList.remove("is-warning");
    elements.photoPreflight.hidden = true;
  };
  if (accepted.length > MAX_IMAGES) {
    state.selection.photos = [];
    clearPhotoPreflight();
    elements.photoSelectionCopy.textContent = `The beta accepts up to ${MAX_IMAGES} images at a time.`;
    showFormError(`This selection contains ${accepted.length} images. Please choose ${MAX_IMAGES} or fewer.`);
    return;
  }
  const bytes = selectedTotalBytes(accepted);
  if (bytes > MAX_IMAGE_BATCH_BYTES) {
    state.selection.photos = [];
    clearPhotoPreflight();
    elements.photoSelectionCopy.textContent = "This folder is too large for the browser-only beta.";
    showFormError(`The selected images total ${formatBytes(bytes)}. Keep one batch below 2 GB for this beta.`);
    return;
  }
  state.selection.photos = accepted;
  if (!accepted.length) {
    clearPhotoPreflight();
    elements.photoSelectionCopy.textContent = "or choose loose images, scanned pages, or a whole folder.";
    return;
  }
  const sourceName = accepted[0].webkitRelativePath?.split("/")[0];
  elements.photoSelectionCopy.textContent = `${accepted.length} image${accepted.length === 1 ? "" : "s"} selected${sourceName ? ` from ${sourceName}` : ""} - ${formatBytes(bytes)}.`;
  if (elements.photoPreflight) {
    if (accepted.length > 40 || bytes > 150 * 1024 * 1024) {
      elements.photoPreflight.textContent = `Large batch (${accepted.length} photos, ${formatBytes(bytes)}): older phones run smoothest at 20–40 photos per batch (desktop handles up to ${MAX_IMAGES}). ShelfKeep will automatically downscale images to protect browser memory.`;
      elements.photoPreflight.classList.add("is-warning");
      elements.photoPreflight.hidden = false;
    } else {
      clearPhotoPreflight();
    }
  }
  if (!elements.title.value.trim()) elements.title.value = inferTitle(accepted);
}

function updateVideoPreflight(file) {
  if (!elements.videoPreflight) return;
  if (!file) {
    elements.videoPreflight.textContent = "";
    elements.videoPreflight.classList.remove("is-warning");
    elements.videoPreflight.hidden = true;
    return;
  }
  const codecHint = detectVideoCodecHint(file.name);
  const probeUrl = URL.createObjectURL(file);
  const probe = document.createElement("video");
  probe.preload = "metadata";
  probe.muted = true;
  elements.videoPreflight.textContent = `Checking ${file.name} (${formatBytes(file.size)}) locally...`;
  elements.videoPreflight.classList.toggle("is-warning", Boolean(codecHint));
  elements.videoPreflight.hidden = false;
  const cleanup = () => {
    probe.removeAttribute("src");
    probe.load();
    URL.revokeObjectURL(probeUrl);
  };
  const metadataPromise = waitForMediaEvent(probe, "loadedmetadata", 10000, "Reading video length");
  probe.src = probeUrl;
  probe.load();
  metadataPromise
    .then(() => {
      if (state.selection.video !== file) return;
      const info = formatVideoPreflight(probe.duration, file.size, MAX_VIDEO_SAMPLES, file.name);
      const base = `Detected ${info.durationLabel} video — ShelfKeep will sample up to ${info.sampleCount} frames (~1 every ${info.spacingSeconds}s).`;
      elements.videoPreflight.textContent = info.warning ? `${base} ${info.warning}` : base;
      elements.videoPreflight.classList.toggle("is-warning", Boolean(info.warning));
      elements.videoPreflight.hidden = false;
    })
    .catch(() => {
      if (state.selection.video !== file) return;
      const fallback = codecHint || "Could not preview video length before building (try an H.264 MP4 or WebM if Chrome cannot decode this file).";
      elements.videoPreflight.textContent = codecHint ? `Could not preview video length before building. ${fallback}` : fallback;
      elements.videoPreflight.classList.add("is-warning");
      elements.videoPreflight.hidden = false;
    })
    .finally(cleanup);
}

function updateVideoSelection(files) {
  const file = Array.from(files || [])[0];
  if (!file || !isSupportedVideo(file)) {
    state.selection.video = null;
    updateVideoPreflight(null);
    elements.videoSelectionCopy.textContent = "MP4, WebM, or a browser-readable MOV. Start on the cover and pause on each page; ShelfKeep samples locally.";
    if (file) showFormError("Choose an MP4, WebM, or browser-readable MOV video.");
    return;
  }
  if (file.size > MAX_VIDEO_BYTES) {
    state.selection.video = null;
    updateVideoPreflight(null);
    showFormError(`That video is ${formatBytes(file.size)}. The alpha limit is 3 GB.`);
    return;
  }
  state.selection.video = file;
  elements.videoSelectionCopy.textContent = `${file.name} selected - ${formatBytes(file.size)}.`;
  if (!elements.title.value.trim()) elements.title.value = inferTitle([file]);
  showFormError("");
  updateVideoPreflight(file);
}

function updateTierUi() {
  const isTwin = tierValue() === "twin";
  elements.twinCoverField.hidden = !isTwin;
  elements.template.disabled = false;
  const label = elements.template.previousElementSibling;
  if (label) label.textContent = isTwin ? "Fallback album framing" : "Replica template";
  if (elements.videoAutocrop) {
    elements.videoAutocrop.disabled = isTwin;
    const span = elements.videoAutocrop.nextElementSibling;
    if (span) {
      span.textContent = isTwin
        ? "True-twin preview keeps full uncropped pages (switch to Close-enough replica to auto-crop prints)"
        : "Auto-crop individual photos from album pages for template view (uncheck to keep full raw pages)";
    }
  }
  elements.videoAutocropWrap?.classList.toggle("is-disabled", isTwin);
}

function bindDropzone(dropzone, onFiles) {
  dropzone.addEventListener("dragenter", (event) => {
    event.preventDefault();
    dropzone.classList.add("dragging");
  });
  dropzone.addEventListener("dragover", (event) => {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
  });
  dropzone.addEventListener("dragleave", (event) => {
    if (!dropzone.contains(event.relatedTarget)) dropzone.classList.remove("dragging");
  });
  dropzone.addEventListener("drop", (event) => {
    event.preventDefault();
    dropzone.classList.remove("dragging");
    onFiles(event.dataTransfer?.files || []);
  });
}

function waitForMediaEvent(media, eventName, timeoutMs, label) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const cleanup = () => {
      clearTimeout(timer);
      media.removeEventListener(eventName, handleEvent);
      media.removeEventListener("error", handleError);
    };
    const finish = (callback) => (value) => {
      if (settled) return;
      settled = true;
      cleanup();
      callback(value);
    };
    const handleEvent = finish(resolve);
    const handleError = finish(() => {
      const detail = media.error?.message || "the browser could not decode this media";
      reject(new Error(`${label}: ${detail}. Try an H.264 MP4 or a VP8/VP9 WebM video.`));
    });
    const timer = setTimeout(finish(() => reject(new Error(`${label} timed out. Try a shorter or browser-readable file.`))), timeoutMs);
    media.addEventListener(eventName, handleEvent, { once: true });
    media.addEventListener("error", handleError, { once: true });
  });
}

async function seekVideo(video, seconds) {
  const target = Math.max(0, Math.min(seconds, Math.max(0, video.duration - 0.01)));
  if (Math.abs(video.currentTime - target) < 0.005 && video.readyState >= 2) return;
  const event = waitForMediaEvent(video, "seeked", 12000, `Seeking to ${target.toFixed(1)} seconds`);
  video.currentTime = target;
  await event;
}

function canvasBlob(canvas, type = "image/jpeg", quality = 0.88) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("The browser could not encode one of the extracted images."));
    }, type, quality);
  });
}

function captureSignature(canvas, signatureCanvas) {
  const width = 24;
  const height = 16;
  signatureCanvas.width = width;
  signatureCanvas.height = height;
  const context = signatureCanvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(canvas, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height).data;
  const signature = new Uint8Array(width * height);
  for (let index = 0; index < signature.length; index += 1) {
    const offset = index * 4;
    signature[index] = Math.round(
      pixels[offset] * 0.2126
      + pixels[offset + 1] * 0.7152
      + pixels[offset + 2] * 0.0722,
    );
  }
  return signature;
}

async function captureVideoFrame(video, canvas, signatureCanvas, seconds) {
  await seekVideo(video, seconds);
  const width = Math.max(1, Math.round(canvas.width));
  const height = Math.max(1, Math.round(canvas.height));
  const context = canvas.getContext("2d", { alpha: false });
  context.drawImage(video, 0, 0, width, height);
  return captureSignature(canvas, signatureCanvas);
}

function signatureSharpness(signature, width = 24, height = 16) {
  if (!signature || signature.length < width * height) return 0;
  let total = 0;
  let count = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = y * width + x;
      if (x + 1 < width) {
        total += Math.abs(signature[idx] - signature[idx + 1]);
        count += 1;
      }
      if (y + 1 < height) {
        total += Math.abs(signature[idx] - signature[idx + width]);
        count += 1;
      }
    }
  }
  return count ? total / count / 255 : 0;
}

async function cropCanvasRegion(sourceCanvas, box, quality = 0.89) {
  const cropCanvas = document.createElement("canvas");
  cropCanvas.width = Math.max(2, box.sw);
  cropCanvas.height = Math.max(2, box.sh);
  try {
    const ctx = cropCanvas.getContext("2d", { alpha: false });
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, cropCanvas.width, cropCanvas.height);
    ctx.drawImage(sourceCanvas, box.sx, box.sy, box.sw, box.sh, 0, 0, cropCanvas.width, cropCanvas.height);
    const blob = await canvasBlob(cropCanvas, "image/jpeg", quality);
    return { blob, width: cropCanvas.width, height: cropCanvas.height };
  } finally {
    releaseCanvas(cropCanvas);
  }
}

async function extractVideoAlbum(file, { autoCrop = false, contentType = "auto" } = {}) {
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.preload = "auto";
  video.muted = true;
  video.playsInline = true;
  video.className = "visually-hidden";
  video.setAttribute("aria-hidden", "true");
  document.body.append(video);
  let canvas = null;
  let signatureCanvas = null;
  let analysisCanvas = null;

  try {
    setProgress("Reading video metadata...", 4);
    const metadataReady = waitForMediaEvent(video, "loadedmetadata", 20000, "Loading video metadata");
    video.src = objectUrl;
    video.load();
    await metadataReady;

    if (!Number.isFinite(video.duration) || video.duration <= 0) {
      throw new Error("This video has no readable duration. Try an H.264 MP4 or WebM video.");
    }
    if (!video.videoWidth || !video.videoHeight) {
      throw new Error("This browser could not decode the video picture track (common with iPhone HEVC .MOV files in Chrome). Try Safari or re-export the clip as an H.264 .MP4.");
    }

    const times = sampleFrameTimes(video.duration, MAX_VIDEO_SAMPLES);
    if (!times.length) throw new Error("The video is too short to sample.");

    const scale = Math.min(1, 1600 / Math.max(video.videoWidth, video.videoHeight));
    canvas = document.createElement("canvas");
    canvas.width = Math.max(2, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(2, Math.round(video.videoHeight * scale));
    signatureCanvas = document.createElement("canvas");
    if (autoCrop) {
      const aScale = Math.min(1, 360 / Math.max(canvas.width, canvas.height));
      analysisCanvas = document.createElement("canvas");
      analysisCanvas.width = Math.max(2, Math.round(canvas.width * aScale));
      analysisCanvas.height = Math.max(2, Math.round(canvas.height * aScale));
    }

    let cover = null;
    let coverTheme = null;
    let previousSignature = null;
    const candidates = [];

    for (let index = 0; index < times.length; index += 1) {
      await yieldToMain();
      const time = times[index];
      setProgress(
        autoCrop
          ? `Scanning frame ${index + 1} of ${times.length} (finding individual photos)...`
          : `Scanning frame ${index + 1} of ${times.length} (checking sharpness)...`,
        7 + (index / times.length) * 80,
      );

      let sampleTime = time;
      let firstSignature = await captureVideoFrame(video, canvas, signatureCanvas, sampleTime);
      let secondTime = Math.min(video.duration - 0.03, sampleTime + 0.18);
      let secondSignature = secondTime > sampleTime
        ? await captureVideoFrame(video, canvas, signatureCanvas, secondTime)
        : firstSignature;
      let motion = meanFrameDifference(firstSignature, secondSignature);
      if (motion >= 0.085 && sampleTime + 0.55 < video.duration - 0.1) {
        const retryTime = Math.min(video.duration - 0.25, sampleTime + 0.55);
        const retryFirst = await captureVideoFrame(video, canvas, signatureCanvas, retryTime);
        const retrySecondTime = Math.min(video.duration - 0.03, retryTime + 0.18);
        const retrySecond = retrySecondTime > retryTime
          ? await captureVideoFrame(video, canvas, signatureCanvas, retrySecondTime)
          : retryFirst;
        const retryMotion = meanFrameDifference(retryFirst, retrySecond);
        if (retryMotion < motion) {
          sampleTime = retryTime;
          secondTime = retrySecondTime;
          firstSignature = retryFirst;
          secondSignature = retrySecond;
          motion = retryMotion;
        }
      }
      const sharpness = signatureSharpness(secondSignature);
      const plateauSharpness = estimateFrameSharpness(secondSignature, 24, 16) || sharpness;
      let skinToneRatio = 0;
      const skinCanvas = document.createElement("canvas");
      try {
        skinCanvas.width = 96;
        skinCanvas.height = 96;
        const sCtx = skinCanvas.getContext("2d", { willReadFrequently: true });
        sCtx.drawImage(canvas, 0, 0, 96, 96);
        const sData = sCtx.getImageData(0, 0, 96, 96);
        skinToneRatio = estimateSkinToneRatio(sData.data, 96, 96);
      } catch {
        skinToneRatio = 0;
      } finally {
        releaseCanvas(skinCanvas);
      }
      const needsReview = motion >= 0.08 || sharpness < 0.025 || skinToneRatio >= 0.05;
      const sceneChange = previousSignature ? meanFrameDifference(previousSignature, secondSignature) : 1;
      const stableEnough = motion < 0.095;
      const changedEnough = sceneChange > 0.017;

      if (!cover) {
        const themeCanvas = document.createElement("canvas");
        try {
          themeCanvas.width = 160;
          themeCanvas.height = 160;
          const tCtx = themeCanvas.getContext("2d", { willReadFrequently: true });
          tCtx.drawImage(canvas, 0, 0, 160, 160);
          const tData = tCtx.getImageData(0, 0, 160, 160);
          coverTheme = sampleCoverTheme(tData.data, 160, 160);
        } catch {
          coverTheme = null;
        } finally {
          releaseCanvas(themeCanvas);
        }
        cover = {
          blob: await canvasBlob(canvas, "image/jpeg", 0.9),
          width: canvas.width,
          height: canvas.height,
          title: "Video cover frame",
          sourceName: file.name,
          timestamp: secondTime,
        };
      }

      if (stableEnough && changedEnough) {
        candidates.push({
          id: createId("frame"),
          title: `Video frame ${candidates.length + 1}`,
          caption: "",
          pageLabel: "Captured page",
          sourceName: `${file.name} at ${sampleTime.toFixed(1)}s`,
          timestamp: sampleTime,
          motion,
          sharpness,
          plateauSharpness,
          skinToneRatio,
          signature: new Uint8Array(secondSignature),
          needsReview,
          blob: await canvasBlob(canvas, "image/jpeg", 0.89),
          width: canvas.width,
          height: canvas.height,
        });
        previousSignature = new Uint8Array(secondSignature);
      } else if (!candidates.length && index === times.length - 1) {
        candidates.push({
          id: createId("frame"),
          title: "Video frame 1",
          caption: "",
          pageLabel: "Captured page",
          sourceName: `${file.name} at ${sampleTime.toFixed(1)}s`,
          timestamp: sampleTime,
          motion,
          sharpness,
          plateauSharpness,
          skinToneRatio,
          signature: new Uint8Array(secondSignature),
          needsReview: true,
          blob: await canvasBlob(canvas, "image/jpeg", 0.89),
          width: canvas.width,
          height: canvas.height,
        });
        previousSignature = new Uint8Array(secondSignature);
      }
    }

    if (!candidates.length) {
      throw new Error("No stable video frames were readable. Film with a short pause on each page and try again.");
    }

    // Group near-identical consecutive pause frames and keep the sharpest frame per plateau.
    const samplerMode = canUseWebCodecsSampler() ? "webcodecs-ready" : "htmlvideo";
    const dedupedCandidates = candidates.length > 2
      ? selectPausePlateaus(
          candidates.map((c) => ({ ...c, time: c.timestamp, sharpness: c.plateauSharpness })),
          { motionThreshold: 0.032, minPlateauLength: 1, maxSelected: MAX_VIDEO_SAMPLES },
        )
      : candidates;
    const effectiveCandidates = dedupedCandidates.length ? dedupedCandidates : candidates;

    const effectiveContentType = (contentType === "auto" && coverTheme?.isLikelyCover) ? "album" : contentType;
    const pages = (effectiveCandidates.length > 1 && coverTheme?.isLikelyCover)
      ? effectiveCandidates.slice(1)
      : effectiveCandidates;
    if (!cover) cover = pages[0];

    if (autoCrop && analysisCanvas) {
      const croppedItems = [];
      const deferredFallbacks = [];
      const acceptedCropSignatures = [];
      let pagesProcessed = 0;
      const aCtx = analysisCanvas.getContext("2d", { willReadFrequently: true });
      const workCanvas = document.createElement("canvas");
      const cropSigCanvas = document.createElement("canvas");
      const cropCheckCanvas = document.createElement("canvas");
      try {
        for (let pIdx = 0; pIdx < pages.length && croppedItems.length < MAX_IMAGES; pIdx += 1) {
          await yieldToMain();
          const page = pages[pIdx];
          const bitmap = await decodeBitmap(page.blob);
          const img = bitmap || await loadImageElement(page.blob);
          const fw = Number(bitmap?.width || img.naturalWidth || img.width || 0);
          const fh = Number(bitmap?.height || img.naturalHeight || img.height || 0);
          if (!fw || !fh) {
            bitmap?.close();
            continue;
          }
          workCanvas.width = fw;
          workCanvas.height = fh;
          const wCtx = workCanvas.getContext("2d", { alpha: false });
          wCtx.drawImage(img, 0, 0, fw, fh);
          bitmap?.close();

          aCtx.drawImage(workCanvas, 0, 0, analysisCanvas.width, analysisCanvas.height);
          const imageData = aCtx.getImageData(0, 0, analysisCanvas.width, analysisCanvas.height);
          if (pages.length > 1 && isBlankAlbumPage(imageData.data, analysisCanvas.width, analysisCanvas.height)) {
            continue;
          }
          pagesProcessed += 1;
          const isLooseFrame = effectiveContentType === "loose"
            || (effectiveContentType === "auto" && isLikelyTabletopFrame(imageData.data, analysisCanvas.width, analysisCanvas.height));
          const detected = detectPrintBoxes(imageData.data, analysisCanvas.width, analysisCanvas.height, {
            contentType: isLooseFrame ? "loose" : effectiveContentType,
          });
          if (detected.length && (!coverTheme || coverTheme.isNeutralFallback)) {
            const cropTheme = sampleCoverThemeFromBox(imageData.data, analysisCanvas.width, analysisCanvas.height, detected[0]);
            if (cropTheme && !cropTheme.isNeutralFallback) {
              coverTheme = cropTheme;
            }
          }
          const cropBoxes = detected.length
            ? detected.map((box) => cropNormalizedBox(fw, fh, box, 140)).filter(Boolean)
            : [];
          const timeLabel = `Captured at ${Number(page.timestamp || 0).toFixed(1)}s`;

          if (cropBoxes.length) {
            for (let cIdx = 0; cIdx < cropBoxes.length && croppedItems.length < MAX_IMAGES; cIdx += 1) {
              const cb = cropBoxes[cIdx];
              cropCheckCanvas.width = Math.max(2, cb.sw);
              cropCheckCanvas.height = Math.max(2, cb.sh);
              cropCheckCanvas.getContext("2d", { alpha: false }).drawImage(
                workCanvas, cb.sx, cb.sy, cb.sw, cb.sh, 0, 0, cropCheckCanvas.width, cropCheckCanvas.height,
              );
              const fpScale = Math.min(1, 256 / Math.max(cb.sw, cb.sh));
              const fpW = Math.max(16, Math.round(cb.sw * fpScale));
              const fpH = Math.max(16, Math.round(cb.sh * fpScale));
              cropSigCanvas.width = fpW;
              cropSigCanvas.height = fpH;
              const fpCtx = cropSigCanvas.getContext("2d", { willReadFrequently: true });
              fpCtx.drawImage(cropCheckCanvas, 0, 0, fpW, fpH);
              const fpData = fpCtx.getImageData(0, 0, fpW, fpH);
              const fp = createCropFingerprint(fpData.data, fpW, fpH, { fullWidth: cb.sw, fullHeight: cb.sh });
              const cropArea = cb.sw * cb.sh;
              const cropSkin = (() => {
                try {
                  const sc = document.createElement("canvas");
                  sc.width = 72;
                  sc.height = 72;
                  const sCtx = sc.getContext("2d", { willReadFrequently: true });
                  sCtx.drawImage(cropCheckCanvas, 0, 0, 72, 72);
                  const sd = sCtx.getImageData(0, 0, 72, 72);
                  releaseCanvas(sc);
                  return estimateSkinToneRatio(sd.data, 72, 72);
                } catch {
                  return 0;
                }
              })();
              const dupEntry = fp
                ? acceptedCropSignatures.find((prev) => compareCropFingerprints(prev.fp, fp).isDuplicate)
                : null;
              if (dupEntry) {
                const cleanerHands = cropSkin + 0.012 < dupEntry.skinToneRatio && cropArea >= dupEntry.area * 0.78;
                const fullerCrop = cropSkin <= dupEntry.skinToneRatio + 0.015 && cropArea > dupEntry.area * 1.18;
                // Replace the previous crop when this duplicate has fewer fingers OR is meaningfully more complete.
                if (cleanerHands || fullerCrop) {
                  const region = await cropCanvasRegion(workCanvas, cb, 0.89);
                  croppedItems[dupEntry.itemIdx] = {
                    ...croppedItems[dupEntry.itemIdx],
                    pageLabel: timeLabel,
                    sourceName: `${page.sourceName} (crop ${cIdx + 1})`,
                    timestamp: page.timestamp,
                    motion: page.motion,
                    sharpness: page.sharpness,
                    needsReview: page.needsReview,
                    ...region,
                  };
                  dupEntry.fp = fp;
                  dupEntry.skinToneRatio = cropSkin;
                  dupEntry.area = cropArea;
                }
                continue;
              }
              const region = await cropCanvasRegion(workCanvas, cb, 0.89);
              acceptedCropSignatures.push({ fp, skinToneRatio: cropSkin, area: cropArea, itemIdx: croppedItems.length });
              croppedItems.push({
                id: createId("crop"),
                title: `Album photo ${croppedItems.length + 1}`,
                caption: "",
                pageLabel: timeLabel,
                sourceName: `${page.sourceName} (crop ${cIdx + 1})`,
                timestamp: page.timestamp,
                motion: page.motion,
                sharpness: page.sharpness,
                needsReview: page.needsReview,
                ...region,
              });
            }
          } else {
            const trim = cropNormalizedBox(fw, fh, { x: 0.04, y: 0.04, w: 0.92, h: 0.92 }, 80);
            if (trim) {
              const region = await cropCanvasRegion(workCanvas, trim, 0.89);
              const fallbackItem = {
                id: createId("crop"),
                title: `Album photo ${croppedItems.length + 1}`,
                caption: "",
                pageLabel: timeLabel,
                sourceName: page.sourceName,
                timestamp: page.timestamp,
                motion: page.motion,
                sharpness: page.sharpness,
                needsReview: page.needsReview,
                isRawPageFallback: true,
                ...region,
              };
              const isTabletop = effectiveContentType === "loose"
                || isLikelyTabletopFrame(imageData.data, analysisCanvas.width, analysisCanvas.height);
              if (isTabletop) {
                deferredFallbacks.push(fallbackItem);
              } else {
                croppedItems.push(fallbackItem);
              }
            }
          }
          setProgress(
            `Cropped ${croppedItems.length} photo${croppedItems.length === 1 ? "" : "s"} from ${pagesProcessed} video page${pagesProcessed === 1 ? "" : "s"}...`,
            88 + (pIdx / Math.max(1, pages.length)) * 8,
          );
        }
        // Final consolidation pass: collapse transitive duplicates introduced when an earlier entry
        // was replaced with a cleaner/fuller view that now matches a later accepted crop.
        if (acceptedCropSignatures.length > 1) {
          const dropIndices = new Set();
          for (let i = 0; i < acceptedCropSignatures.length; i += 1) {
            if (dropIndices.has(acceptedCropSignatures[i].itemIdx)) continue;
            const keep = acceptedCropSignatures[i];
            for (let j = i + 1; j < acceptedCropSignatures.length; j += 1) {
              if (dropIndices.has(acceptedCropSignatures[j].itemIdx)) continue;
              const cand = acceptedCropSignatures[j];
              if (!compareCropFingerprints(keep.fp, cand.fp).isDuplicate) continue;
              const candCleaner = cand.skinToneRatio + 0.012 < keep.skinToneRatio && cand.area >= keep.area * 0.78;
              const candFuller = cand.skinToneRatio <= keep.skinToneRatio + 0.015 && cand.area > keep.area * 1.18;
              if (candCleaner || candFuller) {
                dropIndices.add(keep.itemIdx);
                keep.fp = cand.fp;
                keep.skinToneRatio = cand.skinToneRatio;
                keep.area = cand.area;
                keep.itemIdx = cand.itemIdx;
              } else {
                dropIndices.add(cand.itemIdx);
              }
            }
          }
          if (dropIndices.size) {
            const kept = croppedItems.filter((_, idx) => !dropIndices.has(idx));
            croppedItems.length = 0;
            kept.forEach((item, idx) => {
              croppedItems.push({ ...item, title: `Album photo ${idx + 1}` });
            });
          }
        }
        if (!croppedItems.length && deferredFallbacks.length) {
          for (const item of deferredFallbacks) {
            if (croppedItems.length >= MAX_IMAGES) break;
            croppedItems.push({ ...item, title: `Album photo ${croppedItems.length + 1}` });
          }
        }
      } finally {
        releaseCanvas(workCanvas);
        releaseCanvas(cropSigCanvas);
        releaseCanvas(cropCheckCanvas);
      }

      if (croppedItems.length) {
        return {
          cover,
          coverTheme,
          items: croppedItems,
          sampledFrames: times.length,
          duration: video.duration,
          samplerMode,
        };
      }
    }

    setProgress(`Finalizing cover and ${pages.length} page${pages.length === 1 ? "" : "s"}...`, 92);
    return {
      cover,
      coverTheme,
      items: pages,
      sampledFrames: times.length,
      duration: video.duration,
      samplerMode,
    };
  } finally {
    releaseCanvas(canvas);
    releaseCanvas(signatureCanvas);
    releaseCanvas(analysisCanvas);
    video.removeAttribute("src");
    video.load();
    video.remove();
    URL.revokeObjectURL(objectUrl);
  }
}

async function decodeBitmap(blob) {
  if (!globalThis.createImageBitmap) return null;
  try {
    return await createImageBitmap(blob, { imageOrientation: "from-image" });
  } catch {
    return null;
  }
}

function loadImageElement(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("The browser could not decode this image."));
    };
    image.src = url;
  });
}

let imageWorkerInstance = null;
let imageWorkerDisabled = false;
let imageWorkerJobId = 0;
const pendingImageJobs = new Map();

function getImageWorker() {
  if (imageWorkerDisabled) return null;
  if (imageWorkerInstance) return imageWorkerInstance;
  const supported = typeof Worker === "function"
    && typeof OffscreenCanvas === "function"
    && typeof createImageBitmap === "function";
  if (!supported) {
    imageWorkerDisabled = true;
    return null;
  }
  try {
    imageWorkerInstance = new Worker(`./image-worker.js?v=${APP_VERSION}`, { type: "module" });
    const shutdown = (msg) => {
      imageWorkerDisabled = true;
      if (imageWorkerInstance) {
        imageWorkerInstance.terminate();
        imageWorkerInstance = null;
      }
      for (const [, { reject }] of pendingImageJobs) {
        reject(new Error(msg));
      }
      pendingImageJobs.clear();
    };
    imageWorkerInstance.onmessage = (event) => {
      const { id, ok, blob, width, height, error } = event.data || {};
      const job = pendingImageJobs.get(id);
      if (!job) return;
      pendingImageJobs.delete(id);
      if (ok) job.resolve({ blob, width, height });
      else job.reject(new Error(error || "Image worker failed"));
    };
    imageWorkerInstance.onerror = () => shutdown("Image worker script error");
    imageWorkerInstance.onmessageerror = () => shutdown("Image worker message error");
    return imageWorkerInstance;
  } catch {
    imageWorkerDisabled = true;
    return null;
  }
}

function resizeBitmapInWorker(bitmap, maxEdge, quality, mimeType = "image/jpeg") {
  const worker = getImageWorker();
  if (!worker || !bitmap) return Promise.reject(new Error("Image worker unavailable"));
  return new Promise((resolve, reject) => {
    const id = ++imageWorkerJobId;
    pendingImageJobs.set(id, { resolve, reject });
    try {
      worker.postMessage({ id, type: "resize-bitmap", bitmap, maxEdge, quality, mimeType }, [bitmap]);
    } catch (err) {
      pendingImageJobs.delete(id);
      reject(err);
    }
  });
}

async function normalizeImage(file, maxDimension, quality = 0.89, mimeType = "image/jpeg") {
  let bitmap = await decodeBitmap(file);
  if (bitmap && getImageWorker()) {
    try {
      return await resizeBitmapInWorker(bitmap, maxDimension, quality, mimeType);
    } catch {
      // Fallback: re-decode because transferring detaches the original bitmap.
      bitmap = await decodeBitmap(file);
    }
  }

  const image = bitmap || await loadImageElement(file);
  const width = Number(bitmap?.width || image.naturalWidth || image.width || 0);
  const height = Number(bitmap?.height || image.naturalHeight || image.height || 0);
  if (!width || !height) {
    if (bitmap && typeof bitmap.close === "function") bitmap.close();
    throw new Error(`${file.name || "image"}: the image has no readable width or height.`);
  }

  const scale = Math.min(1, maxDimension / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(2, Math.round(width * scale));
  canvas.height = Math.max(2, Math.round(height * scale));
  const context = canvas.getContext("2d", { alpha: false });
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  if (bitmap && typeof bitmap.close === "function") bitmap.close();

  const outWidth = canvas.width;
  const outHeight = canvas.height;
  const blob = await canvasBlob(canvas, mimeType, quality);
  releaseCanvas(canvas);
  return { blob, width: outWidth, height: outHeight };
}

async function preparePhotoItems(files, tier) {
  const lowMem = (files.length > 40) || (globalThis.navigator?.deviceMemory && navigator.deviceMemory <= 4);
  const maxDimension = tier === "twin" ? (lowMem ? 2000 : 2600) : (lowMem ? 1600 : 1900);
  const items = [];
  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    await yieldToMain();
    setProgress(
      `Preparing image ${index + 1} of ${files.length}: ${file.name}`,
      5 + (index / files.length) * 88,
    );
    try {
      const normalized = await normalizeImage(file, maxDimension);
      items.push({
        id: createId(),
        title: titleFromFilename(file.name),
        caption: "",
        pageLabel: `Page ${index + 1}`,
        sourceName: file.webkitRelativePath || file.name,
        ...normalized,
      });
    } catch (error) {
      throw new Error(`${file.name} could not be opened. ${error.message}`);
    }
  }
  return items;
}

function hydrateAlbum(storedAlbum) {
  revokeAlbumUrls();
  const album = {
    ...storedAlbum,
    items: (storedAlbum.items || []).map((item) => ({
      ...item,
      url: item.blob ? URL.createObjectURL(item.blob) : "",
    })),
    cover: storedAlbum.cover
      ? {
          ...storedAlbum.cover,
          url: storedAlbum.cover.blob ? URL.createObjectURL(storedAlbum.cover.blob) : "",
        }
      : null,
  };
  for (const item of album.items) {
    if (item.url) state.objectUrls.add(item.url);
  }
  if (album.cover?.url) state.objectUrls.add(album.cover.url);
  return album;
}

function serializableAlbum(album) {
  return {
    id: album.id,
    title: album.title,
    tier: album.tier,
    layout: album.layout,
    sourceType: album.sourceType,
    templateId: album.templateId,
    coverStyle: album.coverStyle || (album.coverTheme ? "matched" : album.cover?.blob ? "photo" : "template"),
    coverTheme: album.coverTheme || null,
    createdAt: album.createdAt,
    updatedAt: album.updatedAt,
    remember: Boolean(state.remember),
    videoStats: album.videoStats || null,
    cover: album.cover
      ? {
          blob: album.cover.blob,
          width: album.cover.width,
          height: album.cover.height,
          title: album.cover.title,
          sourceName: album.cover.sourceName,
        }
      : null,
    items: album.items.map((item) => ({
      id: item.id,
      title: item.title,
      caption: item.caption,
      pageLabel: item.pageLabel,
      sourceName: item.sourceName,
      timestamp: item.timestamp,
      needsReview: Boolean(item.needsReview),
      isRawPageFallback: Boolean(item.isRawPageFallback),
      width: item.width,
      height: item.height,
      blob: item.blob,
    })),
  };
}

function revokeAlbumUrls() {
  for (const url of state.objectUrls) URL.revokeObjectURL(url);
  state.objectUrls.clear();
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) {
      reject(new Error("IndexedDB is unavailable in this browser."));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(DB_STORE)) {
        database.createObjectStore(DB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open local ShelfKeep storage."));
  });
}

async function saveLocalAlbum() {
  if (!state.album || !state.remember) return;
  const database = await openDatabase();
  try {
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(DB_STORE, "readwrite");
      transaction.objectStore(DB_STORE).put(serializableAlbum(state.album), "latest");
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error("The local album could not be saved."));
      transaction.onabort = () => reject(transaction.error || new Error("Saving the local album was cancelled."));
    });
  } finally {
    database.close();
  }
}

async function loadLocalAlbum() {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const request = database.transaction(DB_STORE, "readonly").objectStore(DB_STORE).get("latest");
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error("Could not read the local album."));
    });
  } finally {
    database.close();
  }
}

async function clearLocalAlbum() {
  const database = await openDatabase();
  try {
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(DB_STORE, "readwrite");
      transaction.objectStore(DB_STORE).delete("latest");
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error("Could not clear the local album."));
    });
  } finally {
    database.close();
  }
}

async function persistOrNotify() {
  if (!state.remember) return;
  try {
    await saveLocalAlbum();
  } catch (error) {
    state.remember = false;
    elements.remember.checked = false;
    showToast(`Album is open in this tab, but local save failed: ${error.message}`, 6000);
  }
}

async function buildAlbum() {
  if (state.busy) return;
  showFormError("");
  const tier = tierValue();
  const files = state.source === "photos" ? state.selection.photos : state.selection.video ? [state.selection.video] : [];
  if (!files.length) {
    showFormError(state.source === "photos" ? "Choose at least one photo or a folder before building the album." : "Choose an album video before building the album.");
    return;
  }

  setBusy(true);
  setProgress("Starting local album build...", 1);
  try {
    let items = [];
    let cover = null;
    let videoStats = null;
    let sourceType = state.source;

    if (state.source === "video") {
      const autoCrop = tier === "replica" && Boolean(elements.videoAutocrop?.checked ?? true);
      const contentType = elements.videoContentType?.value || "auto";
      const result = await extractVideoAlbum(state.selection.video, { autoCrop, contentType });
      items = result.items;
      cover = result.cover;
      videoStats = result;
    } else {
      items = await preparePhotoItems(state.selection.photos, tier);
      cover = null;
    }

    const explicitCover = elements.coverFile.files?.[0];
    if (explicitCover) {
      if (!isSupportedImage(explicitCover)) throw new Error("The cover must be a JPG, PNG, WebP, or AVIF image.");
      setProgress("Preparing the actual album cover...", 94);
      const normalized = await normalizeImage(explicitCover, tier === "twin" ? 2600 : 1900);
      cover = {
        ...normalized,
        title: `${elements.title.value.trim() || "Album"} cover`,
        sourceName: explicitCover.name,
      };
    } else if (!cover && items.length) {
      cover = {
        blob: items[0].blob,
        width: items[0].width,
        height: items[0].height,
        title: "Album cover",
        sourceName: items[0].sourceName,
      };
    }

    if (!items.length) throw new Error("No usable album pages or photos were produced.");
    const title = elements.title.value.trim() || inferTitle(state.selection.photos.length ? state.selection.photos : [state.selection.video]);
    const album = {
      id: createId("album"),
      title,
      tier,
      layout: tier === "twin" ? "page-scan" : "mounted",
      sourceType,
      templateId: chooseTemplate(elements.template.value),
      coverTheme: videoStats?.coverTheme || null,
      coverStyle: (sourceType === "video" && tier === "replica" && !explicitCover && videoStats?.coverTheme?.isLikelyCover)
        ? "matched"
        : (sourceType === "video" && !explicitCover)
          ? "template"
          : (cover ? "photo" : "template"),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      cover,
      items,
      videoStats: videoStats
        ? {
            duration: videoStats.duration,
            sampledFrames: videoStats.sampledFrames,
          }
        : null,
    };

    state.removedStack = [];
    state.remember = elements.remember.checked;
    state.previousRemember = null;
    state.album = hydrateAlbum(album);
    state.mode = "double";
    state.position = 0;
    if (state.remember) {
      await persistOrNotify();
    } else {
      try {
        await clearLocalAlbum();
      } catch (error) {
        showToast(`The new album is ready, but the older local copy could not be cleared: ${error.message}`, 6000);
      }
    }

    renderWorkspace();
    setProgress("Album ready. Open it below.", 100);
    showToast(`${items.length} ${album.layout === "mounted" ? "photos" : "pages"} added to ${title}.`);
    scrollToWorkspace();
    setTimeout(() => {
      if (!state.busy) elements.progress.hidden = true;
    }, 1800);
  } catch (error) {
    setProgress("The album was not built.", 0, false);
    showFormError(error.message || "The album could not be built in this browser.");
  } finally {
    setBusy(false);
  }
}

function styleForTemplate(templateId) {
  const template = TEMPLATES[templateId] || TEMPLATES.garden;
  return `--book-cover:${template.cover};--paper:${template.paper};--accent:${template.accent};`;
}

function itemRotationStyle(item) {
  const rot = normalizeRotation(item?.rotation);
  return rot ? ` style="transform:rotate(${rot}deg)"` : "";
}

function printMarkup(item, index) {
  const caption = item.caption ? `<span class="print-caption">${escapeHtml(item.caption)}</span>` : "";
  return `
    <button
      type="button"
      class="mounted-print"
      data-open-item="${escapeHtml(item.id)}"
      style="--tilt:${TILTS[index % TILTS.length]}deg"
      title="Open ${escapeHtml(item.title)}"
    >
      <span class="print-mat"${itemRotationStyle(item)}>
        <img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.title)}" loading="lazy" />
        <span class="photo-corners" aria-hidden="true"></span>
      </span>
      ${caption}
    </button>
  `;
}

function pageMarkup(items, side, pageNumber, startIndex) {
  const body = items.length
    ? items.map((item, index) => printMarkup(item, startIndex + index)).join("")
    : '<div class="page-empty">A little room for the next memory</div>';
  return `
    <section class="album-page ${side}" data-count="${items.length}">
      <div class="photo-grid">${body}</div>
      <span class="page-number">${pageNumber}</span>
    </section>
  `;
}

function scanPageMarkup(item, side, pageNumber) {
  if (!item) {
    return `
      <section class="album-page ${side}" data-count="0">
        <div class="page-empty">End of album</div>
      </section>
    `;
  }
  return `
    <section class="album-page ${side}" data-count="1">
      <button type="button" class="scan-page-button" title="Open this page scan full size or add notes" data-open-item="${escapeHtml(item.id)}">
        <img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.title)}"${itemRotationStyle(item)} />
      </button>
      <span class="page-number">${pageNumber}</span>
    </section>
  `;
}

function renderCover() {
  const album = state.album;
  const title = escapeHtml(album.title);
  const templateId = TEMPLATES[album.templateId] ? album.templateId : "garden";
  const template = TEMPLATES[templateId] || TEMPLATES.garden;
  const style = album.coverStyle || (album.coverTheme ? "matched" : album.cover?.url ? "photo" : "template");
  const useMatched = style === "matched" && Boolean(album.coverTheme?.coverHex);
  const useEmbossed = style === "template" || useMatched || (style === "matched" && !album.cover?.url);
  const coverHex = useMatched ? album.coverTheme.coverHex : template.cover;
  const coverDarkHex = useMatched ? album.coverTheme.coverDarkHex : template.coverDark;
  const accentHex = useMatched ? album.coverTheme.accentHex : template.accent;
  const material = useMatched
    ? (album.coverTheme.material || "cloth")
    : (templateId === "heritage" ? "leather" : templateId === "midnight" ? "linen" : "cloth");
  const monogram = escapeHtml((album.title || "S").trim().charAt(0).toUpperCase() || "S");
  const tierLabel = album.tier === "twin" ? "Exact-page twin preview" : "Close-enough replica";
  const coverStyleAttr = `--book-cover:${escapeHtml(coverHex)};--book-cover-dark:${escapeHtml(coverDarkHex)};--paper:${escapeHtml(template.paper)};--accent:${escapeHtml(accentHex)};`;

  if (useEmbossed) {
    return `
      <button type="button" title="Open this album cover" class="album-cover" data-template="${escapeHtml(templateId)}" data-material="${escapeHtml(material)}" data-open-cover="true" style="${coverStyleAttr}">
        <span class="cover-embossed">
          <span class="cover-embossed-inner">
            <span class="cover-crest" aria-hidden="true">${monogram}</span>
            <h3>${title}</h3>
            <p>${tierLabel}</p>
          </span>
        </span>
      </button>
    `;
  }

  const coverImage = album.cover?.url;
  const body = coverImage
    ? `<span class="album-cover-image"><img src="${escapeHtml(coverImage)}" alt="${title} cover" /></span>`
    : `<span class="album-cover-blank"><span class="cover-monogram">${monogram}</span></span>`;
  return `
    <button type="button" title="Open this album cover" class="album-cover ${coverImage ? "has-image" : ""}" data-template="${escapeHtml(templateId)}" data-material="${escapeHtml(material)}" data-open-cover="true" style="${coverStyleAttr}">
      ${body}
      <span class="album-cover-title">
        <h3>${title}</h3>
        <p>${tierLabel}</p>
      </span>
    </button>
  `;
}

function renderStage() {
  const album = state.album;
  if (!album) return;
  const entries = buildViewEntries(album, state.mode);
  state.position = Math.max(0, Math.min(state.position, entries.length - 1));
  const entry = entries[state.position] || entries[0];
  const templateId = TEMPLATES[album.templateId] ? album.templateId : "garden";
  const turnClass = state.turnDirection ? ` page-turn-${state.turnDirection}` : "";
  state.turnDirection = null;

  if (entry.kind === "cover") {
    elements.stage.innerHTML = renderCover();
  } else if (entry.kind === "scan-spread") {
    const left = entry.items[0];
    const right = entry.items[1];
    elements.stage.innerHTML = `
      <div class="album-book${turnClass}" data-template="${escapeHtml(templateId)}" style="${styleForTemplate(templateId)}">
        ${scanPageMarkup(left, "left", String(entry.startIndex + 1))}
        <div class="album-gutter" aria-hidden="true">
          <span class="album-ring"></span>
          <span class="album-ring"></span>
          <span class="album-ring"></span>
        </div>
        ${scanPageMarkup(right, "right", right ? String(entry.startIndex + 2) : "")}
      </div>
    `;
  } else if (entry.kind === "scan") {
    const item = entry.items[0];
    elements.stage.innerHTML = `
      <div class="album-book single${turnClass}" data-template="${escapeHtml(templateId)}" style="${styleForTemplate(templateId)}">
        ${scanPageMarkup(item, "left", String(entry.startIndex + 1))}
      </div>
    `;
  } else if (entry.kind === "photo") {
    const item = entry.items[0];
    elements.stage.innerHTML = `
      <div class="photo-focus">
        <button type="button" title="Open this photo to edit its title or story note" data-open-item="${escapeHtml(item.id)}">
          <img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.title)}"${itemRotationStyle(item)} />
        </button>
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.caption || item.sourceName || "")}</p>
      </div>
    `;
  } else if (entry.kind === "single") {
    elements.stage.innerHTML = `
      <div class="album-book single${turnClass}" data-template="${escapeHtml(templateId)}" style="${styleForTemplate(templateId)}">
        ${pageMarkup(entry.items, "left", String(state.position), entry.startIndex)}
      </div>
    `;
  } else {
    const left = entry.items.slice(0, 4);
    const right = entry.items.slice(4, 8);
    elements.stage.innerHTML = `
      <div class="album-book${turnClass}" data-template="${escapeHtml(templateId)}" style="${styleForTemplate(templateId)}">
        ${pageMarkup(left, "left", String(state.position * 2 - 1), entry.startIndex)}
        <div class="album-gutter" aria-hidden="true">
          <span class="album-ring"></span>
          <span class="album-ring"></span>
          <span class="album-ring"></span>
        </div>
        ${pageMarkup(right, "right", String(state.position * 2), entry.startIndex + 4)}
      </div>
    `;
  }

  elements.previousPage.disabled = state.position <= 0;
  elements.nextPage.disabled = state.position >= entries.length - 1;
  elements.pageJump.innerHTML = entries
    .map((item, index) => `<option value="${index}">${escapeHtml(item.label)}</option>`)
    .join("");
  elements.pageJump.value = String(state.position);
  for (const button of elements.viewButtons) {
    const active = button.dataset.mode === state.mode;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  }
  document.getElementById("album-hint").textContent = `${entry.label} - Use the arrow keys or controls to move. Click a photo to add its story.`;
}

function renderIndex() {
  const album = state.album;
  const items = album?.items || [];
  const isMounted = album?.layout === "mounted";
  elements.indexList.innerHTML = items.map((item, index) => `
    <button type="button" class="index-item" title="Open ${escapeHtml(item.title)} in the photo viewer" data-index-item="${escapeHtml(item.id)}">
      <img src="${escapeHtml(item.url)}" alt="" loading="lazy"${itemRotationStyle(item)} />
      <span class="index-copy">
        <strong>#${String(index + 1).padStart(2, "0")} - ${escapeHtml(item.title)}</strong>
        <span>${escapeHtml(item.caption || (isMounted ? (item.sourceName || item.pageLabel) : (item.pageLabel || item.sourceName)) || "")}</span>
      </span>
    </button>
  `).join("");
}

function scrollToWorkspace() {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      elements.workspace.scrollIntoView({ behavior: "smooth", block: "start" });
      elements.albumHeading?.focus({ preventScroll: true });
    });
  });
}

function updateAlbumSubheading() {
  const album = state.album;
  if (!album) return;
  const template = TEMPLATES[album.templateId] || TEMPLATES.garden;
  const sourceCopy = album.sourceType === "sample"
    ? `${album.items.length} synthetic sample keepsakes`
    : album.sourceType === "video"
    ? `${album.items.length} page${album.items.length === 1 ? "" : "s"} sampled in this browser`
    : `${album.items.length} photo${album.items.length === 1 ? "" : "s"} assembled locally`;
  elements.albumSubheading.textContent = `${sourceCopy}. ${template.name}. No files were uploaded.`;
}

function updateExportEstimate() {
  if (!elements.downloadAlbum) return;
  if (!state.album) {
    elements.downloadAlbum.textContent = "Download offline album";
    if (elements.exportSizeNote) {
      elements.exportSizeNote.textContent = "";
      elements.exportSizeNote.hidden = true;
    }
    return;
  }
  const bytes = estimateExportBytes(state.album, state.exportPreset);
  if (!state.busy) {
    elements.downloadAlbum.textContent = bytes > 0
      ? `Download offline album (~${formatBytes(bytes)})`
      : "Download offline album";
  }
  if (elements.exportSizeNote) {
    if (bytes > EXPORT_NOTE_BYTES) {
      const hint = state.exportPreset === "full"
        ? "Switch to \"Smaller for sharing\" to trim file size, or send it via Google Drive/AirDrop instead of email."
        : "Email attachments often cap around 25 MB — share large albums via Google Drive, iCloud, or AirDrop.";
      elements.exportSizeNote.textContent = `Estimated offline HTML size: ~${formatBytes(bytes)}. ${hint}`;
      elements.exportSizeNote.hidden = false;
    } else {
      elements.exportSizeNote.textContent = "";
      elements.exportSizeNote.hidden = true;
    }
  }
}

function renderCuration() {
  if (!elements.frameCuration || !elements.curationList || !elements.curationCount) return;
  const items = state.album?.items || [];
  if (!items.length) {
    elements.frameCuration.hidden = true;
    return;
  }
  elements.frameCuration.hidden = false;
  elements.curationCount.textContent = String(items.length);
  if (elements.undoRemoveFrame) {
    const undoCount = state.removedStack.length;
    elements.undoRemoveFrame.hidden = undoCount === 0;
    elements.undoRemoveFrame.textContent = undoCount > 1
      ? `Undo last removal (${undoCount})`
      : "Undo last removal";
  }
  const disableRemove = items.length <= 1;
  elements.curationList.innerHTML = items.map((item, index) => `
    <article class="curation-card">
      <img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.title)}" loading="lazy"${itemRotationStyle(item)} />
      <div class="curation-meta">
        <strong>#${String(index + 1).padStart(2, "0")} - ${escapeHtml(item.title)}</strong>
        <span>${escapeHtml(item.sourceName || item.pageLabel || "")}</span>
        ${item.needsReview ? '<span class="blur-pill">Check blur</span>' : ""}
        ${item.isRawPageFallback ? '<span class="split-pill">Split / crop</span>' : ""}
      </div>
      <div class="curation-actions curation-order-actions">
        <button type="button" class="nav-button" data-move-item="${escapeHtml(item.id)}" data-move-delta="-1" ${index === 0 ? "disabled" : ""} aria-label="Move ${escapeHtml(item.title)} earlier" title="Move ${escapeHtml(item.title)} earlier in the album">&larr;</button>
        <button type="button" class="nav-button" data-move-item="${escapeHtml(item.id)}" data-move-delta="1" ${index === items.length - 1 ? "disabled" : ""} aria-label="Move ${escapeHtml(item.title)} later" title="Move ${escapeHtml(item.title)} later in the album">&rarr;</button>
      </div>
      <div class="curation-actions">
        <button type="button" class="nav-button" data-set-cover="${escapeHtml(item.id)}" title="Use ${escapeHtml(item.title)} as the album cover">Set cover</button>
        <button type="button" class="nav-button" data-remove-item="${escapeHtml(item.id)}" ${disableRemove ? "disabled" : ""} title="Remove ${escapeHtml(item.title)} from this album">Remove</button>
      </div>
    </article>
  `).join("");
}

async function moveCurationItem(itemId, delta) {
  const items = state.album?.items || [];
  const index = itemIndexById(itemId);
  const nextIndex = index + Number(delta || 0);
  if (index < 0 || nextIndex < 0 || nextIndex >= items.length || index === nextIndex) return;
  const [moved] = items.splice(index, 1);
  items.splice(nextIndex, 0, moved);
  state.album.updatedAt = new Date().toISOString();
  renderStage();
  renderIndex();
  renderCuration();
  if (elements.search.value.trim()) showSearchResults(elements.search.value);
  updateExportEstimate();
  if (state.album.sourceType !== "sample") await persistOrNotify();
  showToast(`Moved "${moved.title}" to #${nextIndex + 1}.`);
}

async function removeCurationItem(itemId) {
  const items = state.album?.items || [];
  if (items.length <= 1) return;
  const index = itemIndexById(itemId);
  if (index < 0) return;
  const [removed] = items.splice(index, 1);
  state.removedStack.push({ item: removed, index });
  state.album.updatedAt = new Date().toISOString();
  const entries = buildViewEntries(state.album, state.mode);
  state.position = Math.max(0, Math.min(state.position, entries.length - 1));
  updateAlbumSubheading();
  renderStage();
  renderIndex();
  renderCuration();
  if (elements.search.value.trim()) showSearchResults(elements.search.value);
  updateExportEstimate();
  if (state.album.sourceType !== "sample") await persistOrNotify();
  showToast("Removed frame. Use Undo last removal to bring it back.");
}

async function undoRemoveCurationItem() {
  if (!state.album || !state.removedStack.length) return;
  const { item, index } = state.removedStack.pop();
  const safeIndex = Math.max(0, Math.min(index, state.album.items.length));
  state.album.items.splice(safeIndex, 0, item);
  state.album.updatedAt = new Date().toISOString();
  updateAlbumSubheading();
  renderStage();
  renderIndex();
  renderCuration();
  if (elements.search.value.trim()) showSearchResults(elements.search.value);
  updateExportEstimate();
  if (state.album.sourceType !== "sample") await persistOrNotify();
  showToast(`Restored "${item.title}".`);
}

async function setCoverFromItem(itemId) {
  const index = itemIndexById(itemId);
  if (index < 0 || !state.album) return;
  const item = state.album.items[index];
  const oldCoverUrl = state.album.cover?.url;
  const newUrl = item.blob ? URL.createObjectURL(item.blob) : item.url;
  if (item.blob) state.objectUrls.add(newUrl);
  state.album.cover = {
    blob: item.blob,
    width: item.width,
    height: item.height,
    title: `${state.album.title} cover`,
    sourceName: item.sourceName,
    url: newUrl,
  };
  if (oldCoverUrl && oldCoverUrl !== item.url && !state.album.items.some((it) => it.url === oldCoverUrl)) {
    URL.revokeObjectURL(oldCoverUrl);
    state.objectUrls.delete(oldCoverUrl);
  }
  state.album.coverStyle = "photo";
  state.album.updatedAt = new Date().toISOString();
  if (elements.workspaceCoverStyle) elements.workspaceCoverStyle.value = "photo";
  renderStage();
  updateExportEstimate();
  if (state.album.sourceType !== "sample") await persistOrNotify();
  showToast("Updated album cover.");
}

function renderWorkspace() {
  const album = state.album;
  if (!album) {
    elements.workspace.hidden = true;
    if (elements.frameCuration) elements.frameCuration.hidden = true;
    updateExportEstimate();
    return;
  }
  elements.workspace.hidden = false;
  elements.albumEyebrow.textContent = album.tier === "twin" ? "True-twin alpha preview" : "Close-enough replica";
  elements.albumHeading.textContent = album.title;
  if (elements.workspaceTemplate) {
    elements.workspaceTemplate.value = TEMPLATES[album.templateId] ? album.templateId : "garden";
  }
  if (elements.workspaceCoverStyle) {
    const matchedOpt = elements.workspaceCoverStyle.querySelector('option[value="matched"]');
    if (matchedOpt) matchedOpt.disabled = !album.coverTheme;
    const effective = album.coverStyle || (album.coverTheme ? "matched" : album.cover?.url ? "photo" : "template");
    elements.workspaceCoverStyle.value = effective === "matched" && !album.coverTheme ? "template" : effective;
  }
  if (elements.workspaceLayout) {
    elements.workspaceLayout.value = album.layout === "page-scan" ? "page-scan" : "mounted";
  }
  if (elements.exportPreset) {
    elements.exportPreset.value = EXPORT_PRESETS[state.exportPreset] ? state.exportPreset : "full";
  }
  updateAlbumSubheading();
  elements.search.value = "";
  elements.searchResults.hidden = true;
  if (elements.frameCuration) {
    elements.frameCuration.open = album.sourceType === "video";
  }
  renderStage();
  renderIndex();
  renderCuration();
  updateExportEstimate();
}

function ensureStageVisible() {
  const toolbar = document.querySelector(".album-toolbar");
  const stageShell = document.getElementById("album-stage-shell");
  if (!toolbar || !stageShell) return;
  const tbRect = toolbar.getBoundingClientRect();
  const stageRect = stageShell.getBoundingClientRect();
  if (stageRect.top < tbRect.bottom + 8) {
    const delta = stageRect.top - (tbRect.bottom + 14);
    window.scrollBy({ top: delta, behavior: "smooth" });
  }
}

function setMode(mode) {
  if (!state.album || !["double", "single", "photo"].includes(mode)) return;
  const nextPos = mapPositionAcrossModes(state.album, state.mode, state.position, mode);
  state.mode = mode;
  state.position = nextPos;
  renderStage();
  ensureStageVisible();
}

function stepPage(amount) {
  if (!state.album) return;
  const entries = buildViewEntries(state.album, state.mode);
  const next = Math.max(0, Math.min(state.position + amount, entries.length - 1));
  if (next !== state.position) {
    state.turnDirection = amount > 0 ? "next" : "prev";
    state.position = next;
    renderStage();
    ensureStageVisible();
  }
}

function itemIndexById(itemId) {
  return state.album?.items.findIndex((item) => item.id === itemId) ?? -1;
}

function openPhoto(itemId) {
  const index = itemIndexById(itemId);
  if (index < 0) return;
  state.lightboxIndex = index;
  renderPhotoDialog();
  if (!elements.dialog.open) {
    state.lastDialogTrigger = document.activeElement;
    elements.dialog.showModal();
  }
}

function exitCropMode() {
  state.cropMode = false;
  state.cropSelection = null;
  if (elements.cropControls) elements.cropControls.hidden = true;
  if (elements.cropPhotoToggle) elements.cropPhotoToggle.textContent = "Crop / Split";
  const stage = elements.dialogImageWrap?.querySelector(".crop-stage");
  if (stage) {
    const img = stage.querySelector("img");
    if (img) elements.dialogImageWrap.replaceChildren(img);
  }
}

function attachCropOverlay() {
  const img = elements.dialogImageWrap?.querySelector("img");
  if (!img) return;
  const stage = document.createElement("div");
  stage.className = "crop-stage";
  const overlay = document.createElement("div");
  overlay.className = "crop-overlay";
  const boxEl = document.createElement("div");
  boxEl.className = "crop-box";
  boxEl.hidden = true;
  overlay.append(boxEl);
  img.replaceWith(stage);
  stage.append(img, overlay);

  let start = null;
  const pointFromEvent = (event) => {
    const rect = overlay.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / Math.max(1, rect.width)));
    const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / Math.max(1, rect.height)));
    return { x, y };
  };
  const renderBox = (sel) => {
    if (!sel || sel.w < 0.02 || sel.h < 0.02) {
      boxEl.hidden = true;
      return;
    }
    boxEl.hidden = false;
    boxEl.style.left = `${sel.x * 100}%`;
    boxEl.style.top = `${sel.y * 100}%`;
    boxEl.style.width = `${sel.w * 100}%`;
    boxEl.style.height = `${sel.h * 100}%`;
  };
  overlay.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    overlay.setPointerCapture?.(event.pointerId);
    start = pointFromEvent(event);
    state.cropSelection = { x: start.x, y: start.y, w: 0, h: 0 };
    renderBox(state.cropSelection);
  });
  overlay.addEventListener("pointermove", (event) => {
    if (!start) return;
    const cur = pointFromEvent(event);
    const x = Math.min(start.x, cur.x);
    const y = Math.min(start.y, cur.y);
    const w = Math.abs(cur.x - start.x);
    const h = Math.abs(cur.y - start.y);
    state.cropSelection = { x, y, w, h };
    renderBox(state.cropSelection);
  });
  const finish = () => {
    start = null;
    if (state.cropSelection && (state.cropSelection.w < 0.03 || state.cropSelection.h < 0.03)) {
      state.cropSelection = null;
      renderBox(null);
    }
  };
  overlay.addEventListener("pointerup", finish);
  overlay.addEventListener("pointercancel", finish);
}

function toggleCropMode() {
  if (state.cropMode) {
    exitCropMode();
    return;
  }
  state.cropMode = true;
  state.cropSelection = null;
  if (elements.cropControls) elements.cropControls.hidden = false;
  if (elements.cropPhotoToggle) elements.cropPhotoToggle.textContent = "Exit Crop";
  attachCropOverlay();
}

async function applyCropSelection(mode) {
  const item = state.album?.items[state.lightboxIndex];
  const sel = state.cropSelection;
  if (!item || !sel || sel.w < 0.03 || sel.h < 0.03) {
    showToast("Drag a rectangle across the photo first.");
    return;
  }
  const canvas = document.createElement("canvas");
  try {
    const bitmap = await decodeBitmap(item.blob);
    const img = bitmap || await loadImageElement(item.blob);
    const fw = Number(bitmap?.width || img.naturalWidth || img.width || 0);
    const fh = Number(bitmap?.height || img.naturalHeight || img.height || 0);
    if (!fw || !fh) {
      bitmap?.close();
      throw new Error("Could not read image dimensions.");
    }
    canvas.width = fw;
    canvas.height = fh;
    canvas.getContext("2d", { alpha: false }).drawImage(img, 0, 0, fw, fh);
    bitmap?.close();

    const rect = cropNormalizedBox(fw, fh, sel, 32);
    if (!rect) throw new Error("Selected crop region is too small.");
    const region = await cropCanvasRegion(canvas, rect, 0.9);
    const newUrl = URL.createObjectURL(region.blob);
    state.objectUrls.add(newUrl);

    if (mode === "add") {
      const insertAt = state.lightboxIndex + 1;
      const newItem = {
        id: createId("crop"),
        title: `${item.title} (split)`,
        caption: "",
        pageLabel: item.pageLabel,
        sourceName: `${item.sourceName} (split)`,
        needsReview: false,
        isRawPageFallback: false,
        ...region,
        url: newUrl,
      };
      state.album.items.splice(insertAt, 0, newItem);
      state.album.updatedAt = new Date().toISOString();
      state.cropSelection = null;
      const boxEl = elements.dialogImageWrap?.querySelector(".crop-box");
      if (boxEl) boxEl.hidden = true;
      elements.dialogPosition.textContent = `${state.lightboxIndex + 1} of ${state.album.items.length}`;
      if (elements.deletePhoto) elements.deletePhoto.disabled = state.album.items.length <= 1;
      updateAlbumSubheading();
      renderStage();
      renderIndex();
      renderCuration();
      updateExportEstimate();
      if (state.album.sourceType !== "sample") await persistOrNotify();
      showToast("Added cropped region as a new photo! Keep dragging to split more.");
    } else {
      const oldUrl = item.url;
      item.blob = region.blob;
      item.width = region.width;
      item.height = region.height;
      item.url = newUrl;
      item.isRawPageFallback = false;
      if (oldUrl && oldUrl !== state.album.cover?.url) {
        URL.revokeObjectURL(oldUrl);
        state.objectUrls.delete(oldUrl);
      }
      state.album.updatedAt = new Date().toISOString();
      exitCropMode();
      renderPhotoDialog();
      renderStage();
      renderIndex();
      renderCuration();
      updateExportEstimate();
      if (state.album.sourceType !== "sample") await persistOrNotify();
      showToast("Replaced photo with cropped region.");
    }
  } catch (error) {
    showToast(`Could not crop photo: ${error.message}`, 5000);
  } finally {
    releaseCanvas(canvas);
  }
}

async function replaceCurrentPhotoFile(file) {
  const item = state.album?.items[state.lightboxIndex];
  if (!item || !file) return;
  if (!isSupportedImage(file)) {
    showToast("Choose a JPG, PNG, WebP, or AVIF image to replace this photo.");
    return;
  }
  try {
    const normalized = await normalizeImage(file, state.album.tier === "twin" ? 2600 : 1900);
    const oldUrl = item.url;
    const newUrl = URL.createObjectURL(normalized.blob);
    state.objectUrls.add(newUrl);
    item.blob = normalized.blob;
    item.width = normalized.width;
    item.height = normalized.height;
    item.url = newUrl;
    item.sourceName = file.name;
    item.needsReview = false;
    item.isRawPageFallback = false;
    if (oldUrl && oldUrl !== state.album.cover?.url) {
      URL.revokeObjectURL(oldUrl);
      state.objectUrls.delete(oldUrl);
    }
    state.album.updatedAt = new Date().toISOString();
    exitCropMode();
    renderPhotoDialog();
    renderStage();
    renderIndex();
    renderCuration();
    updateExportEstimate();
    if (state.album.sourceType !== "sample") await persistOrNotify();
    showToast("Photo replaced with your new image.");
  } catch (error) {
    showToast(`Could not replace photo: ${error.message}`, 5000);
  }
}

async function deleteCurrentDialogPhoto() {
  const items = state.album?.items || [];
  if (items.length <= 1) return;
  const item = items[state.lightboxIndex];
  if (!item) return;
  exitCropMode();
  await removeCurationItem(item.id);
  if (!state.album?.items.length) {
    elements.dialog.close();
    return;
  }
  state.lightboxIndex = Math.min(state.lightboxIndex, state.album.items.length - 1);
  renderPhotoDialog();
  showToast("Photo removed. Use Undo last removal in curation to restore.");
}

function openTitleEditor() {
  if (!state.album || !elements.albumTitleEditor || !elements.albumTitleInput) return;
  elements.albumTitleInput.value = state.album.title;
  elements.albumTitleEditor.hidden = false;
  elements.albumTitleInput.focus();
  elements.albumTitleInput.select();
}

function closeTitleEditor() {
  if (elements.albumTitleEditor) elements.albumTitleEditor.hidden = true;
}

async function commitTitleEditor() {
  if (!state.album || !elements.albumTitleInput || elements.albumTitleEditor?.hidden) return;
  const next = elements.albumTitleInput.value.trim();
  closeTitleEditor();
  if (!next || next === state.album.title) return;
  state.album.title = next;
  state.album.updatedAt = new Date().toISOString();
  elements.albumHeading.textContent = next;
  renderStage();
  if (state.album.sourceType !== "sample") await persistOrNotify();
  showToast(`Renamed album to "${next}".`);
}

function renderPhotoDialog() {
  const item = state.album?.items[state.lightboxIndex];
  if (!item) return;
  exitCropMode();
  if (elements.dialogImageWrap) {
    const img = document.createElement("img");
    img.src = item.url;
    img.alt = item.title || "Selected album photo";
    const rot = normalizeRotation(item.rotation);
    if (rot) img.style.transform = `rotate(${rot}deg)`;
    elements.dialogImageWrap.replaceChildren(img);
  }
  elements.dialogTitle.value = item.title;
  elements.dialogCaption.value = item.caption || "";
  elements.dialogPosition.textContent = `${state.lightboxIndex + 1} of ${state.album.items.length}`;
  elements.dialogSource.textContent = item.sourceName || "Local photo";
  elements.dialogPrevious.disabled = state.album.items.length < 2;
  elements.dialogNext.disabled = state.album.items.length < 2;
  if (elements.deletePhoto) elements.deletePhoto.disabled = state.album.items.length <= 1;
  if (elements.dialogSplitTip) elements.dialogSplitTip.hidden = !item.isRawPageFallback;
}

async function syncDirtyPhotoEdits({ quiet = true } = {}) {
  const item = state.album?.items[state.lightboxIndex];
  if (!item) return false;
  const nextTitle = elements.dialogTitle.value.trim() || item.title;
  const nextCaption = elements.dialogCaption.value.trim();
  if (nextTitle === item.title && nextCaption === (item.caption || "")) return false;
  item.title = nextTitle;
  item.caption = nextCaption;
  state.album.updatedAt = new Date().toISOString();
  renderStage();
  renderIndex();
  renderCuration();
  if (elements.search.value.trim()) showSearchResults(elements.search.value);
  if (state.album.sourceType !== "sample") await persistOrNotify();
  if (!quiet) {
    showToast(
      state.album.sourceType === "sample"
        ? "Note updated for this sample preview."
        : "Photo story saved locally in this browser.",
    );
  }
  return true;
}

async function movePhotoDialog(amount) {
  if (!state.album?.items.length) return;
  await syncDirtyPhotoEdits({ quiet: true });
  state.lightboxIndex = (
    state.lightboxIndex + amount + state.album.items.length
  ) % state.album.items.length;
  renderPhotoDialog();
}

async function savePhotoStory() {
  const item = state.album?.items[state.lightboxIndex];
  if (!item) return;
  item.title = elements.dialogTitle.value.trim() || item.title;
  item.caption = elements.dialogCaption.value.trim();
  state.album.updatedAt = new Date().toISOString();
  renderPhotoDialog();
  renderStage();
  renderIndex();
  renderCuration();
  if (elements.search.value.trim()) showSearchResults(elements.search.value);
  if (state.album.sourceType !== "sample") await persistOrNotify();
  showToast(
    state.album.sourceType === "sample"
      ? "Note updated for this sample preview."
      : "Photo story saved locally in this browser.",
  );
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadCurrentPhoto() {
  const item = state.album?.items[state.lightboxIndex];
  if (!item?.blob) return;
  const extension = item.blob.type === "image/png" ? "png" : "jpg";
  downloadBlob(item.blob, `${slugify(item.title)}.${extension}`);
}

function showSearchResults(query) {
  if (!state.album) return;
  const matches = searchItems(state.album.items, query);
  if (!String(query).trim()) {
    elements.searchResults.hidden = true;
    return;
  }
  elements.searchResults.hidden = false;
  const cards = matches.map((item) => `
    <button type="button" class="search-result-card" title="Jump to ${escapeHtml(item.title)}" data-search-item="${escapeHtml(item.id)}">
      <img src="${escapeHtml(item.url)}" alt="" loading="lazy"${itemRotationStyle(item)} />
      <span>${escapeHtml(item.title)}</span>
    </button>
  `).join("");
  elements.searchResults.innerHTML = `
    <div class="search-results-header">
      <strong>${matches.length} match${matches.length === 1 ? "" : "es"}</strong>
      <span>Searches filenames, titles, and saved notes</span>
    </div>
    <div class="search-results-grid">${cards || "<span>No matching photos yet.</span>"}</div>
  `;
}

function openSearchItem(itemId) {
  const index = itemIndexById(itemId);
  if (index < 0) return;
  state.mode = "photo";
  state.position = index + 1;
  renderStage();
  openPhoto(itemId);
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error || new Error("Could not encode an image for the portable album."));
    reader.readAsDataURL(blob);
  });
}

async function reencodeBlobCompact(blob) {
  const preset = EXPORT_PRESETS.compact;
  const result = await normalizeImage(blob, preset.maxDimension, preset.quality);
  return result.blob;
}

async function exportPortableAlbum() {
  if (!state.album) return;
  elements.downloadAlbum.disabled = true;
  const presetId = EXPORT_PRESETS[state.exportPreset] ? state.exportPreset : "full";
  elements.downloadAlbum.textContent = "Encoding album...";

  try {
    const estimatedBytes = estimateExportBytes(state.album, presetId);
    if (
      estimatedBytes > LARGE_EXPORT_BYTES
      && !window.confirm(`This portable album may be about ${formatBytes(estimatedBytes)}. Continue?`)
    ) {
      return;
    }

    let coverDataUrl = null;
    if (state.album.cover?.blob) {
      const coverBlob = presetId === "compact"
        ? await reencodeBlobCompact(state.album.cover.blob)
        : state.album.cover.blob;
      coverDataUrl = await blobToDataUrl(coverBlob);
    }
    const items = [];
    for (let index = 0; index < state.album.items.length; index += 1) {
      await yieldToMain();
      elements.downloadAlbum.textContent = `Encoding ${index + 1}/${state.album.items.length}...`;
      const item = state.album.items[index];
      const exportBlob = presetId === "compact"
        ? await reencodeBlobCompact(item.blob)
        : item.blob;
      items.push({
        ...item,
        url: undefined,
        blob: undefined,
        dataUrl: await blobToDataUrl(exportBlob),
      });
    }
    const html = buildPortableAlbumDocument({
      ...state.album,
      cover: state.album.cover
        ? {
            ...state.album.cover,
            dataUrl: coverDataUrl,
          }
        : null,
      items,
    });
    const outputBlob = new Blob([html], { type: "text/html;charset=utf-8" });
    downloadBlob(outputBlob, `${slugify(state.album.title)}.html`);
    showToast(`Portable album downloaded (${formatBytes(outputBlob.size)}). Open it in any modern browser.`);
  } catch (error) {
    showToast(`The portable album could not be exported: ${error.message}`, 6500);
  } finally {
    elements.downloadAlbum.disabled = false;
    updateExportEstimate();
  }
}

async function rotateBlob90(blob) {
  const bitmap = await decodeBitmap(blob);
  const img = bitmap || await loadImageElement(blob);
  const sw = Number(bitmap?.width || img.naturalWidth || img.width || 0);
  const sh = Number(bitmap?.height || img.naturalHeight || img.height || 0);
  if (!sw || !sh) {
    bitmap?.close();
    throw new Error("Could not read image dimensions.");
  }
  const c = document.createElement("canvas");
  c.width = sh;
  c.height = sw;
  try {
    const ctx = c.getContext("2d", { alpha: false });
    ctx.translate(c.width / 2, c.height / 2);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(img, -sw / 2, -sh / 2, sw, sh);
    bitmap?.close();
    const outBlob = await canvasBlob(c, "image/jpeg", 0.9);
    return { blob: outBlob, width: c.width, height: c.height };
  } finally {
    releaseCanvas(c);
  }
}

async function rotateCurrentPhoto() {
  const item = state.album?.items[state.lightboxIndex];
  if (!item) return;
  try {
    if (item.blob) {
      const rotated = await rotateBlob90(item.blob);
      const oldUrl = item.url;
      const newUrl = URL.createObjectURL(rotated.blob);
      state.objectUrls.add(newUrl);
      item.blob = rotated.blob;
      item.width = rotated.width;
      item.height = rotated.height;
      item.url = newUrl;
      item.rotation = 0;
      if (oldUrl && oldUrl !== state.album.cover?.url) {
        URL.revokeObjectURL(oldUrl);
        state.objectUrls.delete(oldUrl);
      }
    } else {
      item.rotation = normalizeRotation((Number(item.rotation) || 0) + 90);
    }
    state.album.updatedAt = new Date().toISOString();
    renderPhotoDialog();
    renderStage();
    renderIndex();
    renderCuration();
    if (elements.search.value.trim()) showSearchResults(elements.search.value);
    if (state.album.sourceType !== "sample") await persistOrNotify();
    showToast("Rotated photo and frame 90\u00b0 clockwise.");
  } catch (error) {
    showToast(`Could not rotate photo: ${error.message}`, 4500);
  }
}

async function copyAiPrompt() {
  if (!state.album) return;
  const prompt = buildAiCaptionPrompt(state.album);
  try {
    await navigator.clipboard.writeText(prompt);
  } catch {
    const temp = document.createElement("textarea");
    temp.value = prompt;
    temp.setAttribute("readonly", "");
    temp.style.position = "fixed";
    temp.style.opacity = "0";
    document.body.append(temp);
    temp.select();
    document.execCommand("copy");
    temp.remove();
  }
  showToast("AI caption prompt copied. Paste it into Gemini or local Gemma 4 with your photos.");
}

async function applyImportedAiCaptions() {
  if (!state.album || !elements.aiCaptionsInput) return;
  const { updatedCount, error } = applyAiCaptions(state.album.items, elements.aiCaptionsInput.value);
  if (error) {
    showToast(error, 5000);
    return;
  }
  if (!updatedCount) {
    showToast("No matching photos were updated. Check id or 1-based index fields.", 4500);
    return;
  }
  state.album.updatedAt = new Date().toISOString();
  renderStage();
  renderIndex();
  renderCuration();
  if (elements.search.value.trim()) showSearchResults(elements.search.value);
  if (state.album.sourceType !== "sample") await persistOrNotify();
  elements.aiCaptionsDialog?.close();
  showToast(`Updated ${updatedCount} photo title${updatedCount === 1 ? "" : "s"}/caption${updatedCount === 1 ? "" : "s"}.`);
}

async function copyShareNote() {
  if (!state.album) return;
  const bytes = estimateExportBytes(state.album, state.exportPreset);
  const text = buildShareWarningText(state.album.title, bytes);
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const temp = document.createElement("textarea");
    temp.value = text;
    temp.setAttribute("readonly", "");
    temp.style.position = "fixed";
    temp.style.opacity = "0";
    document.body.append(temp);
    temp.select();
    document.execCommand("copy");
    temp.remove();
  }
  showToast("Share note copied. Paste it alongside your downloaded HTML album.");
}

async function toggleFullscreen() {
  if (document.fullscreenElement) {
    try {
      await document.exitFullscreen();
    } catch {
      // Ignore exit errors and sync label below.
    }
    updateFullscreenLabel();
    return;
  }
  if (elements.workspace.classList.contains("is-fullscreen")) {
    elements.workspace.classList.remove("is-fullscreen");
    document.body.classList.remove("album-fullscreen");
    updateFullscreenLabel();
    return;
  }
  if (elements.workspace.requestFullscreen) {
    try {
      await elements.workspace.requestFullscreen();
    } catch {
      // Fall back to CSS overlay fullscreen below.
    }
  }
  if (!document.fullscreenElement) {
    elements.workspace.classList.add("is-fullscreen");
    document.body.classList.add("album-fullscreen");
  }
  updateFullscreenLabel();
}

function updateFullscreenLabel() {
  const active = Boolean(document.fullscreenElement) || elements.workspace.classList.contains("is-fullscreen");
  elements.fullscreen.textContent = active ? "Exit full screen" : "Full screen";
}

async function resetAlbum() {
  if (!state.album) return;
  const isSample = state.album.sourceType === "sample";
  const promptText = isSample
    ? "Close the sample album and return to the builder? (Any real album saved in this browser stays untouched.)"
    : "Start over and remove the locally saved ShelfKeep album from this browser?";
  if (!window.confirm(promptText)) return;
  revokeAlbumUrls();
  state.album = null;
  state.position = 0;
  state.removedStack = [];
  if (isSample && state.previousRemember !== null) {
    state.remember = state.previousRemember;
    elements.remember.checked = state.previousRemember;
    state.previousRemember = null;
  } else {
    state.remember = elements.remember.checked;
  }
  elements.workspace.hidden = true;
  if (elements.frameCuration) elements.frameCuration.hidden = true;
  elements.stage.innerHTML = "";
  updateExportEstimate();
  if (!isSample) {
    try {
      await clearLocalAlbum();
    } catch (error) {
      showToast(`The album is closed, but the saved local copy could not be removed: ${error.message}`, 6000);
    }
  }
  document.getElementById("build").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function loadSampleAlbum() {
  if (state.busy) return;
  setBusy(true);
  showFormError("");
  try {
    setProgress("Drawing 6 synthetic keepsakes locally...", 15);
    await yieldToMain();
    const sample = await createSampleAlbumBlobs();
    const tier = tierValue();
    const templateId = chooseTemplate(elements.template.value);
    const album = {
      id: createId("album"),
      title: sample.title,
      tier,
      layout: tier === "twin" ? "page-scan" : "mounted",
      sourceType: "sample",
      templateId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      cover: sample.cover,
      items: sample.items,
      videoStats: null,
    };
    state.removedStack = [];
    // Never persist samples or overwrite the user's real saved album/preference.
    if (state.previousRemember === null) {
      state.previousRemember = elements.remember.checked;
    }
    state.remember = false;
    state.album = hydrateAlbum(album);
    state.mode = "double";
    state.position = 0;
    renderWorkspace();
    setProgress("Sample album ready.", 100);
    showToast(`Loaded 6 synthetic sample keepsakes (${TEMPLATES[templateId].name}; your saved album was not touched).`);
    scrollToWorkspace();
    setTimeout(() => setProgress("", 0, false), 1800);
  } catch (error) {
    showFormError(`The sample album could not be drawn: ${error.message}`);
    setProgress("", 0, false);
  } finally {
    setBusy(false);
  }
}

function updateInquiryPreview() {
  const service = elements.inquiryService?.value || "Photo restoration";
  const count = String(elements.inquiryCount?.value || "").trim() || "not sure yet";
  const notes = String(elements.inquiryNotes?.value || "").trim() || "None yet.";
  const source = String(elements.inquirySource?.value || "").trim();
  const subject = `ShelfKeep request: ${service}`;
  const lines = [
    "Hello,",
    "",
    `I would like help with: ${service}.`,
    `Approximate number of photos or pages: ${count}.`,
    `Anything else you should know: ${notes}`,
  ];
  if (source) lines.push(`How I heard about ShelfKeep: ${source}.`);
  lines.push("", "Please tell me what you need from me and what it would cost. Thank you!");
  const body = lines.join("\n");
  if (elements.inquiryPreview) elements.inquiryPreview.value = body;
  if (elements.mailtoInquiry) {
    // Note: hello@goodenoughproductions.com can be swapped to a final contact alias if needed
    elements.mailtoInquiry.href = `mailto:hello@goodenoughproductions.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }
}

async function copyInquiry() {
  updateInquiryPreview();
  const text = elements.inquiryPreview?.value || "";
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    elements.inquiryPreview?.select();
    document.execCommand("copy");
  }
  showToast("Request copied. Paste it into an email or message.");
}

function bindDropzoneKeyboard(dropzone, input) {
  dropzone?.addEventListener("keydown", (event) => {
    if ((event.key === "Enter" || event.key === " ") && event.target === dropzone) {
      event.preventDefault();
      input?.click();
    }
  });
}

function bindEvents() {
  elements.heroSample?.addEventListener("click", () => void loadSampleAlbum());
  elements.intakeSample?.addEventListener("click", () => void loadSampleAlbum());
  elements.restoreSlider?.addEventListener("input", () => {
    elements.restoreCompare?.style.setProperty("--split", `${elements.restoreSlider.value}%`);
  });
  const caseTabs = Array.from(document.querySelectorAll(".restore-case-tabs [data-case]"));
  const caseDesc = document.getElementById("restore-case-desc");
  const beforeImg = elements.restoreCompare?.querySelector(".restore-before");
  const caseFilters = {
    "magnetic-glare": "none",
    "fold-crease": "contrast(0.88) sepia(0.28) brightness(1.06)",
    "color-cast": "hue-rotate(-26deg) saturate(0.65) sepia(0.22)",
  };
  caseTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const id = tab.getAttribute("data-case") || "magnetic-glare";
      caseTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });
      if (caseDesc) caseDesc.textContent = tab.getAttribute("data-desc") || "";
      if (beforeImg) beforeImg.style.filter = caseFilters[id] || "none";
      if (elements.restoreSlider) {
        elements.restoreSlider.value = "50";
        elements.restoreCompare?.style.setProperty("--split", "50%");
      }
    });
  });
  elements.openInquiry?.addEventListener("click", () => {
    state.lastDialogTrigger = document.activeElement;
    if (elements.inquiryCount && !elements.inquiryCount.value.trim() && state.album) {
      const unit = state.album.layout === "mounted" ? "photos" : "pages";
      elements.inquiryCount.value = `1 album / ${state.album.items.length} ${unit}`;
    }
    updateInquiryPreview();
    elements.inquiryDialog?.showModal();
  });
  elements.closeInquiry?.addEventListener("click", () => elements.inquiryDialog?.close());
  elements.inquiryDialog?.addEventListener("click", (event) => {
    if (event.target === elements.inquiryDialog) elements.inquiryDialog.close();
  });
  elements.inquiryDialog?.addEventListener("close", () => {
    if (state.lastDialogTrigger?.isConnected) state.lastDialogTrigger.focus();
  });
  for (const field of [elements.inquiryService, elements.inquiryCount, elements.inquiryNotes, elements.inquirySource]) {
    field?.addEventListener("input", updateInquiryPreview);
    field?.addEventListener("change", updateInquiryPreview);
  }
  elements.workspaceTemplate?.addEventListener("change", async () => {
    if (!state.album) return;
    const next = elements.workspaceTemplate.value;
    if (!TEMPLATES[next]) return;
    state.album.templateId = next;
    state.album.updatedAt = new Date().toISOString();
    updateAlbumSubheading();
    renderStage();
    if (state.album.sourceType !== "sample") await persistOrNotify();
    showToast(`Switched theme to ${TEMPLATES[next].name}.`);
  });
  elements.workspaceCoverStyle?.addEventListener("change", async () => {
    if (!state.album) return;
    const next = elements.workspaceCoverStyle.value;
    state.album.coverStyle = next === "matched" && !state.album.coverTheme ? "template" : next;
    state.album.updatedAt = new Date().toISOString();
    renderStage();
    if (state.album.sourceType !== "sample") await persistOrNotify();
    const label = next === "matched" ? "Matched hardcover" : next === "template" ? "Classic cover" : "Photo inset cover";
    showToast(`Switched cover style to ${label}.`);
  });
  elements.editAlbumTitle?.addEventListener("click", openTitleEditor);
  elements.saveAlbumTitle?.addEventListener("click", () => void commitTitleEditor());
  elements.cancelAlbumTitle?.addEventListener("click", closeTitleEditor);
  elements.albumTitleInput?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      void commitTitleEditor();
    } else if (event.key === "Escape") {
      event.preventDefault();
      closeTitleEditor();
    }
  });
  elements.rotatePhoto?.addEventListener("click", () => void rotateCurrentPhoto());
  elements.cropPhotoToggle?.addEventListener("click", toggleCropMode);
  elements.cropAddNew?.addEventListener("click", () => void applyCropSelection("add"));
  elements.cropReplaceCurrent?.addEventListener("click", () => void applyCropSelection("replace"));
  elements.cropCancel?.addEventListener("click", exitCropMode);
  elements.replacePhoto?.addEventListener("click", () => elements.replacePhotoFile?.click());
  elements.replacePhotoFile?.addEventListener("change", () => {
    const f = elements.replacePhotoFile.files?.[0];
    elements.replacePhotoFile.value = "";
    if (f) void replaceCurrentPhotoFile(f);
  });
  elements.deletePhoto?.addEventListener("click", () => void deleteCurrentDialogPhoto());
  elements.workspaceLayout?.addEventListener("change", async () => {
    if (!state.album) return;
    const nextLayout = elements.workspaceLayout.value === "page-scan" ? "page-scan" : "mounted";
    if (nextLayout === state.album.layout) return;
    const previousAlbum = { ...state.album };
    state.album.layout = nextLayout;
    state.album.updatedAt = new Date().toISOString();
    const fromEntries = buildViewEntries(previousAlbum, state.mode);
    const currentEntry = fromEntries[Math.max(0, Math.min(state.position, fromEntries.length - 1))];
    const photoIndex = Number(currentEntry?.startIndex ?? 0);
    if (state.position > 0) {
      const nextEntries = buildViewEntries(state.album, state.mode);
      let mapped = 1;
      for (let i = 1; i < nextEntries.length; i += 1) {
        const entry = nextEntries[i];
        if (photoIndex >= entry.startIndex && photoIndex < entry.startIndex + (entry.items?.length || 1)) {
          mapped = i;
          break;
        }
      }
      state.position = mapped;
    }
    updateAlbumSubheading();
    renderStage();
    if (state.album.sourceType !== "sample") await persistOrNotify();
    showToast(nextLayout === "mounted" ? "Switched to Template album view." : "Switched to Full-page view.");
  });
  elements.exportPreset?.addEventListener("change", () => {
    const next = elements.exportPreset.value;
    state.exportPreset = EXPORT_PRESETS[next] ? next : "full";
    updateExportEstimate();
  });
  elements.copyAiPrompt?.addEventListener("click", () => void copyAiPrompt());
  elements.copyAiPromptModal?.addEventListener("click", () => void copyAiPrompt());
  elements.openAiCaptions?.addEventListener("click", () => elements.aiCaptionsDialog?.showModal());
  elements.closeAiCaptions?.addEventListener("click", () => elements.aiCaptionsDialog?.close());
  elements.applyAiCaptions?.addEventListener("click", () => void applyImportedAiCaptions());
  elements.copyShareNote?.addEventListener("click", () => void copyShareNote());
  elements.curationList?.addEventListener("click", (event) => {
    const mv = event.target.closest("[data-move-item]");
    if (mv && !mv.disabled) {
      void moveCurationItem(mv.dataset.moveItem, Number(mv.dataset.moveDelta));
      return;
    }
    const rm = event.target.closest("[data-remove-item]");
    if (rm && !rm.disabled) {
      void removeCurationItem(rm.dataset.removeItem);
      return;
    }
    const cv = event.target.closest("[data-set-cover]");
    if (cv) void setCoverFromItem(cv.dataset.setCover);
  });
  elements.undoRemoveFrame?.addEventListener("click", () => void undoRemoveCurationItem());
  elements.dialog?.addEventListener("close", () => {
    exitCropMode();
    if (elements.dialogImageWrap) elements.dialogImageWrap.innerHTML = "";
    if (state.lastDialogTrigger?.isConnected) state.lastDialogTrigger.focus();
  });
  elements.dialogCaption?.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      void savePhotoStory();
    }
  });
  elements.copyInquiry?.addEventListener("click", () => void copyInquiry());
  bindDropzoneKeyboard(elements.photoDropzone, elements.photoFiles);
  bindDropzoneKeyboard(elements.videoDropzone, elements.videoFile);
  const handleSourceTabKeydown = (event) => {
    const tabs = Array.from(elements.sourceTabs);
    const currentIndex = tabs.indexOf(event.currentTarget);
    if (currentIndex === -1) return;
    let nextIndex = -1;
    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % tabs.length;
    else if (event.key === "ArrowLeft") nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = tabs.length - 1;
    if (nextIndex === -1) return;
    event.preventDefault();
    tabs.forEach((tab, idx) => tab.setAttribute("tabindex", idx === nextIndex ? "0" : "-1"));
    const nextTab = tabs[nextIndex];
    setSource(nextTab.dataset.source);
    nextTab.focus();
  };
  elements.sourceTabs.forEach((button, idx) => {
    button.setAttribute("tabindex", idx === 0 ? "0" : "-1");
    button.addEventListener("click", () => setSource(button.dataset.source));
    button.addEventListener("keydown", handleSourceTabKeydown);
  });
  document.getElementById("choose-photos").addEventListener("click", () => elements.photoFiles.click());
  document.getElementById("choose-folder").addEventListener("click", () => elements.folderFiles.click());
  document.getElementById("choose-video").addEventListener("click", () => elements.videoFile.click());
  elements.photoFiles.addEventListener("change", () => updatePhotoSelection(elements.photoFiles.files));
  elements.folderFiles.addEventListener("change", () => updatePhotoSelection(elements.folderFiles.files));
  elements.videoFile.addEventListener("change", () => updateVideoSelection(elements.videoFile.files));
  elements.tierInputs.forEach((input) => input.addEventListener("change", updateTierUi));
  bindDropzone(elements.photoDropzone, updatePhotoSelection);
  bindDropzone(elements.videoDropzone, updateVideoSelection);
  elements.form.addEventListener("submit", (event) => {
    event.preventDefault();
    void buildAlbum();
  });
  elements.viewButtons.forEach((button) => {
    button.addEventListener("click", () => setMode(button.dataset.mode));
  });
  elements.previousPage.addEventListener("click", () => stepPage(-1));
  elements.nextPage.addEventListener("click", () => stepPage(1));
  elements.pageJump.addEventListener("change", () => {
    const next = Number(elements.pageJump.value);
    if (next !== state.position) state.turnDirection = next > state.position ? "next" : "prev";
    state.position = next;
    renderStage();
    elements.pageJump.blur();
  });
  elements.stage.addEventListener("click", (event) => {
    const target = event.target.closest("[data-open-item]");
    if (target) {
      openPhoto(target.dataset.openItem);
      return;
    }
    if (event.target.closest("[data-open-cover]")) stepPage(1);
  });
  elements.indexList.addEventListener("click", (event) => {
    const target = event.target.closest("[data-index-item]");
    if (target) openPhoto(target.dataset.indexItem);
  });
  elements.search.addEventListener("input", () => showSearchResults(elements.search.value));
  elements.searchResults.addEventListener("click", (event) => {
    const target = event.target.closest("[data-search-item]");
    if (target) openSearchItem(target.dataset.searchItem);
  });
  elements.fullscreen.addEventListener("click", () => void toggleFullscreen());
  document.addEventListener("fullscreenchange", updateFullscreenLabel);
  elements.downloadAlbum.addEventListener("click", () => void exportPortableAlbum());
  const useCaseCards = Array.from(document.querySelectorAll(".use-case-card"));
  for (const card of useCaseCards) {
    card.addEventListener("click", () => {
      for (const other of useCaseCards) {
        const active = other === card;
        other.classList.toggle("is-selected", active);
        other.setAttribute("aria-pressed", String(active));
      }
      const placeholder = card.dataset.placeholderTitle;
      if (placeholder && elements.title) elements.title.placeholder = placeholder;
      const suggestedVideoType = card.dataset.videoType;
      if (suggestedVideoType && elements.videoContentType) {
        elements.videoContentType.value = suggestedVideoType;
        elements.videoContentType.dispatchEvent(new Event("change"));
      }
      const useCaseLabel = card.dataset.useCaseLabel || "album";
      showToast(`Set up for ${useCaseLabel}. Pick your photos, folder, or video below.`);
      elements.title?.focus({ preventScroll: false });
    });
  }
  elements.clearAlbum.addEventListener("click", () => void resetAlbum());
  elements.dialogPrevious.addEventListener("click", () => void movePhotoDialog(-1));
  elements.dialogNext.addEventListener("click", () => void movePhotoDialog(1));
  elements.closeDialog.addEventListener("click", () => elements.dialog.close());
  elements.dialog.addEventListener("click", (event) => {
    if (event.target === elements.dialog) elements.dialog.close();
  });
  elements.downloadPhoto.addEventListener("click", downloadCurrentPhoto);
  elements.savePhotoNote.addEventListener("click", () => void savePhotoStory());
  let touchStartX = null;
  let touchStartY = null;
  elements.stageShell?.addEventListener("touchstart", (event) => {
    if (elements.dialog.open || elements.inquiryDialog?.open || !event.changedTouches?.length) return;
    touchStartX = event.changedTouches[0].clientX;
    touchStartY = event.changedTouches[0].clientY;
  }, { passive: true });
  elements.stageShell?.addEventListener("touchend", (event) => {
    if (touchStartX === null || touchStartY === null || elements.dialog.open || elements.inquiryDialog?.open || !event.changedTouches?.length) {
      touchStartX = null;
      touchStartY = null;
      return;
    }
    const dx = event.changedTouches[0].clientX - touchStartX;
    const dy = event.changedTouches[0].clientY - touchStartY;
    touchStartX = null;
    touchStartY = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      stepPage(dx < 0 ? 1 : -1);
    }
  }, { passive: true });
  document.addEventListener("keydown", (event) => {
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "")) return;
    if (elements.inquiryDialog?.open) return;
    if (elements.workspace.hidden) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (elements.dialog.open) void movePhotoDialog(-1);
      else stepPage(-1);
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      if (elements.dialog.open) void movePhotoDialog(1);
      else stepPage(1);
    }
    if (event.key === "Escape" && elements.workspace.classList.contains("is-fullscreen")) {
      elements.workspace.classList.remove("is-fullscreen");
      document.body.classList.remove("album-fullscreen");
      updateFullscreenLabel();
    }
  });
}

async function restoreSavedAlbum() {
  try {
    const stored = await loadLocalAlbum();
    if (!stored) return;
    state.remember = true;
    elements.remember.checked = true;
    state.album = hydrateAlbum(stored);
    state.mode = "double";
    state.position = 0;
    renderWorkspace();
    showToast(`Resumed "${state.album.title}" from this browser.`);
  } catch (error) {
    showToast(`Local resume is unavailable: ${error.message}`, 5000);
  }
}

async function initialize() {
  bindEvents();
  updateTierUi();
  setSource("photos");
  document.documentElement.dataset.shelfkeepVersion = APP_VERSION;
  await restoreSavedAlbum();
}

void initialize();
